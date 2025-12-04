import type { User } from "@supabase/supabase-js";
import { supabase } from "@/settings/supabase";
import type {
  CreateUserProfileData,
  UpdateUserProfileData,
  UserProfile,
} from "@/types/user";

export const UserService = {
  /**
   * Create user profile
   * Volá se po registraci uživatele
   */
  async createProfile(
    user: User,
    data: CreateUserProfileData
  ): Promise<UserProfile> {
    try {
      // Log profile creation activity
      console.log("Creating user profile in Supabase:", user.id);

      const { data: profile, error } = await supabase
        .from("users")
        .insert(data)
        .select()
        .single();

      if (error) {
        console.error("Error creating user profile:", error);
        throw new Error(`Failed to create user profile: ${error.message}`);
      }

      return profile as UserProfile;
    } catch (error) {
      console.error("Error creating user profile:", error);
      throw error;
    }
  },

  /**
   * Get user profile by ID
   */
  async getProfile(userId: string): Promise<UserProfile | null> {
    try {
      const { data: profile, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", userId)
        .is("deleted_at", null)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          // Not found
          return null;
        }
        console.error("Error fetching user profile:", error);
        throw new Error(`Failed to fetch user profile: ${error.message}`);
      }

      return profile as UserProfile;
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

      const { data: profile, error } = await supabase
        .from("users")
        .update(data)
        .eq("id", userId)
        .select()
        .single();

      if (error) {
        console.error("Error updating user profile:", error);
        throw new Error(`Failed to update user profile: ${error.message}`);
      }

      return profile as UserProfile;
    } catch (error) {
      console.error("Error updating user profile:", error);
      throw error;
    }
  },

  /**
   * Delete user profile (soft delete)
   */
  async deleteProfile(userId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from("users")
        .update({
          is_visible_in_community: false,
          deleted_at: new Date().toISOString(),
        })
        .eq("id", userId);

      if (error) {
        console.error("Error deleting user profile:", error);
        throw new Error(`Failed to delete user profile: ${error.message}`);
      }
    } catch (error) {
      console.error("Error deleting user profile:", error);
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
            result_limit: limit,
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
          .select("*")
          .eq("is_visible_in_community", true)
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
          .range(offset, offset + limit - 1);

        if (error) {
          throw new Error(`Failed to fetch public profiles: ${error.message}`);
        }

        return (profiles as UserProfile[]) ?? [];
      }
    } catch (error) {
      console.error("Error fetching public profiles:", error);
      // If it's a network error, provide more context
      if (
        error instanceof TypeError &&
        error.message.includes("Failed to fetch")
      ) {
        throw new Error(
          "Failed to fetch public profiles: Network error. Please check your internet connection and Supabase configuration."
        );
      }
      throw error;
    }
  },

  async getPublicProfileByUserId(userId: string): Promise<UserProfile | null> {
    try {
      const { data: profile, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", userId)
        .single();

      if (error) {
        console.error("Error fetching public profile by user ID:", error);
        throw new Error(
          `Failed to fetch public profile by user ID: ${error.message}`
        );
      }

      return profile as UserProfile;
    } catch (error) {
      // If it's a network error, provide more context
      if (
        error instanceof TypeError &&
        error.message.includes("Failed to fetch")
      ) {
        throw new Error(
          "Failed to fetch public profile: Network error. Please check your internet connection and Supabase configuration."
        );
      }
      throw error;
    }
  },
};
