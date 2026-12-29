import { serverUrl } from "@/settings/platform";
import { supabase } from "@/settings/supabase";
import type { TablesInsert } from "@/types/database.types";

type CreateContactSubmission = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

/**
 * Fire-and-forget email notification (non-fatal): the submission is already
 * stored. A guest names it by its id, which nobody else knows.
 */
async function notifyByEmail(submissionId: string): Promise<void> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const response = await fetch(serverUrl("/api/send-email"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(session && { Authorization: `Bearer ${session.access_token}` }),
    },
    body: JSON.stringify({ type: "contact", submissionId }),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
}

export const ContactService = {
  /**
   * Submit a contact form to the database
   */
  async submitContactForm(data: CreateContactSubmission): Promise<void> {
    // Get current user if authenticated (optional)
    const {
      data: { user },
    } = await supabase.auth.getUser();

    // The id is chosen here because guests cannot read the row back.
    const id = crypto.randomUUID();
    const submission: TablesInsert<"contact_submissions"> = {
      id,
      name: data.name,
      email: data.email,
      subject: data.subject,
      message: data.message,
      ...(user ? { user_id: user.id } : {}),
    };

    // No `.select()`: there is no SELECT policy for guests. `status` is left to
    // its database default.
    const { error } = await supabase
      .from("contact_submissions")
      .insert(submission);

    if (error) {
      throw new Error(`Failed to submit contact form: ${error.message}`);
    }

    void notifyByEmail(id).catch((err: unknown) => {
      console.warn("Contact email notification failed:", err);
    });
  },
};
