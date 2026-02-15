-- Enable Realtime for nodes and edges tables
-- Run this in Supabase SQL Editor

-- First, try to remove tables from publication if they exist (to avoid errors)
-- This uses a DO block to handle errors gracefully
DO $$
BEGIN
  -- Try to remove tables from publication (ignore errors if not present)
  BEGIN
    ALTER PUBLICATION supabase_realtime DROP TABLE nodes;
  EXCEPTION WHEN OTHERS THEN
    -- Table not in publication, that's fine
    NULL;
  END;
  
  BEGIN
    ALTER PUBLICATION supabase_realtime DROP TABLE edges;
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;
END $$;

-- Add tables to the realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE nodes;
ALTER PUBLICATION supabase_realtime ADD TABLE edges;

-- Make sure the tables have proper replica identity for UPDATE/DELETE events
ALTER TABLE nodes REPLICA IDENTITY FULL;
ALTER TABLE edges REPLICA IDENTITY FULL;

-- Verify by checking the publication tables
SELECT schemaname, tablename FROM pg_publication_tables WHERE pubname = 'supabase_realtime';

-- You should see 'nodes' and 'edges' in the results
