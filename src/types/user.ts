// User types for profile management
// Note: Use Tables<'users'> from database.types.ts directly

import type { Tables, TablesInsert, TablesUpdate } from "@/settings/supabase";
import type { MemberLinks } from "@/utils/social-link";

// Type aliases for easier migration
export type User = Tables<"users">;
export type CreateUserProfileData = TablesInsert<"users">;
export type UpdateUserProfileData = TablesUpdate<"users">;

export type UserProfile = Tables<"users"> & {
  profile_data?: {
    languages?: string[];
    interests?: string[];
    social_media?: MemberLinks;
    /** The member agreed to show the links under their stories. */
    links_under_stories?: boolean;
    preferences?: {
      accommodation?: string[];
      work_types?: string[];
      destinations?: string[];
    };
  };
};

export type UserRole = "USER" | "JOB_POSTER" | "ADMIN";
