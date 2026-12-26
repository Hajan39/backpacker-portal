/** Whether the scheduler asks. Without a secret nobody is let in. */
export function fromScheduler(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  const given = req.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  if (!secret || given.length !== expected.length) {
    return false;
  }
  // Compares every character, so the time tells nothing about the secret.
  let difference = 0;
  for (let i = 0; i < expected.length; i++) {
    if (given.charCodeAt(i) !== expected.charCodeAt(i)) {
      difference += 1;
    }
  }
  return difference === 0;
}
