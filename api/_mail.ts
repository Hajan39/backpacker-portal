/**
 * All outgoing e-mail of the edge functions, through Resend.
 * (Sign-in e-mails are sent by Supabase, with its own SMTP settings.)
 */
const RESEND_API = "https://api.resend.com";
const BREVO_URL = "https://api.brevo.com/v3/smtp/email";
const DEFAULT_FROM = "BackpackerPortal <noreply@backpackerportal.com>";
const TIMEOUT_MS = 15_000;
/** Resend takes 100 at once; smaller lots lose less when one is refused. */
const BATCH = 50;
const TRIES = 3;
const MAX_WAIT_S = 3;

export type Mail = {
  to: string;
  subject: string;
  html: string;
  /** Adds the one-click unsubscribe that mail programs show. */
  unsubscribeUrl?: string;
};

type Service = "resend" | "brevo";

/** Which service is set up; null means the site sends no e-mail. */
export function mailService(): Service | null {
  if (process.env.RESEND_API_KEY) {
    return "resend";
  }
  return process.env.BREVO_API_KEY ? "brevo" : null;
}

const headersOf = ({ unsubscribeUrl }: Mail) =>
  unsubscribeUrl
    ? {
        headers: {
          "List-Unsubscribe": `<${unsubscribeUrl}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      }
    : {};

const pause = (seconds: number) =>
  new Promise((resolve) => setTimeout(resolve, seconds * 1000));

async function problem(response: Response) {
  const body = (await response.json().catch(() => ({}))) as {
    name?: string;
    message?: string;
  };
  return { name: body.name ?? "unknown", message: body.message ?? "" };
}

const DOMAIN_OF = /@([^>\s]+)>?\s*$/;

/**
 * Whether Resend would take an e-mail from this site, without sending one:
 * the state of the sender's domain ("verified", "pending", ...), "missing",
 * or the name of Resend's error. A key that may only send cannot look and
 * says "restricted_api_key", which at least proves that the key is valid.
 */
export async function mailState(): Promise<string> {
  const service = mailService();
  if (service !== "resend") {
    return service ?? "off";
  }
  try {
    const response = await fetch(`${RESEND_API}/domains`, {
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "User-Agent": "mailer/1.0",
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      return (await problem(response)).name;
    }
    const { data } = (await response.json()) as {
      data: { name: string; status: string }[];
    };
    const sender = (process.env.MAIL_FROM || DEFAULT_FROM).match(DOMAIN_OF);
    return data.find((d) => d.name === sender?.[1])?.status ?? "missing";
  } catch {
    return "unreachable";
  }
}

/** One request; whether each e-mail was accepted. */
async function sendBatch(mails: Mail[]): Promise<boolean[]> {
  const request = {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "User-Agent": "mailer/1.0",
      // One bad address must not hold back the others.
      "x-batch-validation": "permissive",
    },
    body: JSON.stringify(
      mails.map((mail) => ({
        from: process.env.MAIL_FROM || DEFAULT_FROM,
        to: [mail.to],
        subject: mail.subject,
        html: mail.html,
        ...headersOf(mail),
      }))
    ),
  };
  for (let attempt = 1; ; attempt += 1) {
    const response = await fetch(`${RESEND_API}/emails/batch`, {
      ...request,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) {
      const { errors = [] } = (await response.json()) as {
        errors?: { index: number; message: string }[];
      };
      const refused = new Set(errors.map((e) => e.index));
      if (refused.size > 0) {
        console.error(`Resend refused ${refused.size} of ${mails.length}`);
      }
      return mails.map((_, i) => !refused.has(i));
    }
    // 429 is a short burst limit, or a spent daily quota with a long wait.
    const wait = Number(response.headers.get("retry-after") ?? 1);
    if (response.status !== 429 || attempt === TRIES || !(wait <= MAX_WAIT_S)) {
      const { name, message } = await problem(response);
      console.error(`Resend HTTP ${response.status} ${name}: ${message}`);
      return mails.map(() => false);
    }
    await pause(wait);
  }
}

/** Only until RESEND_API_KEY is set in Vercel; then delete it. */
async function sendWithBrevo(mail: Mail): Promise<boolean> {
  const response = await fetch(BREVO_URL, {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY ?? "",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      sender: {
        name: process.env.BREVO_SENDER_NAME ?? "BackpackerPortal",
        email: process.env.BREVO_SENDER_EMAIL ?? "noreply@backpackerportal.com",
      },
      to: [{ email: mail.to }],
      subject: mail.subject,
      htmlContent: mail.html,
      ...headersOf(mail),
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    console.error(`Brevo HTTP ${response.status}`);
  }
  return response.ok;
}

/** Never throws. The answers are in the order of the e-mails. */
export async function sendMails(mails: Mail[]): Promise<boolean[]> {
  const service = mailService();
  const accepted: boolean[] = [];
  for (let i = 0; i < mails.length; i += BATCH) {
    const lot = mails.slice(i, i + BATCH);
    const failed = (error: unknown) => {
      console.error("E-mail failed:", error);
      return false;
    };
    if (service === "resend") {
      accepted.push(
        ...(await sendBatch(lot).catch((error) => {
          failed(error);
          return lot.map(() => false);
        }))
      );
    } else if (service === "brevo") {
      accepted.push(
        ...(await Promise.all(lot.map((m) => sendWithBrevo(m).catch(failed))))
      );
    } else {
      accepted.push(...lot.map(() => false));
    }
  }
  return accepted;
}

export const sendMail = async (mail: Mail): Promise<boolean> =>
  (await sendMails([mail]))[0];
