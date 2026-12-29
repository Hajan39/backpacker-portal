import { Camera, Images } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { SERVER_REFUSED } from "@/services/ask-server";
import { platform } from "@/settings/platform";

const PHOTOS = /^image\//;

/** A field for photos that would open only the gallery. */
const photoField = (target: EventTarget | null): HTMLInputElement | null =>
  target instanceof HTMLInputElement &&
  target.type === "file" &&
  PHOTOS.test(target.accept) &&
  !target.hasAttribute("capture")
    ? target
    : null;

/**
 * A browser on Android offers the camera with the gallery, a WebView only one of
 * them. So this asks first, for every field on the site. An iPhone asks itself.
 */
function PhotoChoice() {
  const { t } = useTranslation("app");
  const [open, setOpen] = useState(false);
  const field = useRef<HTMLInputElement | null>(null);
  const answered = useRef(false);

  useEffect(() => {
    const ask = (event: MouseEvent) => {
      const input = photoField(event.target);
      if (input && !answered.current) {
        event.preventDefault();
        field.current = input;
        setOpen(true);
      }
    };
    document.addEventListener("click", ask, true);
    return () => document.removeEventListener("click", ask, true);
  }, []);

  const choose = (camera: boolean) => {
    const input = field.current;
    setOpen(false);
    if (!input) {
      return;
    }
    const { accept } = input;
    answered.current = true;
    if (camera) {
      // The WebView understands only this exact pair.
      input.accept = "image/*";
      input.setAttribute("capture", "environment");
    }
    input.click();
    // The phone has read it by now, and the next tap asks again.
    input.accept = accept;
    input.removeAttribute("capture");
    answered.current = false;
  };

  return (
    <Sheet
      onOpenChange={setOpen}
      open={open}
      side="bottom"
      title={t("photo.title")}
    >
      <div className="mx-auto grid max-w-md gap-3 pb-4">
        <Button className="h-12" onClick={() => choose(true)} type="button">
          <Camera aria-hidden="true" className="mr-2 size-5" />
          {t("photo.camera")}
        </Button>
        <Button
          className="h-12"
          onClick={() => choose(false)}
          type="button"
          variant="outline"
        >
          <Images aria-hidden="true" className="mr-2 size-5" />
          {t("photo.gallery")}
        </Button>
      </div>
    </Sheet>
  );
}

/** What only the app shows, on every page. */
export default function AppParts() {
  const { t } = useTranslation("app");
  useEffect(() => {
    const tell = () =>
      toast.warning(t("refused"), { id: SERVER_REFUSED, duration: 10_000 });
    window.addEventListener(SERVER_REFUSED, tell);
    return () => window.removeEventListener(SERVER_REFUSED, tell);
  }, [t]);
  return platform() === "android" ? <PhotoChoice /> : null;
}
