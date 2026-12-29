import sharp from "sharp";
import { forApps } from "./_cors.js";

/**
 * Photos of a lent thing at the handover and at the return.
 *
 * Storage believes what the sender says about a file, so members cannot write
 * to the bucket. They send the photo here, where it is decoded and drawn again:
 * what is stored is a JPEG made by this function, without the place, the camera
 * or anything else that was hidden in the original.
 *
 * Runs on Node, unlike its neighbours: the image library is native.
 */

// Vercel refuses bodies over 4.5 MB; the site sends a few hundred kB.
const MAX_BYTES = 4_000_000;
const MAX_PIXELS = 50_000_000;
const MAX_SIDE = 2000;
const QUALITY = 82;
const TIMEOUT_MS = 15_000;
const BEARER_RE = /^Bearer\s+(\S+)$/i;
const UUID_RE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

const json = (body: object, status: number) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });

/** Null when the bytes are not a photo that can be decoded to the end. */
export async function cleanPhoto(bytes: Uint8Array): Promise<Buffer | null> {
  // Only what the site sends. Everything else the library could open, SVG and
  // PDF among them, never reaches it.
  if (!(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)) {
    return null;
  }
  try {
    return await sharp(bytes, {
      limitInputPixels: MAX_PIXELS,
      failOn: "error",
    })
      .rotate()
      .resize({
        width: MAX_SIDE,
        height: MAX_SIDE,
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({ quality: QUALITY })
      .toBuffer();
  } catch {
    return null;
  }
}

/** Reads no more than it has to, whatever the header claims. */
async function readBody(req: Request): Promise<Uint8Array | null> {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES || !req.body) {
    return null;
  }
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of req.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.length;
    if (size > MAX_BYTES) {
      return null;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function answer(req: Request): Promise<Response> {
  const url = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!(url && anonKey && serviceKey)) {
    console.error("Rental photo: missing Supabase config");
    return json({ error: "not_configured" }, 503);
  }
  const token = req.headers.get("authorization")?.match(BEARER_RE)?.[1];
  if (!token) {
    return json({ error: "Unauthorized" }, 401);
  }
  const query = new URL(req.url, "http://localhost").searchParams;
  const rental = query.get("rental") ?? "";
  const stage = query.get("stage") ?? "";
  if (!(UUID_RE.test(rental) && (stage === "handover" || stage === "return"))) {
    return json({ error: "bad_request" }, 400);
  }

  try {
    const body = await readBody(req);
    if (!body) {
      return json({ error: "too_large" }, 413);
    }
    // Asked as the member: the database decides whether they may, and names
    // the file.
    const reserved = await fetch(`${url}/rest/v1/rpc/reserve_rental_photo`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_rental: rental, p_stage: stage }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!reserved.ok) {
      const { message } = (await reserved.json().catch(() => ({}))) as {
        message?: string;
      };
      return json({ error: message ?? "refused" }, reserved.status);
    }
    const name = (await reserved.json()) as string;

    const photo = await cleanPhoto(body);
    if (!photo) {
      return json({ error: "not_a_photo" }, 415);
    }
    const stored = await fetch(
      `${url}/storage/v1/object/rental-photos/${name}`,
      {
        method: "POST",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          "Content-Type": "image/jpeg",
          "Cache-Control": "max-age=300",
        },
        body: new Uint8Array(photo),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }
    );
    if (!stored.ok) {
      console.error(`Rental photo: storage returned ${stored.status}`);
      return json({ error: "storage" }, 502);
    }
    return json({ path: name }, 201);
  } catch (error) {
    console.error("Rental photo:", error);
    return json({ error: "failed" }, 500);
  }
}

export const POST = forApps(answer);
export const OPTIONS = POST;
