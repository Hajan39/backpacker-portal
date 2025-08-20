import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../../settings/firebase';
import type {
  Feedback,
  FeedbackCategory,
  FeedbackPriority,
  FeedbackStatus,
  FeedbackType,
} from '../../types/feedback';
import { withFirebaseRetry } from '../../utils/retry';

export class FeedbackService {
  private readonly collectionName = 'feedback';

  /**
   * Submit new feedback
   */
  async submitFeedback(
    feedback: Omit<
      Feedback,
      'id' | 'createdAt' | 'updatedAt' | 'upvotes' | 'downvotes' | 'comments'
    >
  ): Promise<string> {
    const feedbackData = {
      ...feedback,
      upvotes: 0,
      downvotes: 0,
      comments: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await withFirebaseRetry(() =>
      addDoc(collection(db, this.collectionName), feedbackData)
    );

    return docRef.id;
  }

  /**
   * Get feedback by ID
   */
  async getFeedback(id: string): Promise<Feedback | null> {
    const docRef = doc(db, this.collectionName, id);
    const docSnap = await withFirebaseRetry(() => getDoc(docRef));

    if (!docSnap.exists()) {
      return null;
    }

    const data = docSnap.data();
    return {
      id: docSnap.id,
      ...data,
      createdAt: data.createdAt?.toDate() || new Date(),
      updatedAt: data.updatedAt?.toDate() || new Date(),
    } as Feedback;
  }

  /**
   * Get feedback list with filters
   */
  async getFeedbackList(
    filters: {
      type?: FeedbackType;
      category?: FeedbackCategory;
      priority?: FeedbackPriority;
      status?: FeedbackStatus;
      sortBy?: keyof Feedback;
      sortOrder?: 'asc' | 'desc';
    } = {},
    pageSize = 20
  ): Promise<Feedback[]> {
    let q = query(collection(db, this.collectionName));

    // Apply filters
    if (filters.type) {
      q = query(q, where('type', '==', filters.type));
    }
    if (filters.category) {
      q = query(q, where('category', '==', filters.category));
    }
    if (filters.priority) {
      q = query(q, where('priority', '==', filters.priority));
    }
    if (filters.status) {
      q = query(q, where('status', '==', filters.status));
    }

    // Apply sorting
    const sortBy = filters.sortBy || 'createdAt';
    const sortOrder = filters.sortOrder || 'desc';
    q = query(q, orderBy(sortBy, sortOrder === 'desc' ? 'desc' : 'asc'));

    // Apply pagination
    q = query(q, limit(pageSize));

    const querySnapshot = await withFirebaseRetry(() => getDocs(q));
    const feedbacks: Feedback[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      feedbacks.push({
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
      } as Feedback);
    });

    return feedbacks;
  }

  /**
   * Update feedback
   */
  async updateFeedback(id: string, updates: Partial<Feedback>): Promise<void> {
    const docRef = doc(db, this.collectionName, id);
    await withFirebaseRetry(() =>
      updateDoc(docRef, {
        ...updates,
        updatedAt: serverTimestamp(),
      })
    );
  }

  /**
   * Delete feedback
   */
  async deleteFeedback(id: string): Promise<void> {
    const docRef = doc(db, this.collectionName, id);
    await withFirebaseRetry(() => deleteDoc(docRef));
  }

  /**
   * Add comment to feedback
   */
  async addComment(
    feedbackId: string,
    comment: { text: string; userId: string; userName: string }
  ): Promise<void> {
    const docRef = doc(db, this.collectionName, feedbackId);
    const commentData = {
      text: comment.text,
      userId: comment.userId,
      userName: comment.userName,
      createdAt: serverTimestamp(),
    };

    await withFirebaseRetry(() =>
      updateDoc(docRef, {
        comments: arrayUnion(commentData),
        updatedAt: serverTimestamp(),
      })
    );
  }

