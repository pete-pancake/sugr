-- Simplified RLS Policies (Idempotent version)
-- Run this in Supabase SQL Editor to fix the 500 errors
-- This script can be run multiple times safely

-- Drop all existing policies first (ignore errors if they don't exist)
DROP POLICY IF EXISTS "profiles_select" ON profiles;
DROP POLICY IF EXISTS "profiles_insert" ON profiles;
DROP POLICY IF EXISTS "profiles_update" ON profiles;
DROP POLICY IF EXISTS "Public graphs are readable" ON graphs;
DROP POLICY IF EXISTS "graphs_select" ON graphs;
DROP POLICY IF EXISTS "graphs_insert" ON graphs;
DROP POLICY IF EXISTS "graphs_update" ON graphs;
DROP POLICY IF EXISTS "graphs_delete" ON graphs;
DROP POLICY IF EXISTS "Members can view members" ON graph_members;
DROP POLICY IF EXISTS "graph_members_select" ON graph_members;
DROP POLICY IF EXISTS "graph_members_insert" ON graph_members;
DROP POLICY IF EXISTS "graph_members_update" ON graph_members;
DROP POLICY IF EXISTS "graph_members_delete" ON graph_members;
DROP POLICY IF EXISTS "Read nodes in accessible graphs" ON nodes;
DROP POLICY IF EXISTS "nodes_select" ON nodes;
DROP POLICY IF EXISTS "nodes_insert" ON nodes;
DROP POLICY IF EXISTS "nodes_update" ON nodes;
DROP POLICY IF EXISTS "nodes_delete" ON nodes;
DROP POLICY IF EXISTS "Read edges in accessible graphs" ON edges;
DROP POLICY IF EXISTS "edges_select" ON edges;
DROP POLICY IF EXISTS "edges_insert" ON edges;
DROP POLICY IF EXISTS "edges_delete" ON edges;

-- Simple Profiles policies
CREATE POLICY "profiles_select" ON profiles
  FOR SELECT USING (true);

CREATE POLICY "profiles_insert" ON profiles
  FOR INSERT WITH CHECK (true);

CREATE POLICY "profiles_update" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Simple Graphs policies
CREATE POLICY "graphs_select" ON graphs
  FOR SELECT USING (true);

CREATE POLICY "graphs_insert" ON graphs
  FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "graphs_update" ON graphs
  FOR UPDATE USING (auth.uid() = owner_id);

CREATE POLICY "graphs_delete" ON graphs
  FOR DELETE USING (auth.uid() = owner_id);

-- Simple Graph Members policies
CREATE POLICY "graph_members_select" ON graph_members
  FOR SELECT USING (true);

CREATE POLICY "graph_members_insert" ON graph_members
  FOR INSERT WITH CHECK (true);

CREATE POLICY "graph_members_update" ON graph_members
  FOR UPDATE USING (true);

CREATE POLICY "graph_members_delete" ON graph_members
  FOR DELETE USING (true);

-- Simple Nodes policies
CREATE POLICY "nodes_select" ON nodes
  FOR SELECT USING (true);

CREATE POLICY "nodes_insert" ON nodes
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "nodes_update" ON nodes
  FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "nodes_delete" ON nodes
  FOR DELETE USING (auth.uid() IS NOT NULL);

-- Simple Edges policies
CREATE POLICY "edges_select" ON edges
  FOR SELECT USING (true);

CREATE POLICY "edges_insert" ON edges
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "edges_delete" ON edges
  FOR DELETE USING (auth.uid() IS NOT NULL);

-- Make sure profile exists for current user
INSERT INTO profiles (id, email)
SELECT id, email
FROM auth.users
WHERE id NOT IN (SELECT id FROM profiles)
ON CONFLICT DO NOTHING;
