import { useState } from "react";
import { AdminPage, Choices, SearchForm } from "@/components/admin/admin-page";
import { CONTENT_NAMES, STATE_NAMES } from "@/components/admin/admin-texts";
import { ContentList } from "@/components/admin/content-list";
import { Field } from "@/components/admin/field";
import { NativeSelect } from "@/components/ui/native-select";
import {
  CONTENT_STATES,
  CONTENT_TYPES,
  type ContentState,
  type ContentType,
} from "@/services/admin/admin-service";

type ContentPageProps = {
  type: ContentType;
  state: ContentState;
  onChange: (next: { type?: ContentType; state?: ContentState }) => void;
};

const ContentPage: React.FC<ContentPageProps> = ({ type, state, onChange }) => {
  const [search, setSearch] = useState("");
  return (
    <AdminPage
      filters={
        <>
          <SearchForm label="Hledat v textu" onSearch={setSearch}>
            <Field className="w-full sm:w-56" label="Druh">
              {(id) => (
                <NativeSelect
                  id={id}
                  onChange={(event) =>
                    onChange({ type: event.target.value as ContentType })
                  }
                  value={type}
                >
                  {CONTENT_TYPES.map((value) => (
                    <option key={value} value={value}>
                      {CONTENT_NAMES[value]}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
          </SearchForm>
          <Choices
            label="Stav"
            names={STATE_NAMES}
            onChange={(next) => onChange({ state: next })}
            options={CONTENT_STATES}
            value={state}
          />
        </>
      }
      intro="Soukromé příběhy, plány a zprávy tu nejsou."
      title="Obsah"
    >
      <ContentList search={search} state={state} type={type} />
    </AdminPage>
  );
};

export default ContentPage;
