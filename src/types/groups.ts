import type { Tables, TablesInsert, TablesUpdate } from "./database.types";

// =====================================================
// GROUPS TYPES
// =====================================================

export type Group = Tables<"groups">;
export type GroupInsert = TablesInsert<"groups">;
export type GroupUpdate = TablesUpdate<"groups">;

export type GroupMember = Tables<"group_members">;
export type GroupMemberInsert = TablesInsert<"group_members">;
export type GroupMemberUpdate = TablesUpdate<"group_members">;

// Group invitations will be added when the table exists in the database
export type GroupInvitation = {
  id: string;
  group_id: string;
  user_id: string;
  invited_by: string;
  status: "pending" | "accepted" | "rejected" | "expired";
  created_at: string;
  updated_at: string;
};

export type GroupInvitationInsert = Omit<
  GroupInvitation,
  "id" | "created_at" | "updated_at"
>;
export type GroupInvitationUpdate = Partial<GroupInvitationInsert>;

// Extended types
export type GroupWithMembers = Group & {
  members?: GroupMember[];
  invitations?: GroupInvitation[];
};

export type GroupWithDetails = GroupWithMembers & {
  member_count?: number;
  admin_count?: number;
};

// Enums
export const GROUP_STATUS = {
  ACTIVE: "active",
  INACTIVE: "inactive",
  SUSPENDED: "suspended",
} as const;

export type GroupStatus = (typeof GROUP_STATUS)[keyof typeof GROUP_STATUS];

export const GROUP_ROLE = {
  ADMIN: "admin",
  MEMBER: "member",
  MODERATOR: "moderator",
} as const;

export type GroupRole = (typeof GROUP_ROLE)[keyof typeof GROUP_ROLE];

export const INVITATION_STATUS = {
  PENDING: "pending",
  ACCEPTED: "accepted",
  REJECTED: "rejected",
  EXPIRED: "expired",
} as const;

export type InvitationStatus =
  (typeof INVITATION_STATUS)[keyof typeof INVITATION_STATUS];

// Form types
export type CreateGroupData = {
  name: string;
  description?: string;
  is_public?: boolean;
  max_members?: number;
};

export type UpdateGroupData = {
  name?: string;
  description?: string;
  is_public?: boolean;
  max_members?: number;
  status?: GroupStatus;
};

// Filter types
export type GroupFilters = {
  status?: GroupStatus;
  is_public?: boolean;
  search?: string;
  member_id?: string;
};

export type GroupSortBy = "created_at" | "name" | "member_count";
export type GroupSortOrder = "asc" | "desc";

export type GroupQueryOptions = {
  filters?: GroupFilters;
  sort?: {
    by: GroupSortBy;
    order: GroupSortOrder;
  };
  pagination?: {
    limit: number;
    offset: number;
  };
};
