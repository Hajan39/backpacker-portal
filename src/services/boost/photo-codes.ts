import { addBoostDiscount, type BoostDiscount } from "./boost-prices";

/** Codes for those who sent a photo of our sticker, one for each of them. */
const PREFIX = "PHOTO-";
// Without letters and digits that look alike when somebody copies them.
const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const LENGTH = 8;

export const isPhotoCode = ({ code }: Pick<BoostDiscount, "code">): boolean =>
  !!code?.startsWith(PREFIX);

export function newPhotoCode(): string {
  let code = "";
  while (code.length < LENGTH) {
    const [byte] = crypto.getRandomValues(new Uint8Array(1));
    code += LETTERS[byte % LETTERS.length];
  }
  return PREFIX + code;
}

/** One advert for free, once. */
export async function addPhotoCode(): Promise<string> {
  const code = newPhotoCode();
  await addBoostDiscount({
    code,
    percent: 100,
    kind: "listing",
    people: 1,
    ends_on: null,
  });
  return code;
}

export const photoReply = (code: string, days: number): string =>
  `Hi,

thanks for the photo! Here is your code: ${code}

Open your advert on backpackerportal.com, choose Promote and enter the code. Your advert will be promoted for ${days} days, free. The code works once.

May we show your photo on our website and social media? We will hide the number plate. If you would rather not, that is fine and the code is yours anyway.

Backpacker Portal`;