  /**
   * Remove comment from feedback
   */
  async removeComment(feedbackId: string, commentId: string): Promise<void> {
    const docRef = doc(db, this.collectionName, feedbackId);
    const feedback = await this.getFeedback(feedbackId);

    if (!feedback) {
      return;
    }

    const updatedComments = feedback.comments.filter((c) => c.id !== commentId);

    await withFirebaseRetry(() =>
      updateDoc(docRef, {
        comments: updatedComments,
        updatedAt: serverTimestamp(),
      })
    );
  }

  /**
   * Upvote feedback
   */
  async upvoteFeedback(id: string): Promise<void> {
    const docRef = doc(db, this.collectionName, id);
    await withFirebaseRetry(() =>
      updateDoc(docRef, {
        upvotes: increment(1),
        updatedAt: serverTimestamp(),
      })
    );
  }

  /**
   * Downvote feedback
   */
  async downvoteFeedback(id: string): Promise<void> {
    const docRef = doc(db, this.collectionName, id);
    await withFirebaseRetry(() =>
      updateDoc(docRef, {
        downvotes: increment(1),
        updatedAt: serverTimestamp(),
      })
    );
  }

  /**
   * Get feedback statistics
   */
  async getFeedbackStats(): Promise<{
    total: number;
    byType: Record<FeedbackType, number>;
    byCategory: Record<FeedbackCategory, number>;
    byPriority: Record<FeedbackPriority, number>;
    byStatus: Record<FeedbackStatus, number>;
  }> {
    const q = query(collection(db, this.collectionName));
    const querySnapshot = await withFirebaseRetry(() => getDocs(q));

    const stats = {
      total: querySnapshot.size,
      byType: {
        bug: 0,
        feature: 0,
        improvement: 0,
        question: 0,
        other: 0,
      },
      byCategory: {
        'ui-ux': 0,
        performance: 0,
        functionality: 0,
        mobile: 0,
        accessibility: 0,
        internationalization: 0,
        security: 0,
        documentation: 0,
        other: 0,
      },
      byPriority: {
        low: 0,
        medium: 0,
        high: 0,
        critical: 0,
      },
      byStatus: {
        submitted: 0,
        'under-review': 0,
        planned: 0,
        'in-progress': 0,
        testing: 0,
        completed: 0,
        rejected: 0,
        duplicate: 0,
      },
    };

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      if (data.type && stats.byType[data.type as FeedbackType] !== undefined) {
        stats.byType[data.type as FeedbackType]++;
      }
      if (
        data.category &&
        stats.byCategory[data.category as FeedbackCategory] !== undefined
      ) {
        stats.byCategory[data.category as FeedbackCategory]++;
      }
      if (
        data.priority &&
        stats.byPriority[data.priority as FeedbackPriority] !== undefined
      ) {
        stats.byPriority[data.priority as FeedbackPriority]++;
      }
      if (
        data.status &&
        stats.byStatus[data.status as FeedbackStatus] !== undefined
      ) {
        stats.byStatus[data.status as FeedbackStatus]++;
      }
    });

    return stats;
  }

  /**
   * Search feedback by text
   */
  async searchFeedback(
    searchTerm: string,
    filters: {
      type?: FeedbackType;
      category?: FeedbackCategory;
      priority?: FeedbackPriority;
      status?: FeedbackStatus;
      sortBy?: keyof Feedback;
      sortOrder?: 'asc' | 'desc';
    } = {}
  ): Promise<Feedback[]> {
    // Note: Firestore doesn't support full-text search natively
    // This is a simple implementation - in production you might want to use Algolia or similar
    const allFeedback = await this.getFeedbackList(filters, 1000);

    return allFeedback.filter(
      (feedback) =>
        feedback.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        feedback.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        feedback.tags?.some((tag) =>
          tag.toLowerCase().includes(searchTerm.toLowerCase())
        )
    );
  }
}

export const feedbackService = new FeedbackService();
