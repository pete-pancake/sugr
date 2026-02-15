-- Reset Script: Wipe all data and start fresh
-- Run this in Supabase SQL Editor

-- Delete all data from tables (in correct order due to foreign keys)
DELETE FROM edges;
DELETE FROM nodes;
DELETE FROM graph_members;
DELETE FROM graphs;
DELETE FROM profiles;

-- Note: This does NOT delete auth.users
-- To fully reset, you also need to:
-- 1. Go to Authentication > Users in Supabase dashboard
-- 2. Delete users manually, or they will be auto-deleted when you delete profiles

-- Verify tables are empty
SELECT 'profiles' as table_name, COUNT(*) as count FROM profiles
UNION ALL
SELECT 'graphs', COUNT(*) FROM graphs
UNION ALL
SELECT 'graph_members', COUNT(*) FROM graph_members
UNION ALL
SELECT 'nodes', COUNT(*) FROM nodes
UNION ALL
SELECT 'edges', COUNT(*) FROM edges;
