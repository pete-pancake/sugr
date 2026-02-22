-- Sugr Database Schema
-- Run this SQL in your Supabase SQL Editor
-- This version handles existing tables gracefully

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create member_role enum (drop if exists to avoid conflicts)
DROP TYPE IF EXISTS member_role CASCADE;
CREATE TYPE member_role AS ENUM ('owner', 'editor', 'viewer');

-- Drop existing tables (in correct order due to foreign keys)
DROP TABLE IF EXISTS edges CASCADE;
DROP TABLE IF EXISTS nodes CASCADE;
DROP TABLE IF EXISTS graph_members CASCADE;
DROP TABLE IF EXISTS graphs CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

-- Profiles table (extends auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Graphs table
CREATE TABLE graphs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Untitled Graph',
  is_public BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Graph members table (for private graphs)
CREATE TABLE graph_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  graph_id UUID NOT NULL REFERENCES graphs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role member_role NOT NULL DEFAULT 'viewer',
  invited_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(graph_id, user_id)
);

-- Nodes table
CREATE TABLE nodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  graph_id UUID NOT NULL REFERENCES graphs(id) ON DELETE CASCADE,
  position_x FLOAT NOT NULL,
  position_y FLOAT NOT NULL,
  label TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Edges table
CREATE TABLE edges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  graph_id UUID NOT NULL REFERENCES graphs(id) ON DELETE CASCADE,
  source_node_id UUID NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
  target_node_id UUID NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(source_node_id, target_node_id)
);

-- Create indexes for better query performance
CREATE INDEX idx_graphs_owner ON graphs(owner_id);
CREATE INDEX idx_graphs_public ON graphs(is_public);
CREATE INDEX idx_graph_members_graph ON graph_members(graph_id);
CREATE INDEX idx_graph_members_user ON graph_members(user_id);
CREATE INDEX idx_nodes_graph ON nodes(graph_id);
CREATE INDEX idx_edges_graph ON edges(graph_id);
CREATE INDEX idx_edges_source ON edges(source_node_id);
CREATE INDEX idx_edges_target ON edges(target_node_id);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE graphs ENABLE ROW LEVEL SECURITY;
ALTER TABLE graph_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE nodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE edges ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Users can read own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Public graphs are readable" ON graphs;
DROP POLICY IF EXISTS "Members can read private graphs" ON graphs;
DROP POLICY IF EXISTS "Owners can update graphs" ON graphs;
DROP POLICY IF EXISTS "Owners can delete graphs" ON graphs;
DROP POLICY IF EXISTS "Authenticated users can create graphs" ON graphs;
DROP POLICY IF EXISTS "Members can view members" ON graph_members;
DROP POLICY IF EXISTS "Owners can invite members" ON graph_members;
DROP POLICY IF EXISTS "Owners can update member roles" ON graph_members;
DROP POLICY IF EXISTS "Owners can remove members" ON graph_members;
DROP POLICY IF EXISTS "Read nodes in accessible graphs" ON nodes;
DROP POLICY IF EXISTS "Editors can create nodes" ON nodes;
DROP POLICY IF EXISTS "Editors can update nodes" ON nodes;
DROP POLICY IF EXISTS "Editors can delete nodes" ON nodes;
DROP POLICY IF EXISTS "Read edges in accessible graphs" ON edges;
DROP POLICY IF EXISTS "Editors can create edges" ON edges;
DROP POLICY IF EXISTS "Editors can delete edges" ON edges;

-- Profiles RLS Policies
CREATE POLICY "Users can read own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Graphs RLS Policies
CREATE POLICY "Public graphs are readable" ON graphs
  FOR SELECT USING (is_public = true);

CREATE POLICY "Members can read private graphs" ON graphs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM graph_members 
      WHERE graph_id = graphs.id AND user_id = auth.uid()
    )
  );

CREATE POLICY "Owners can update graphs" ON graphs
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM graph_members 
      WHERE graph_id = graphs.id AND user_id = auth.uid() AND role = 'owner'
    )
  );

CREATE POLICY "Owners can delete graphs" ON graphs
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM graph_members 
      WHERE graph_id = graphs.id AND user_id = auth.uid() AND role = 'owner'
    )
  );

