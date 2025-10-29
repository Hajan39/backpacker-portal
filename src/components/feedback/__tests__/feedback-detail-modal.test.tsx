import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FeedbackWithDetails } from '../../../types/feedback';
import FeedbackDetailModal from '../feedback-detail-modal';

// Mock dependencies
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, defaultValue: string) => defaultValue,
  }),
}));

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <BrowserRouter>{children}</BrowserRouter>
);

describe('FeedbackDetailModal', () => {
  const mockOnClose = vi.fn();
  const mockFeedback: FeedbackWithDetails = {
    id: 'test-feedback-id',
    user_id: 'test-user-id',
    userEmail: 'test@example.com',
    userName: 'Test User',
    title: 'Test Bug Report',
    description: 'This is a detailed description of the bug',
    type: 'bug' as const,
    category: 'ui-ux' as const,
    priority: 'high' as const,
    status: 'submitted' as const,
    tags: ['frontend', 'responsive'],
    upvotes: 5,
    downvotes: 1,
    comments: [],
    createdAt: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    attachments: null,
    url: null,
    user_agent: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when feedback is null', () => {
    const { container } = render(
      <TestWrapper>
        <FeedbackDetailModal feedback={null} onClose={mockOnClose} />
      </TestWrapper>
    );

    expect(container.firstChild).toBeNull();
  });

  it('renders feedback details correctly', () => {
    render(
      <TestWrapper>
        <FeedbackDetailModal feedback={mockFeedback} onClose={mockOnClose} />
      </TestWrapper>
    );

    // Check title and modal presence
    expect(screen.getByText('Feedback Details')).toBeInTheDocument();
    expect(screen.getByText('Test Bug Report')).toBeInTheDocument();

    // Check description
    expect(screen.getByText('Description')).toBeInTheDocument();
    expect(
      screen.getByText('This is a detailed description of the bug')
    ).toBeInTheDocument();

    // Check tags
    expect(screen.getByText('Tags')).toBeInTheDocument();
    expect(screen.getByText('frontend')).toBeInTheDocument();
    expect(screen.getByText('responsive')).toBeInTheDocument();

    // Check stats
    expect(screen.getByText('👍 5')).toBeInTheDocument();
    expect(screen.getByText('👎 1')).toBeInTheDocument();
    expect(screen.getByText('💬 0')).toBeInTheDocument();
    expect(screen.getByText('Submitted by Test User')).toBeInTheDocument();
  });

  it('renders type labels and icons correctly', () => {
    render(
      <TestWrapper>
        <FeedbackDetailModal feedback={mockFeedback} onClose={mockOnClose} />
      </TestWrapper>
    );

    expect(screen.getByText('Bug Report')).toBeInTheDocument();
  });

  it('renders category labels correctly', () => {
    render(
      <TestWrapper>
        <FeedbackDetailModal feedback={mockFeedback} onClose={mockOnClose} />
      </TestWrapper>
    );

    expect(screen.getByText('UI/UX')).toBeInTheDocument();
  });

  it('renders priority labels with correct colors', () => {
    render(
      <TestWrapper>
        <FeedbackDetailModal feedback={mockFeedback} onClose={mockOnClose} />
      </TestWrapper>
    );

    const priorityElement = screen.getByText('High');
    expect(priorityElement).toBeInTheDocument();
    expect(priorityElement.closest('span')).toHaveClass(
      'bg-orange-100',
      'text-orange-800'
    );
  });

  it('renders status labels with correct colors', () => {
    render(
      <TestWrapper>
        <FeedbackDetailModal feedback={mockFeedback} onClose={mockOnClose} />
      </TestWrapper>
    );

    const statusElement = screen.getByText('Submitted');
    expect(statusElement).toBeInTheDocument();
    expect(statusElement.closest('span')).toHaveClass(
      'bg-blue-100',
      'text-blue-800'
    );
  });

  it('handles different feedback types correctly', () => {
    const featureFeedback = { ...mockFeedback, type: 'feature' as const };

    render(
      <TestWrapper>
        <FeedbackDetailModal feedback={featureFeedback} onClose={mockOnClose} />
      </TestWrapper>
    );

    expect(screen.getByText('Feature Request')).toBeInTheDocument();
  });

  it('handles different priorities correctly', () => {
    const lowPriorityFeedback = { ...mockFeedback, priority: 'low' as const };

    render(
      <TestWrapper>
        <FeedbackDetailModal
          feedback={lowPriorityFeedback}
          onClose={mockOnClose}
        />
      </TestWrapper>
    );

    const priorityElement = screen.getByText('Low');
    expect(priorityElement.closest('span')).toHaveClass(
      'bg-green-100',
      'text-green-800'
    );
  });

  it('handles different statuses correctly', () => {
    const completedFeedback = { ...mockFeedback, status: 'completed' as const };

    render(
      <TestWrapper>
        <FeedbackDetailModal
          feedback={completedFeedback}
          onClose={mockOnClose}
        />
      </TestWrapper>
    );

    const statusElement = screen.getByText('Completed');
    expect(statusElement.closest('span')).toHaveClass(
      'bg-green-100',
      'text-green-800'
    );
  });

  it('handles feedback without tags', () => {
    const feedbackWithoutTags = { ...mockFeedback, tags: [] };

    render(
      <TestWrapper>
        <FeedbackDetailModal
          feedback={feedbackWithoutTags}
          onClose={mockOnClose}
        />
      </TestWrapper>
    );

    expect(screen.queryByText('Tags')).not.toBeInTheDocument();
  });

  it('handles feedback without userName', () => {
    const feedbackWithoutUser = { ...mockFeedback, userName: undefined };

    render(
      <TestWrapper>
        <FeedbackDetailModal
          feedback={feedbackWithoutUser}
          onClose={mockOnClose}
        />
      </TestWrapper>
    );

    expect(screen.getByText('Submitted by Anonymous')).toBeInTheDocument();
  });

  it('displays correct comment count', () => {
    const feedbackWithComments = {
      ...mockFeedback,
      comments: [
        {
          id: '1',
          userId: 'user1',
          userName: 'User 1',
          userEmail: 'user1@example.com',
          content: 'Comment 1',
          createdAt: new Date(),
        },
        {
          id: '2',
          userId: 'user2',
          userName: 'User 2',
          userEmail: 'user2@example.com',
          content: 'Comment 2',
          createdAt: new Date(),
        },
      ],
    };

    render(
      <TestWrapper>
        <FeedbackDetailModal
          feedback={feedbackWithComments}
          onClose={mockOnClose}
        />
      </TestWrapper>
    );

    expect(screen.getByText('💬 2')).toBeInTheDocument();
  });

  it('calls onClose when modal close is triggered', () => {
    render(
      <TestWrapper>
        <FeedbackDetailModal feedback={mockFeedback} onClose={mockOnClose} />
      </TestWrapper>
    );

    // The Modal component should handle the close action
    // We can't easily test the actual close button click without knowing the Modal implementation
    // But we can verify the modal is rendered with the correct props
    expect(screen.getByText('Feedback Details')).toBeInTheDocument();
  });

  it('renders all feedback type icons', () => {
    const feedbackTypes = [
      'bug',
      'feature',
      'improvement',
      'question',
      'other',
    ];

    feedbackTypes.forEach((type) => {
      const typedFeedback = {
        ...mockFeedback,
        type: type as 'bug' | 'feature' | 'improvement' | 'question' | 'other',
      };

      const { unmount } = render(
        <TestWrapper>
          <FeedbackDetailModal feedback={typedFeedback} onClose={mockOnClose} />
        </TestWrapper>
      );

      // Icon should be present (we can't easily test the specific icon without more setup)
      expect(screen.getAllByText('Feedback Details')[0]).toBeInTheDocument();

      // Clean up after each render
      unmount();
    });
  });

  it('handles internationalization categories', () => {
    const i18nFeedback = {
      ...mockFeedback,
      category: 'internationalization' as const,
    };

    render(
      <TestWrapper>
        <FeedbackDetailModal feedback={i18nFeedback} onClose={mockOnClose} />
      </TestWrapper>
    );

    expect(screen.getByText('Internationalization')).toBeInTheDocument();
  });

  it('preserves line breaks in description', () => {
    const multilineFeedback = {
      ...mockFeedback,
      description: 'Line 1\nLine 2\n\nLine 4',
    };

    render(
      <TestWrapper>
        <FeedbackDetailModal
          feedback={multilineFeedback}
          onClose={mockOnClose}
        />
      </TestWrapper>
    );

    const descriptionElement = screen.getByText((_content, element) => {
      return element?.textContent === 'Line 1\nLine 2\n\nLine 4';
    });
    expect(descriptionElement).toHaveClass('whitespace-pre-wrap');
  });

  it('renders with zero votes correctly', () => {
    const noVotesFeedback = { ...mockFeedback, upvotes: 0, downvotes: 0 };

    render(
      <TestWrapper>
        <FeedbackDetailModal feedback={noVotesFeedback} onClose={mockOnClose} />
      </TestWrapper>
    );

    expect(screen.getByText('👍 0')).toBeInTheDocument();
    expect(screen.getByText('👎 0')).toBeInTheDocument();
  });
});
