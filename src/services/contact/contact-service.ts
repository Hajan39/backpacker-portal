/**
 * Contact Service
 *
 * Handles contact form submissions using Supabase for storage.
 * Provides GDPR-compliant contact form functionality.
 *
 * ## Database Schema
 * ```sql
 * CREATE TABLE contact_submissions (
 *   id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
 *   name TEXT NOT NULL,
 *   email TEXT NOT NULL,
 *   subject TEXT NOT NULL,
 *   message TEXT NOT NULL,
 *   status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'read', 'responded')),
 *   user_id UUID REFERENCES users(id), -- optional for authenticated users
 *   created_at TIMESTAMP DEFAULT NOW(),
 *   updated_at TIMESTAMP DEFAULT NOW()
 * );
 *
 * -- RLS Policy
 * ALTER TABLE contact_submissions ENABLE ROW LEVEL SECURITY;
 * CREATE POLICY "Users can view their own submissions" ON contact_submissions
 *   FOR SELECT USING (auth.uid() = user_id);
 * CREATE POLICY "Anyone can create submissions" ON contact_submissions
 *   FOR INSERT WITH CHECK (true);
 * ```
 */

import { supabase } from "@/settings/supabase";
import type { ContactFormData } from "@/types/contact";
import { formValidators } from "@/utils/form-validation";

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "pending" | "read" | "responded" | null;
  user_id: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export class ContactService {
  /**
   * Submit contact form
   * Creates a new contact submission in the database
   */
  async submitContactForm(formData: ContactFormData): Promise<string> {
    try {
      // Get current user if authenticated
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const submission = {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        subject: formData.subject.trim(),
        message: formData.message.trim(),
        status: "pending" as const,
        user_id: user?.id || null,
      };

      const { data, error } = await supabase
        .from("contact_submissions")
        .insert([submission])
        .select("id")
        .single();

      if (error) {
        console.error("Contact form submission error:", error);
        throw new Error("Failed to submit contact form. Please try again.");
      }

      return data.id;
    } catch (error) {
      console.error("Contact service error:", error);
      throw error instanceof Error
        ? error
        : new Error("Failed to submit contact form. Please try again.");
    }
  }

  /**
   * Get user's contact submissions (if authenticated)
   * Only returns submissions made by the authenticated user
   */
  async getUserSubmissions(): Promise<ContactSubmission[]> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return [];
      }

      const { data, error } = await supabase
        .from("contact_submissions")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Get user submissions error:", error);
        throw new Error("Failed to load contact submissions.");
      }

      return (data || []) as ContactSubmission[];
    } catch (error) {
      console.error("Contact service error:", error);
      throw error instanceof Error
        ? error
        : new Error("Failed to load contact submissions.");
    }
  }

  /**
   * Get contact submission by ID (for admin purposes)
   * Note: This would typically be restricted to admin users
   */
  async getSubmissionById(id: string): Promise<ContactSubmission | null> {
    try {
      const { data, error } = await supabase
        .from("contact_submissions")
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          // No rows returned
          return null;
        }
        console.error("Get submission by ID error:", error);
        throw new Error("Failed to load contact submission.");
      }

      return data as ContactSubmission;
    } catch (error) {
      console.error("Contact service error:", error);
      throw error instanceof Error
        ? error
        : new Error("Failed to load contact submission.");
    }
  }

  /**
   * Update submission status (for admin purposes)
   * Note: This would typically be restricted to admin users
   */
  async updateSubmissionStatus(
    id: string,
    status: ContactSubmission["status"]
  ): Promise<void> {
    try {
      const { error } = await supabase
        .from("contact_submissions")
        .update({
          status,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);

      if (error) {
        console.error("Update submission status error:", error);
        throw new Error("Failed to update submission status.");
      }
    } catch (error) {
      console.error("Contact service error:", error);
      throw error instanceof Error
        ? error
        : new Error("Failed to update submission status.");
    }
  }

  /**
   * Validate contact form data
   */
  validateContactData(data: ContactFormData): {
    isValid: boolean;
    errors: string[];
  } {
    return formValidators.contactForm(data);
  }
}

// Export singleton instance
export const contactService = new ContactService();
