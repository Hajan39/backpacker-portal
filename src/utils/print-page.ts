import { phone } from "@/settings/platform";

/** The page as it is, for a printer or a PDF. */
export async function printPage(): Promise<void> {
  if (!phone) {
    window.print();
    return;
  }
  const { PortalNative } = await phone.native();
  await PortalNative.print();
}
