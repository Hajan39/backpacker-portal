/**
 * Contact Form Types
 *
 * Types for contact form functionality and contact submissions.
 */

export interface ContactFormData {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'pending' | 'read' | 'responded';
  user_id?: string;
  created_at: string;
  updated_at: string;
}

export type ContactStatus = ContactSubmission['status'];
