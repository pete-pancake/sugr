-- Diagnostic script to check realtime configuration
-- Run this in Supabase SQL Editor

-- 1. Check if tables are in the realtime publication
SELECT schemaname, tablename 
FROM pg_publication_tables 
WHERE pubname = 'supabase_realtime';

-- 2. Check replica identity for nodes and edges
SELECT relname, relreplident 
FROM pg_class 
WHERE relname IN ('nodes', 'edges');

-- 3. Check if realtime extension is installed
SELECT * FROM pg_extension WHERE extname = 'pgsodium';

-- 4. Check publication exists
SELECT * FROM pg_publication WHERE pubname = 'supabase_realtime';

-- 5. Check if the supabase_realtime publication exists and its settings
SELECT pubname, pubinsert, pubupdate, pubdelete 
FROM pg_publication 
WHERE pubname = 'supabase_realtime';
