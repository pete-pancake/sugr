-- Fix missing profiles
-- Run this in Supabase SQL Editor to create profiles for existing auth users

-- Insert profiles for any auth users that don't have one
INSERT INTO profiles (id, email)
SELECT id, email
FROM auth.users
WHERE id NOT IN (SELECT id FROM profiles);

-- Verify the fix
SELECT 
  u.id, 
  u.email as auth_email, 
  p.email as profile_email
FROM auth.users u
LEFT JOIN profiles p ON u.id = p.id;
