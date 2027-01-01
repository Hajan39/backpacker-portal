/** Jobs an employer paid for by invoice, see docs/boost.md. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { supabase } from "@/settings/supabase";
import { ListState } from "./admin-page";
import { czechDate, problemOf } from "./admin-texts";
import { Field } from "./field";

const JOB_ID = /[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/i;

async function getPromotions() {
  const { data, error } = await supabase.rpc("admin_job_promotions");
  if (error) {
    throw error;
  }
  return data;
}

type Change = { p_job: string; p_until: string | null; p_note?: string };

export function PromotedJobsAdmin() {
  const queryClient = useQueryClient();
  const [link, setLink] = useState("");
  const [until, setUntil] = useState("");
  const [note, setNote] = useState("");
  const query = useQuery({
    queryKey: ["admin-job-promotions"],
    queryFn: getPromotions,
  });
  const change = useMutation({
    mutationFn: async (args: Change) => {
      const { error } = await supabase.rpc("admin_promote_job", args);
      if (error) {
        throw error;
      }
    },
    onSuccess: (_, { p_until }) => {
      if (p_until) {
        setLink("");
        setNote("");
      }
      for (const key of ["admin-job-promotions", "promoted-jobs"]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
  });
  const job = link.match(JOB_ID)?.[0];
  const { data = [] } = query;
  return (
    <section className="mb-8 space-y-3">
      <h2 className="font-semibold text-xl">Zvýrazněná práce</h2>
      <form
        className="grid gap-4 rounded-lg bg-muted p-4 sm:grid-cols-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (job) {
            change.mutate({ p_job: job, p_until: until, p_note: note });
          }
        }}
      >
        <Field
          help="Adresa stránky s nabídkou na tomto webu."
          label="Odkaz na nabídku práce"
        >
          {(id) => (
            <Input
              id={id}
              onChange={(event) => setLink(event.target.value)}
              required
              value={link}
            />
          )}
        </Field>
        <Field
          help="Tento den je nabídka zvýrazněná ještě celý."
          label="Poslední den"
        >
          {(id) => (
            <Input
              id={id}
              onChange={(event) => setUntil(event.target.value)}
              required
              type="date"
              value={until}
            />
          )}
        </Field>
        <Field
          help="Uloží se jen do historie pro správce."
          label="Číslo faktury"
        >
          {(id) => (
            <Input
              id={id}
              maxLength={100}
              onChange={(event) => setNote(event.target.value)}
              value={note}
            />
          )}
        </Field>
        {link && !job && (
          <p className="text-danger text-sm sm:col-span-3" role="alert">
            V odkazu není žádná nabídka. Zkopírujte adresu její stránky.
          </p>
        )}
        <Button
          className="self-start sm:col-span-3 sm:justify-self-start"
          disabled={!job}
          loading={change.isPending}
          type="submit"
        >
          Zvýraznit
        </Button>
      </form>
      {change.isError && (
        <p className="text-danger text-sm" role="alert">
          {problemOf(change.error)}
        </p>
      )}
      <ListState
        empty={data.length === 0}
        query={query}
        text="Žádná práce není zvýrazněná"
      />
      {data.map(({ job_id, title, company, ends_on, on_site }) => (
        <Card className="gap-2 p-4" data-testid="promoted-job" key={job_id}>
          <h3 className="wrap-anywhere font-semibold">
            <a
              className="underline underline-offset-2"
              href={`/marketplace/jobs/${job_id}`}
            >
              {title}
            </a>
            , {company}
          </h3>
          <p className="text-sm">
            Do {czechDate(ends_on)}, {on_site ? "na webu" : "není vidět"}
          </p>
          <Button
            className="self-start"
            disabled={change.isPending}
            onClick={() => change.mutate({ p_job: job_id, p_until: null })}
            variant="outline"
          >
            Ukončit zvýraznění
          </Button>
        </Card>
      ))}
    </section>
  );
}
