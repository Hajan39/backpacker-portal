import { supabase } from "@/settings/supabase";
import type { TablesInsert } from "@/types/database.types";

type CreateContactSubmission = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

export const ContactService = {
  /**
   * Submit a contact form to the database
   */
  async submitContactForm(data: CreateContactSubmission): Promise<string> {
    // Get current user if authenticated (optional)
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const submission: TablesInsert<"contact_submissions"> = {
      name: data.name,
      email: data.email,
      subject: data.subject,
      message: data.message,
      user_id: user?.id ?? null,
      status: "new",
    };

    const { data: result, error } = await supabase
      .from("contact_submissions")
      .insert(submission)
      .select("id")
      .single();

    if (error) {
      throw new Error(`Failed to submit contact form: ${error.message}`);
    }

    // Fire-and-forget email notification (non-fatal).
    // A 429 response from the server-side rate limiter is handled silently here —
    // the contact form submission already succeeded in Supabase, so the email
    // notification failure is non-fatal from the user's perspective.
    void fetch("/api/send-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "contact",
        name: data.name,
        email: data.email,
        subject: data.subject,
        message: data.message,
      }),
    }).catch((err: unknown) => {
      console.warn("Contact email notification failed:", err);
    });

    return result.id;
  },
};
