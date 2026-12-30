/** Leaflets and stickers to print, and codes for photos of them. */
import { Download } from "lucide-react";
import { AdminPage } from "@/components/admin/admin-page";
import { PhotoCodes } from "@/components/admin/photo-codes";
import { PRINT_GROUPS } from "@/components/admin/print-files";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const fileOf = (name: string) => `/print/${name}.pdf`;
/** The big leaflet looks like the small one. */
const previewOf = (name: string) => `/print/${name.replace("-a4", "-a5")}.webp`;

export function PrintAdminPage() {
  return (
    <AdminPage
      action={
        <Button asChild className="gap-2" variant="outline">
          <a download={true} href={fileOf("photo-card")}>
            <Download aria-hidden="true" />
            Kartička k fotce
          </a>
        </Button>
      }
      intro="Samolepky a kartička mají spadávku 3 mm a barvy v RGB. Před tiskem celé série si nechte poslat vzorek a naskenujte QR kód."
      title="Tiskoviny"
    >
      <PhotoCodes />
      {PRINT_GROUPS.map(({ title, size, files }) => (
        <section className="mb-8" key={title}>
          <h2 className="font-semibold text-xl">{title}</h2>
          <p className="mb-3 text-muted-foreground text-sm">{size}</p>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {files.map((item) => (
              <li key={item.file}>
                <Card className="h-full gap-3 p-4 sm:p-4">
                  <img
                    alt=""
                    className="h-40 w-full rounded-lg bg-white object-contain"
                    height={160}
                    loading="lazy"
                    src={previewOf(item.file)}
                    width={400}
                  />
                  <div className="grow">
                    <h3 className="font-semibold">{item.title}</h3>
                    <p className="text-muted-foreground text-sm">{item.note}</p>
                  </div>
                  <Button
                    asChild
                    className="gap-2 self-start"
                    variant="outline"
                  >
                    <a
                      aria-label={`Stáhnout PDF: ${item.title}, ${item.note}`}
                      download={true}
                      href={fileOf(item.file)}
                    >
                      <Download aria-hidden="true" />
                      Stáhnout PDF
                    </a>
                  </Button>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </AdminPage>
  );
}
