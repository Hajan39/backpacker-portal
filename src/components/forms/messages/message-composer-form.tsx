import { useTranslation } from "react-i18next";
import { useAppForm } from "../form-context";

type MessageComposerFormData = {
  text: string;
};

type MessageComposerFormProps = {
  onSubmit: (data: MessageComposerFormData) => Promise<void>;
  loading?: boolean;
  placeholder?: string;
};

const MessageComposerForm: React.FC<MessageComposerFormProps> = ({
  onSubmit,
  loading = false,
  placeholder,
}) => {
  const { t } = useTranslation();

  const form = useAppForm({
    defaultValues: { text: "" },
    onSubmit: async ({ value }) => {
      await onSubmit(value);
      // Reset form after successful submission
      form.reset();
    },
  });

  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <form.AppField name="text">
        {(field) => (
          <field.TextField
            aria-label={t("messages.ariaLabel", "Type a message")}
            name="text"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void form.handleSubmit();
              }
            }}
            placeholder={
              placeholder || t("messages.placeholder", "Type a message...")
            }
          />
        )}
      </form.AppField>
      <form.SubmitButton
        disabled={!form.state.values.text.trim()}
        loading={loading}
      >
        {loading
          ? t("common.sending", "Sending...")
          : t("messages.send", "Send")}
      </form.SubmitButton>
    </form>
  );
};

export default MessageComposerForm;
