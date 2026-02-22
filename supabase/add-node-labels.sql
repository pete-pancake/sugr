-- Add label column to nodes table
-- Run this SQL in your Supabase SQL Editor

-- Add label column with default empty string
ALTER TABLE nodes ADD COLUMN IF NOT EXISTS label TEXT NOT NULL DEFAULT '';

-- Create index for searching by label (optional, for future search feature)
CREATE INDEX IF NOT EXISTS idx_nodes_label ON nodes(label);

-- Comment on the column
COMMENT ON COLUMN nodes.label IS 'Text label displayed on the node';
