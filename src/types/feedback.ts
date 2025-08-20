export interface Feedback {
  id: string;
  userId: string;
  userEmail: string;
  userName?: string;
  type: FeedbackType;
  category: FeedbackCategory;
  title: string;
  description: string;
  priority: FeedbackPriority;
  status: FeedbackStatus;
  attachments?: string[];
  tags?: string[];
  upvotes: number;
  downvotes: number;
  comments: FeedbackComment[];
  createdAt: Date;
  updatedAt: Date;
  assignedTo?: string;
  estimatedEffort?: string;
  roadmap?: string;
}

export type FeedbackType =
  | 'bug'
  | 'feature'
  | 'improvement'
  | 'question'
  | 'other';

export type FeedbackCategory =
  | 'ui-ux'
  | 'performance'
  | 'functionality'
  | 'mobile'
  | 'accessibility'
  | 'internationalization'
  | 'security'
  | 'documentation'
  | 'other';

export type FeedbackPriority = 'low' | 'medium' | 'high' | 'critical';

export type FeedbackStatus =
  | 'submitted'
  | 'under-review'
  | 'planned'
  | 'in-progress'
  | 'testing'
  | 'completed'
  | 'rejected'
  | 'duplicate';

export interface FeedbackComment {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  content: string;
  createdAt: Date;
  isStaff?: boolean;
}

export interface FeedbackFilters {
  type?: FeedbackType;
  category?: FeedbackCategory;
  priority?: FeedbackPriority;
  status?: FeedbackStatus;
  search?: string;
  sortBy?: 'createdAt' | 'priority' | 'upvotes' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}

export interface FeedbackStats {
  total: number;
  byType: Record<FeedbackType, number>;
  byCategory: Record<FeedbackCategory, number>;
  byPriority: Record<FeedbackPriority, number>;
  byStatus: Record<FeedbackStatus, number>;
  recentActivity: number;
  topContributors: Array<{
    userId: string;
    userName: string;
    contributions: number;
  }>;
}
