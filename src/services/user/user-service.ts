import type { User } from "@supabase/supabase-js";
import { supabase } from "@/settings/supabase";
import type {
  CreateUserProfileData,
  UpdateUserProfileData,
  UserProfile,
} from "@/types/user";
import { handleNetworkError } from "@/utils/supabase-helpers";

/** PostgreSQL code for a unique violation. */
const DUPLICATE_ROW = "23505";
/** PostgREST code for "function does not exist" (database not migrated yet). */
const FUNCTION_MISSING = "PGRST202";

/** Columns of another member that the API is allowed to read. */
const PUBLIC_PROFILE_COLUMNS =
  "id, name, display_name, first_name, last_name, bio, location, nationality, profile_picture, role, travel_experience, is_visible_in_community, profile_data, created_at, updated_at, deleted_at";

/**
 * Loads a profile through the database functions that decide what the caller
 * may see: the full row for the signed-in user, a copy without contact data
 * for anyone else. Email, date of birth and last sign-in are not readable
 * from the table directly.
 */
async function loadProfile(userId: string): Promise<UserProfile | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const isOwn = session?.user.id === userId;

  const { data, error } = isOwn
    ? await supabase.rpc("get_my_profile")
    : await supabase.rpc("get_user_profile", { p_user_id: userId });

  if (error) {
    if (error.code !== FUNCTION_MISSING) {
      throw new Error(`Failed to fetch user profile: ${error.message}`);
    }
    const legacy = await supabase
      .from("users")
      .select("*")
      .eq("id", userId)
      .is("deleted_at", null)
      .maybeSingle();
    if (legacy.error) {
      throw new Error(`Failed to fetch user profile: ${legacy.error.message}`);
    }
    return (legacy.data as UserProfile | null) ?? null;
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row || row.deleted_at) {
    return null;
  }
  return row as UserProfile;
}

const firstProfiles = new Map<string, Promise<UserProfile>>();

export const UserService = {
  /**
   * Create user profile
   * Volá se po registraci uživatele
   */
  async createProfile(data: CreateUserProfileData): Promise<UserProfile> {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      // The database only accepts a profile with the member's own id.
      const profileId = data.id ?? session?.user.id;
      const { error } = await supabase
        .from("users")
        .insert({ ...data, id: profileId });

      // Another tab or listener may have created it a moment earlier.
      if (error && error.code !== DUPLICATE_ROW) {
        console.error("Error creating user profile:", error);
        throw new Error(`Failed to create user profile: ${error.message}`);
      }

      const profile = profileId ? await loadProfile(profileId) : null;
      if (!profile) {
        throw new Error("Failed to create user profile: profile not found");
      }
      return profile;
    } catch (error) {
      console.error("Error creating user profile:", error);
      throw error;
    }
  },

  /**
   * What every member starts with, from what the sign-in service knows. Signing
   * in and the page both ask for it, so the row is made once for them together.
   */
  createFirstProfile({
    id,
    email,
    user_metadata: known = {},
  }: User): Promise<UserProfile> {
    const started = firstProfiles.get(id);
    if (started) {
      return started;
    }
    const creating = UserService.createProfile({
      id,
      email: email || "",
      name: known.full_name || "",
      display_name: known.full_name || "",
      first_name: known.first_name || "",
      last_name: known.last_name || "",
      bio: known.bio || "",
      location: known.location || "",
      nationality: known.nationality || "",
      // A date column: "" would make the database reject the whole row.
      date_of_birth: known.date_of_birth || null,
      profile_picture: known.avatar_url || "",
      profile_data: {
        languages: [],
        interests: [],
        socialMedia: {},
        preferences: {},
      },
      travel_experience: "beginner",
      // Not said: the home page asks, until then the profile is hidden.
      role: "USER",
    });
    firstProfiles.set(id, creating);
    // After a failure the next attempt starts again.
    creating.catch(() => firstProfiles.delete(id));
    return creating;
  },

  /**
   * Get user profile by ID
   */
  async getProfile(userId: string): Promise<UserProfile | null> {
    try {
      return await loadProfile(userId);
    } catch (error) {
      console.error("Error fetching user profile:", error);
      throw error;
    }
  },

  /**
   * Update user profile
   */
  async updateProfile(
    userId: string,
    data: UpdateUserProfileData
  ): Promise<UserProfile> {
    try {
      // Zkontrolovat zda profil existuje
      const existingProfile = await this.getProfile(userId);
      if (!existingProfile) {
        throw new Error("User profile not found");
      }

      const { error } = await supabase
        .from("users")
        .update(data)
        .eq("id", userId);

      if (error) {
        console.error("Error updating user profile:", error);
        throw new Error(`Failed to update user profile: ${error.message}`);
      }

      const profile = await loadProfile(userId);
      if (!profile) {
        throw new Error("User profile not found");
      }
      return profile;
    } catch (error) {
      console.error("Error updating user profile:", error);
      throw error;
    }
  },

  /**
   * Search user profiles
   * Používá helper funkci search_users vytvořenou v SQL
   */
  async searchProfiles(searchTerm: string, limit = 10): Promise<UserProfile[]> {
    try {
      const { data: profiles, error } = await supabase.rpc("search_users", {
        search_term: searchTerm,
        result_limit: limit,
      });

      if (error) {
        console.error("Error searching profiles:", error);
        throw new Error(`Failed to search profiles: ${error.message}`);
      }

      return (profiles as UserProfile[]) ?? [];
    } catch (error) {
      console.error("Error searching profiles:", error);
      throw error;
    }
  },

  /**
   * Get public user profiles with pagination support
   * Používá helper funkci get_public_profiles vytvořenou v SQL
   */
  async getPublicProfiles(options?: {
    limit?: number;
    offset?: number;
  }): Promise<UserProfile[]> {
    try {
      const { limit = 20, offset = 0 } = options || {};

      // Try using RPC function first, fallback to direct query
      try {
        const { data: profiles, error } = await supabase.rpc(
          "get_public_profiles",
          {
            // The RPC has no offset, so ask for everything up to the end of
            // the requested page and slice it here.
            result_limit: offset + limit,
          }
        );

        if (error) {
          throw error;
        }

        // Manual offset handling since RPC doesn't support it
        return ((profiles as UserProfile[]) ?? []).slice(
          offset,
          offset + limit
        );
      } catch (rpcError) {
        console.warn(
          "RPC function not available, using direct query",
          rpcError
        );

        // Fallback to direct query
        const { data: profiles, error } = await supabase
          .from("users")
          .select(PUBLIC_PROFILE_COLUMNS)
          .eq("is_visible_in_community", true)
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
          .order("id")
          .range(offset, offset + limit - 1);

        if (error) {
          throw new Error(`Failed to fetch public profiles: ${error.message}`);
        }

        return (profiles as UserProfile[]) ?? [];
      }
    } catch (error) {
      console.error("Error fetching public profiles:", error);
      handleNetworkError("Failed to fetch public profiles", error);
    }
  },

  async getPublicProfileByUserId(userId: string): Promise<UserProfile | null> {
    try {
      return await loadProfile(userId);
    } catch (error) {
      handleNetworkError("Failed to fetch public profile", error);
    }
  },
};
