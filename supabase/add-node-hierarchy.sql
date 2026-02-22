-- Add node hierarchy and type features
-- Run this SQL in your Supabase SQL Editor

-- Add parent_id column for hierarchy (self-referencing)
ALTER TABLE nodes ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES nodes(id) ON DELETE SET NULL;

-- Add node_type column (default 'default')
ALTER TABLE nodes ADD COLUMN IF NOT EXISTS node_type TEXT NOT NULL DEFAULT 'default';

-- Add collapsed state column
ALTER TABLE nodes ADD COLUMN IF NOT EXISTS is_collapsed BOOLEAN NOT NULL DEFAULT false;

-- Create index for parent_id queries
CREATE INDEX IF NOT EXISTS idx_nodes_parent ON nodes(parent_id);
CREATE INDEX IF NOT EXISTS idx_nodes_type ON nodes(node_type);

-- Drop existing node_types table if it has wrong schema
DROP TABLE IF EXISTS node_types CASCADE;

-- Create node_types table for custom types per graph
CREATE TABLE node_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  graph_id UUID NOT NULL REFERENCES graphs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#4a5568',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(graph_id, name)
);

-- Enable RLS on node_types
ALTER TABLE node_types ENABLE ROW LEVEL SECURITY;

-- RLS policies for node_types
DROP POLICY IF EXISTS "Read node types in accessible graphs" ON node_types;
CREATE POLICY "Read node types in accessible graphs" ON node_types
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM graphs 
      WHERE graphs.id = node_types.graph_id 
      AND (is_public = true OR EXISTS (
        SELECT 1 FROM graph_members 
        WHERE graph_id = graphs.id AND user_id = auth.uid()
      ))
    )
  );

DROP POLICY IF EXISTS "Editors can manage node types" ON node_types;
CREATE POLICY "Editors can manage node types" ON node_types
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM graph_members 
      WHERE graph_id = node_types.graph_id 
      AND user_id = auth.uid() 
      AND role IN ('owner', 'editor')
    )
  );

-- Insert default types for existing graphs
INSERT INTO node_types (graph_id, name, color)
SELECT DISTINCT graph_id, 'default', '#4a5568'
FROM nodes
WHERE NOT EXISTS (
  SELECT 1 FROM node_types WHERE node_types.graph_id = nodes.graph_id AND node_types.name = 'default'
);

-- Add more default types
INSERT INTO node_types (graph_id, name, color)
SELECT DISTINCT graph_id, 'important', '#e53e3e'
FROM nodes
WHERE NOT EXISTS (
  SELECT 1 FROM node_types WHERE node_types.graph_id = nodes.graph_id AND node_types.name = 'important'
);

INSERT INTO node_types (graph_id, name, color)
SELECT DISTINCT graph_id, 'success', '#38a169'
FROM nodes
WHERE NOT EXISTS (
  SELECT 1 FROM node_types WHERE node_types.graph_id = nodes.graph_id AND node_types.name = 'success'
);

INSERT INTO node_types (graph_id, name, color)
SELECT DISTINCT graph_id, 'warning', '#d69e2e'
FROM nodes
WHERE NOT EXISTS (
  SELECT 1 FROM node_types WHERE node_types.graph_id = nodes.graph_id AND node_types.name = 'warning'
);

INSERT INTO node_types (graph_id, name, color)
SELECT DISTINCT graph_id, 'info', '#3182ce'
FROM nodes
WHERE NOT EXISTS (
  SELECT 1 FROM node_types WHERE node_types.graph_id = nodes.graph_id AND node_types.name = 'info'
);

-- Enable realtime for node_types
ALTER PUBLICATION supabase_realtime ADD TABLE node_types;

-- Comments
COMMENT ON COLUMN nodes.parent_id IS 'Parent node for hierarchical relationships';
COMMENT ON COLUMN nodes.node_type IS 'Type of node, references node_types.name';
COMMENT ON COLUMN nodes.is_collapsed IS 'Whether child nodes are collapsed/hidden';
COMMENT ON TABLE node_types IS 'Custom node types with colors per graph';
