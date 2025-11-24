-- Migration: Add feedback comments and votes tables
-- Created: 2025-11-23

-- Create feedback_comments table
CREATE TABLE IF NOT EXISTS public.feedback_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    feedback_id UUID NOT NULL REFERENCES public.feedback(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    
    CONSTRAINT feedback_comments_text_length CHECK (char_length(text) >= 1 AND char_length(text) <= 2000)
);

-- Create feedback_votes table
CREATE TABLE IF NOT EXISTS public.feedback_votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    feedback_id UUID NOT NULL REFERENCES public.feedback(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    vote_type TEXT NOT NULL CHECK (vote_type IN ('upvote', 'downvote')),
    created_at TIMESTAMPTZ DEFAULT now(),
    
    -- Ensure one vote per user per feedback
    CONSTRAINT feedback_votes_user_feedback_unique UNIQUE (feedback_id, user_id)
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_feedback_comments_feedback_id ON public.feedback_comments(feedback_id);
CREATE INDEX IF NOT EXISTS idx_feedback_comments_user_id ON public.feedback_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_feedback_comments_created_at ON public.feedback_comments(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_feedback_votes_feedback_id ON public.feedback_votes(feedback_id);
CREATE INDEX IF NOT EXISTS idx_feedback_votes_user_id ON public.feedback_votes(user_id);
CREATE INDEX IF NOT EXISTS idx_feedback_votes_vote_type ON public.feedback_votes(vote_type);

-- Add trigger to update updated_at on comments
CREATE OR REPLACE FUNCTION update_feedback_comments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_feedback_comments_updated_at
    BEFORE UPDATE ON public.feedback_comments
    FOR EACH ROW
    EXECUTE FUNCTION update_feedback_comments_updated_at();

-- Enable Row Level Security (RLS)
ALTER TABLE public.feedback_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback_votes ENABLE ROW LEVEL SECURITY;

-- RLS Policies for feedback_comments

-- Anyone can read comments
CREATE POLICY "Anyone can read feedback comments"
    ON public.feedback_comments
    FOR SELECT
    USING (true);

-- Authenticated users can create comments
CREATE POLICY "Authenticated users can create feedback comments"
    ON public.feedback_comments
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

-- Users can update their own comments
CREATE POLICY "Users can update their own feedback comments"
    ON public.feedback_comments
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Users can delete their own comments
CREATE POLICY "Users can delete their own feedback comments"
    ON public.feedback_comments
    FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id);

-- RLS Policies for feedback_votes

-- Anyone can read votes (for displaying counts)
CREATE POLICY "Anyone can read feedback votes"
    ON public.feedback_votes
    FOR SELECT
    USING (true);

-- Authenticated users can vote
CREATE POLICY "Authenticated users can vote on feedback"
    ON public.feedback_votes
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

-- Users can update their own votes (change from upvote to downvote or vice versa)
CREATE POLICY "Users can update their own votes"
    ON public.feedback_votes
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Users can delete their own votes (remove vote)
CREATE POLICY "Users can delete their own votes"
    ON public.feedback_votes
    FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id);

-- Add comments about the tables
COMMENT ON TABLE public.feedback_comments IS 'Comments on feedback submissions';
COMMENT ON TABLE public.feedback_votes IS 'Upvotes and downvotes on feedback submissions';

COMMENT ON COLUMN public.feedback_comments.feedback_id IS 'Reference to the feedback being commented on';
COMMENT ON COLUMN public.feedback_comments.user_id IS 'User who created the comment';
COMMENT ON COLUMN public.feedback_comments.text IS 'Comment text (1-2000 characters)';

COMMENT ON COLUMN public.feedback_votes.feedback_id IS 'Reference to the feedback being voted on';
COMMENT ON COLUMN public.feedback_votes.user_id IS 'User who cast the vote';
COMMENT ON COLUMN public.feedback_votes.vote_type IS 'Type of vote: upvote or downvote';
