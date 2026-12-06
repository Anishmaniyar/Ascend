-- Add companyName and searchVector columns to questions table
ALTER TABLE questions ADD COLUMN company_name VARCHAR(255);
ALTER TABLE questions ADD COLUMN search_vector VARCHAR(500);

-- Create composite index for cursor-based pagination: subtopic + difficulty + createdAt order
CREATE INDEX idx_questions_subtopic_difficulty_createdat ON questions (subtopic_id, difficulty, created_at DESC);

-- Create index for full-text search
CREATE INDEX idx_questions_search_vector ON questions USING GIN (search_vector);

-- Create index for company filtering
CREATE INDEX idx_questions_company_name ON questions (company_name);

-- Update existing records to have empty defaults (will be populated by application logic)
UPDATE questions SET company_name = '' WHERE company_name IS NULL;
UPDATE questions SET search_vector = '' WHERE search_vector IS NULL;