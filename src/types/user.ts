// User types for profile management
// Note: Primary UserProfile type is now defined in database.types.ts as Tables<'users'>
// This file maintains compatibility types for the old Firebase structure

import type { Tables, TablesInsert, TablesUpdate } from "../settings/supabase";

export type UserProfile = Tables<"users"> & {
  profile_data?: {
    languages?: string[];
    interests?: string[];
    social_media?: {
      instagram?: string;
      facebook?: string;
      linkedin?: string;
    };
    preferences?: {
      accommodation?: string[];
      work_types?: string[];
      destinations?: string[];
    };
  };
};
export type CreateUserProfileData = TablesInsert<"users">;
export type UpdateUserProfileData = TablesUpdate<"users">;

export type UserRole = "USER" | "JOB_POSTER" | "ADMIN";
