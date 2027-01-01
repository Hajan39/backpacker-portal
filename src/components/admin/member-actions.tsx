import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Notice } from "@/components/common/notice";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import {
  blockMember,
  cleanProfile,
  type MemberDetail,
  PROFILE_PARTS,
  type ProfilePart,
  setRole,
  unblockMember,
} from "@/services/admin/admin-service";
import { czechDate, problemOf } from "./admin-texts";
import { Field } from "./field";
import { ReasonForm } from "./reason-form";

const PARTS: Record<ProfilePart, string> = {
  picture: "Fotku",
  bio: "Text o sobě",
  name: "Jméno (změní se na „Member“)",
  links: "Odkazy na web a sociální sítě",
};
const LENGTHS: [string, string][] = [
  ["7", "Na týden"],
  ["30", "Na měsíc"],
  ["90", "Na tři měsíce"],
  ["", "Trvale"],
];
const checkClass = "flex min-h-11 items-center gap-3 text-sm";

type Open = "block" | "clean" | "role" | "unblock" | null;

/** What an administrator can do to an account. The database decides again. */
export function MemberActions({ member }: { member: MemberDetail }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState<Open>(null);
  const [days, setDays] = useState("7");
  const [note, setNote] = useState("");
  const [hideContent, setHideContent] = useState(true);
  const [parts, setParts] = useState<ProfilePart[]>([]);
  const act = useMutation({
    mutationFn: (action: () => Promise<void>) => action(),
    onSuccess: () => {
      setOpen(null);
      setNote("");
      setParts([]);
      for (const key of [
        "member",
        "members",
        "overview",
        "history",
        "content",
      ]) {
        queryClient.invalidateQueries({ queryKey: [`admin-${key}`] });
      }
    },
  });
  const show = (what: Open) => {
    act.reset();
    setOpen(what);
  };
  const isAdmin = member.role === "ADMIN";
  const shared = {
    error: act.error,
    pending: act.isPending,
    onCancel: () => show(null),
  };
  const noteField = (
    <Field help="Člen ji neuvidí." label="Poznámka jen pro správce">
      {(id) => (
        <Input
          id={id}
          maxLength={400}
          onChange={(event) => setNote(event.target.value)}
          value={note}
        />
      )}
    </Field>
  );

  return (
    <Card className="gap-4 p-4">
      <h2 className="font-semibold text-xl">Účet</h2>
      {member.block && (
        <Notice className="wrap-anywhere" tone="danger">
          Zablokovaný od {czechDate(member.block.created_at)}
          {member.block.until
            ? ` do ${czechDate(member.block.until)}`
            : ", trvale"}
          . Důvod: {member.block.reason}
        </Notice>
      )}
      {open === null && (
        <div className="flex flex-wrap gap-2">
          {member.block ? (
            <Button
              onClick={() => show("unblock")}
              type="button"
              variant="outline"
            >
              Odblokovat účet
            </Button>
          ) : (
            !isAdmin && (
              <Button
                onClick={() => show("block")}
                type="button"
                variant="destructive"
              >
                Zablokovat účet
              </Button>
            )
          )}
          <Button onClick={() => show("clean")} type="button" variant="outline">
            Smazat údaje z profilu
          </Button>
          {!member.block && (
            <Button
              onClick={() => show("role")}
              type="button"
              variant="outline"
            >
              {isAdmin ? "Odebrat práva správce" : "Udělat správcem"}
            </Button>
          )}
        </div>
      )}
      {open === "block" && (
        <ReasonForm
          {...shared}
          action="Zablokovat účet"
          onSubmit={(reason) =>
            act.mutate(() =>
              blockMember(member.id, {
                reason,
                note,
                hideContent,
                days: days ? Number(days) : undefined,
              })
            )
          }
        >
          <Field help="Potom se účet odblokuje sám." label="Na jak dlouho">
            {(id) => (
              <NativeSelect
                id={id}
                onChange={(event) => setDays(event.target.value)}
                value={days}
              >
                {LENGTHS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <label className={checkClass}>
            <input
              checked={hideContent}
              className="size-5 shrink-0"
              onChange={(event) => setHideContent(event.target.checked)}
              type="checkbox"
            />
            Skrýt také všechno, co člen zveřejnil
          </label>
          {noteField}
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>
              Člen se přihlásí a uvidí důvod, ale nic nezveřejní ani nenapíše
              jinému členovi.
            </li>
            <li>
              Rozjednaná předání, půjčky, nabídky a místa ve spolujízdách se
              zruší
              {member.open_deals > 0 && ` (teď jich běží ${member.open_deals})`}
              . Už zapůjčené věci zůstanou, aby je druhá strana mohla uzavřít.
            </li>
            <li>
              S odblokováním se skrytý obsah vrátí. Spolujízdy zůstanou zrušené.
            </li>
          </ul>
        </ReasonForm>
      )}
      {open === "clean" && (
        <ReasonForm
          {...shared}
          action="Smazat z profilu"
          disabled={parts.length === 0}
          onSubmit={(reason) =>
            act.mutate(() => cleanProfile(member.id, parts, reason))
          }
        >
          <fieldset>
            <legend className="font-medium text-sm">
              Co smazat (vrátit to nejde)
            </legend>
            {PROFILE_PARTS.map((part) => (
              <label className={checkClass} key={part}>
                <input
                  checked={parts.includes(part)}
                  className="size-5 shrink-0"
                  onChange={() =>
                    setParts((all) =>
                      all.includes(part)
                        ? all.filter((one) => one !== part)
                        : [...all, part]
                    )
                  }
                  type="checkbox"
                />
                {PARTS[part]}
              </label>
            ))}
          </fieldset>
        </ReasonForm>
      )}
      {(open === "role" || open === "unblock") && (
        <form
          className="space-y-3 rounded-lg bg-muted p-4"
          onSubmit={(event) => {
            event.preventDefault();
            act.mutate(() =>
              open === "unblock"
                ? unblockMember(member.id, note)
                : setRole(member.id, isAdmin ? "USER" : "ADMIN", note)
            );
          }}
        >
          <p>
            {open === "unblock" &&
              "Člen dostane zprávu a obsah skrytý spolu s účtem se vrátí na web."}
            {open === "role" &&
              (isAdmin
                ? "Člen přijde o přístup do administrace. Ostatní správci dostanou zprávu."
                : "Správce může blokovat účty, skrývat obsah, vidí adresy členů a může jmenovat další správce. Ostatní správci dostanou zprávu.")}
          </p>
          {noteField}
          {act.isError && (
            <p className="text-danger text-sm" role="alert">
              {problemOf(act.error)}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button loading={act.isPending} type="submit">
              Potvrdit
            </Button>
            <Button onClick={() => show(null)} type="button" variant="outline">
              Zrušit
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
