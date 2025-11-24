import { supabase } from "@/settings/supabase";
import type {
  CreateGroupData,
  Group,
  GroupQueryOptions,
  GroupWithDetails,
  UpdateGroupData,
} from "@/types/groups";

export class GroupsService {
  /**
   * Get all groups with optional filtering
   */
  static async getGroups(
    options?: GroupQueryOptions
  ): Promise<GroupWithDetails[]> {
    try {
      let query = supabase.from("groups").select(`
        *,
        group_members(count),
        group_invitations(count)
      `);

      if (options?.filters) {
        const { filters } = options;

        if (filters.status) {
          query = query.eq("status", filters.status);
        }

        if (filters.is_public !== undefined) {
          query = query.eq("is_public", filters.is_public);
        }

        if (filters.search) {
          query = query.or(
            `name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`
          );
        }

        if (filters.member_id) {
          query = query.eq("group_members.user_id", filters.member_id);
        }
      }

      if (options?.sort) {
        query = query.order(options.sort.by, {
          ascending: options.sort.order === "asc",
        });
      }

      if (options?.pagination) {
        const { limit, offset } = options.pagination;
        query = query.range(offset, offset + limit - 1);
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(`Failed to fetch groups: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      // If it's a network error, provide more context
      if (
        error instanceof TypeError &&
        error.message.includes("Failed to fetch")
      ) {
        throw new Error(
          "Failed to fetch groups: Network error. Please check your internet connection and Supabase configuration."
        );
      }
      throw error;
    }
  }

  /**
   * Get a single group by ID
   */
  static async getGroupById(id: string): Promise<GroupWithDetails | null> {
    const { data, error } = await supabase
      .from("groups")
      .select(`
        *,
        group_members(*),
        group_invitations(*)
      `)
      .eq("id", id)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return null;
      }
      throw new Error(`Failed to fetch group: ${error.message}`);
    }

    return data;
  }

  /**
   * Create a new group
   */
  static async createGroup(
    groupData: CreateGroupData,
    ownerId: string
  ): Promise<Group> {
    const { data, error } = await supabase
      .from("groups")
      .insert({
        ...groupData,
        owner_id: ownerId,
        status: "active",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create group: ${error.message}`);
    }

    // Add owner as admin member
    await GroupsService.addMember(data.id, ownerId, "admin");

    return data;
  }

  /**
   * Update a group
   */
  static async updateGroup(
    id: string,
    updates: UpdateGroupData
  ): Promise<Group> {
    const { data, error } = await supabase
      .from("groups")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update group: ${error.message}`);
    }

    return data;
  }

  /**
   * Delete a group
   */
  static async deleteGroup(id: string): Promise<void> {
    const { error } = await supabase.from("groups").delete().eq("id", id);

    if (error) {
      throw new Error(`Failed to delete group: ${error.message}`);
    }
  }

  /**
   * Add a member to a group
   */
  static async addMember(
    groupId: string,
    userId: string,
    role = "member"
  ): Promise<void> {
    const { error } = await supabase.from("group_members").insert({
      group_id: groupId,
      user_id: userId,
      role,
      joined_at: new Date().toISOString(),
    });

    if (error) {
      throw new Error(`Failed to add member: ${error.message}`);
    }
  }

  /**
   * Remove a member from a group
   */
  static async removeMember(groupId: string, userId: string): Promise<void> {
    const { error } = await supabase
      .from("group_members")
      .delete()
      .eq("group_id", groupId)
      .eq("user_id", userId);

    if (error) {
      throw new Error(`Failed to remove member: ${error.message}`);
    }
  }

  /**
   * Update member role
   */
  static async updateMemberRole(
    groupId: string,
    userId: string,
    role: string
  ): Promise<void> {
    const { error } = await supabase
      .from("group_members")
      .update({ role })
      .eq("group_id", groupId)
      .eq("user_id", userId);

    if (error) {
      throw new Error(`Failed to update member role: ${error.message}`);
    }
  }

  /**
   * Get user's groups
   */
  static async getUserGroups(userId: string): Promise<GroupWithDetails[]> {
    const { data, error } = await supabase
      .from("group_members")
      .select(`
        groups(*,
          group_members(count),
          group_invitations(count)
        )
      `)
      .eq("user_id", userId);

    if (error) {
      throw new Error(`Failed to fetch user groups: ${error.message}`);
    }

    return data?.map((item) => item.groups).filter(Boolean) || [];
  }

  /**
   * Check if user is member of group
   */
  static async isMember(groupId: string, userId: string): Promise<boolean> {
    const { data, error } = await supabase
      .from("group_members")
      .select("id")
      .eq("group_id", groupId)
      .eq("user_id", userId)
      .single();

    if (error && error.code !== "PGRST116") {
      throw new Error(`Failed to check membership: ${error.message}`);
    }

    return !!data;
  }

  /**
   * Get group members
   */
  static async getGroupMembers(groupId: string): Promise<any[]> {
    const { data, error } = await supabase
      .from("group_members")
      .select(`
        *,
        users(id, name, email, profile_picture)
      `)
      .eq("group_id", groupId);

    if (error) {
      throw new Error(`Failed to fetch group members: ${error.message}`);
    }

    return data || [];
  }
}