CREATE POLICY "Authenticated users can create graphs" ON graphs
  FOR INSERT WITH CHECK (auth.uid() = owner_id);

-- Graph Members RLS Policies
CREATE POLICY "Members can view members" ON graph_members
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM graph_members gm
      WHERE gm.graph_id = graph_members.graph_id AND gm.user_id = auth.uid()
    )
  );

CREATE POLICY "Owners can invite members" ON graph_members
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM graphs g
      JOIN graph_members gm ON gm.graph_id = g.id
      WHERE g.id = graph_members.graph_id AND gm.user_id = auth.uid() AND gm.role = 'owner'
    )
  );

CREATE POLICY "Owners can update member roles" ON graph_members
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM graphs g
      JOIN graph_members gm ON gm.graph_id = g.id
      WHERE g.id = graph_members.graph_id AND gm.user_id = auth.uid() AND gm.role = 'owner'
    )
  );

CREATE POLICY "Owners can remove members" ON graph_members
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM graphs g
      JOIN graph_members gm ON gm.graph_id = g.id
      WHERE g.id = graph_members.graph_id AND gm.user_id = auth.uid() AND gm.role = 'owner'
    )
  );

-- Nodes RLS Policies
CREATE POLICY "Read nodes in accessible graphs" ON nodes
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM graphs 
      WHERE graphs.id = nodes.graph_id 
      AND (is_public = true OR EXISTS (
        SELECT 1 FROM graph_members 
        WHERE graph_id = graphs.id AND user_id = auth.uid()
      ))
    )
  );

CREATE POLICY "Editors can create nodes" ON nodes
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM graph_members 
      WHERE graph_id = nodes.graph_id 
      AND user_id = auth.uid() 
      AND role IN ('owner', 'editor')
    )
  );

CREATE POLICY "Editors can update nodes" ON nodes
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM graph_members 
      WHERE graph_id = nodes.graph_id 
      AND user_id = auth.uid() 
      AND role IN ('owner', 'editor')
    )
  );

CREATE POLICY "Editors can delete nodes" ON nodes
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM graph_members 
      WHERE graph_id = nodes.graph_id 
      AND user_id = auth.uid() 
      AND role IN ('owner', 'editor')
    )
  );

-- Edges RLS Policies
CREATE POLICY "Read edges in accessible graphs" ON edges
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM graphs 
      WHERE graphs.id = edges.graph_id 
      AND (is_public = true OR EXISTS (
        SELECT 1 FROM graph_members 
        WHERE graph_id = graphs.id AND user_id = auth.uid()
      ))
    )
  );

CREATE POLICY "Editors can create edges" ON edges
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM graph_members 
      WHERE graph_id = edges.graph_id 
      AND user_id = auth.uid() 
      AND role IN ('owner', 'editor')
    )
  );

CREATE POLICY "Editors can delete edges" ON edges
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM graph_members 
      WHERE graph_id = edges.graph_id 
      AND user_id = auth.uid() 
      AND role IN ('owner', 'editor')
    )
  );

-- Drop existing triggers
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_graph_created ON graphs;
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
DROP TRIGGER IF EXISTS update_graphs_updated_at ON graphs;
DROP TRIGGER IF EXISTS update_nodes_updated_at ON nodes;

-- Drop existing functions
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP FUNCTION IF EXISTS public.handle_new_graph();
DROP FUNCTION IF EXISTS public.update_updated_at();

-- Function to automatically create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to call the function on user creation
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to automatically add graph owner as member
CREATE OR REPLACE FUNCTION public.handle_new_graph()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.graph_members (graph_id, user_id, role)
  VALUES (NEW.id, NEW.owner_id, 'owner');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to add graph owner as member
CREATE OR REPLACE TRIGGER on_graph_created
  AFTER INSERT ON graphs
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_graph();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_graphs_updated_at
  BEFORE UPDATE ON graphs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_nodes_updated_at
  BEFORE UPDATE ON nodes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Enable Realtime for nodes and edges tables
-- Note: You may need to do this manually in the Supabase dashboard:
-- Go to Database -> Replication and enable replication for nodes and edges
ALTER PUBLICATION supabase_realtime ADD TABLE nodes;
ALTER PUBLICATION supabase_realtime ADD TABLE edges;
