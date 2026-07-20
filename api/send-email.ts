export const config = {
  runtime: "edge",
};

import { checkRateLimit, cleanupStore } from "./_rate-limit.js";

type ContactPayload = {
  type: "contact";
  name: string;
  email: string;
  subject: string;
  message: string;
};

type JobApplicationPayload = {
  type: "job_application";
  jobId: string;
  jobTitle: string;
  company: string;
  authorId: string;
  applicantName: string;
  applicantEmail: string;
  coverLetter?: string;
};

type EmailPayload = ContactPayload | JobApplicationPayload;

async function getAuthorEmail(
  supabaseUrl: string,
  serviceRoleKey: string,
  authorId: string
): Promise<string | null> {
  const res = await fetch(
    `${supabaseUrl}/rest/v1/users?id=eq.${authorId}&select=email`,
    {
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
    }
  );
  if (!res.ok) {
    return null;
  }
  const data = (await res.json()) as Array<{ email: string }>;
  return data[0]?.email ?? null;
}

async function sendBrevoEmail(
  apiKey: string,
  senderEmail: string,
  senderName: string,
  toEmail: string,
  subject: string,
  htmlContent: string
): Promise<void> {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      to: [{ email: toEmail }],
      subject,
      htmlContent,
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Brevo error ${res.status}: ${err}`);
  }
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  const brevoApiKey = process.env.BREVO_API_KEY;
  const adminEmail = process.env.ADMIN_EMAIL;
  const senderEmail =
    process.env.BREVO_SENDER_EMAIL ?? "noreply@backpackerportal.com";
  const senderName = process.env.BREVO_SENDER_NAME ?? "BackpackerPortal";
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!(brevoApiKey && adminEmail)) {
    return new Response(
      JSON.stringify({ error: "Email service not configured" }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }

  let payload: EmailPayload;
  try {
    payload = (await req.json()) as EmailPayload;
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Rate limiting — checked after body parse so we can key on payload.type
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown";

  cleanupStore();
  const { allowed, retryAfter } = checkRateLimit(ip, payload.type ?? "default");
  if (!allowed) {
    return new Response(
      JSON.stringify({ error: "Too many requests. Please try again later." }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Retry-After": String(retryAfter),
        },
      }
    );
  }

  try {
    if (payload.type === "contact") {
      const { name, email, subject, message } = payload;
      if (!(name && email && subject && message)) {
        return new Response(
          JSON.stringify({ error: "Missing required fields" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }
      const html = `
        <h2>New Contact Form Submission</h2>
        <p><strong>From:</strong> ${name} &lt;${email}&gt;</p>
        <p><strong>Subject:</strong> ${subject}</p>
        <hr />
        <p>${message.replace(/\n/g, "<br>")}</p>
        <hr />
        <p style="color:#888;font-size:12px">Sent via BackpackerPortal contact form</p>
      `;
      await sendBrevoEmail(
        brevoApiKey,
        senderEmail,
        senderName,
        adminEmail,
        `[Contact] ${subject}`,
        html
      );
    } else if (payload.type === "job_application") {
      const {
        jobId,
        jobTitle,
        company,
        authorId,
        applicantName,
        applicantEmail,
        coverLetter,
      } = payload;
      if (!(jobTitle && authorId && applicantName && applicantEmail)) {
        return new Response(
          JSON.stringify({ error: "Missing required fields" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }
      let recipientEmail = adminEmail;
      if (supabaseUrl && serviceRoleKey) {
        const authorEmail = await getAuthorEmail(
          supabaseUrl,
          serviceRoleKey,
          authorId
        );
        if (authorEmail) {
          recipientEmail = authorEmail;
        }
      }
      const html = `
        <h2>New Job Application</h2>
        <p>Someone applied to your job posting on BackpackerPortal.</p>
        <p><strong>Position:</strong> ${jobTitle} at ${company}</p>
        <p><strong>Applicant:</strong> ${applicantName} &lt;${applicantEmail}&gt;</p>
        ${coverLetter ? `<h3>Cover Letter</h3><p>${coverLetter.replace(/\n/g, "<br>")}</p>` : ""}
        <hr />
        <p>Log in to BackpackerPortal to review and respond to this application.</p>
        <p style="color:#888;font-size:12px">BackpackerPortal — job ID: ${jobId}</p>
      `;
      await sendBrevoEmail(
        brevoApiKey,
        senderEmail,
        senderName,
        recipientEmail,
        `New application for "${jobTitle}"`,
        html
      );
    } else {
      return new Response(JSON.stringify({ error: "Unknown email type" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Email send error:", error);
    return new Response(
      JSON.stringify({
        ok: false,
        error: error instanceof Error ? error.message : "Failed to send email",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
