import { useMutation } from "@tanstack/react-query";
import { Download, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { deleteMyAccount, exportMyData } from "@/services/user/account-service";
import { phone } from "@/settings/platform";

const FILE = "backpacker-portal-data.json";

async function save(blob: Blob): Promise<void> {
  if (phone) {
    await (await phone.share()).shareTextFile(FILE, blob);
    return;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = FILE;
  link.click();
  URL.revokeObjectURL(link.href);
}

/** Take the data out, or delete the account with everything in it. */
export function AccountData({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const [asking, setAsking] = useState(false);
  const download = useMutation({
    mutationFn: async () => save(await exportMyData()),
  });
  const remove = useMutation({
    mutationFn: () => deleteMyAccount(userId),
    onSuccess: () => window.location.assign("/"),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">
          {t("settings.account.title", "Your data")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            disabled={download.isPending}
            onClick={() => download.mutate()}
            type="button"
            variant="outline"
          >
            <Download aria-hidden className="mr-2 h-4 w-4" />
            {t("settings.account.export", "Download my data")}
          </Button>
          <Button
            className="text-danger"
            disabled={remove.isPending}
            onClick={() => setAsking(true)}
            type="button"
            variant="outline"
          >
            <Trash2 aria-hidden className="mr-2 h-4 w-4" />
            {t("settings.account.delete", "Delete account")}
          </Button>
        </div>
        {download.isError && (
          <p className="text-danger text-sm" role="alert">
            {t(
              "listings.counter.failed",
              "That did not work. Please try again."
            )}
          </p>
        )}
        {remove.isError && (
          <p className="text-danger text-sm" role="alert">
            {remove.error.message.includes("rental_open")
              ? t(
                  "settings.account.rentalOpen",
                  "You have a thing lent or borrowed. Finish the loan first, then you can delete the account."
                )
              : t(
                  "settings.account.failed",
                  "The account could not be deleted. Please try again."
                )}
          </p>
        )}
      </CardContent>
      <ConfirmDialog
        confirmLabel={t("settings.account.delete", "Delete account")}
        description={t(
          "settings.account.confirm",
          "This deletes your profile, listings, job ads, messages, travel plans and photos for good. It cannot be undone."
        )}
        onConfirm={() => remove.mutate()}
        onOpenChange={setAsking}
        open={asking}
        title={t("settings.account.delete", "Delete account")}
        variant="destructive"
      />
    </Card>
  );
}
