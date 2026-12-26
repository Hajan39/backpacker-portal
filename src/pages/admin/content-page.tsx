import { useState } from "react";
import { AdminPage, Choices } from "@/components/admin/admin-page";
import { CONTENT_NAMES, STATE_NAMES } from "@/components/admin/admin-texts";
import { ContentList } from "@/components/admin/content-list";
import { fieldClass } from "@/components/admin/reason-form";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import {
  CONTENT_STATES,
  CONTENT_TYPES,
  type ContentState,
  type ContentType,
} from "@/services/admin/admin-service";

type ContentPageProps = {
  type: ContentType;
  onType: (type: ContentType) => void;
};

const ContentPage: React.FC<ContentPageProps> = ({ type, onType }) => {
  const [state, setState] = useState<ContentState>("all");
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  return (
    <AdminPage
      intro="Všechno, co členové zveřejnili. Soukromé příběhy, plány, zprávy a věci, které nejsou v nabídce, tu nejsou. Skrytý obsah vidí jen jeho autor spolu s důvodem."
      title="Obsah"
    >
      <div className="mb-6 space-y-4">
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            setSearch(typed.trim());
          }}
        >
          <label className="block text-sm">
            <span className="font-medium">Druh</span>
            <NativeSelect
              onChange={(event) => onType(event.target.value as ContentType)}
              value={type}
            >
              {CONTENT_TYPES.map((value) => (
                <option key={value} value={value}>
                  {CONTENT_NAMES[value]}
                </option>
              ))}
            </NativeSelect>
          </label>
          <label className="block min-w-0 grow text-sm sm:max-w-sm">
            <span className="font-medium">Hledat v textu</span>
            <input
              className={`${fieldClass} h-11`}
              maxLength={100}
              onChange={(event) => setTyped(event.target.value)}
              type="search"
              value={typed}
            />
          </label>
          <Button type="submit" variant="outline">
            Hledat
          </Button>
        </form>
        <Choices
          label="Stav"
          names={STATE_NAMES}
          onChange={setState}
          options={CONTENT_STATES}
          value={state}
        />
      </div>
      <ContentList search={search} state={state} type={type} />
    </AdminPage>
  );
};

export default ContentPage;
