# Sugr Setup Guide

## Step 1: Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign in
2. Click "New Project"
3. Enter a project name (e.g., "sugr")
4. Set a secure database password
5. Choose a region close to you
6. Click "Create new project" and wait for it to be ready

## Step 2: Run Database Schema

1. In your Supabase dashboard, go to **SQL Editor** (left sidebar)
2. Click "New query"
3. Copy the entire contents of `supabase/schema.sql` from this project
4. Paste it into the SQL editor
5. Click **Run** (or press Cmd/Ctrl + Enter)

You should see "Success. No rows returned" message.

## Step 3: Run RLS Policies Fix

1. In Supabase SQL Editor, create a new query
2. Copy the entire contents of `supabase/fix-rls.sql` from this project
3. Paste it into the SQL editor
4. Click **Run**

This sets up simplified Row Level Security policies.

## Step 4: Enable Realtime

1. In Supabase SQL Editor, create a new query
2. Copy the entire contents of `supabase/enable-realtime.sql` from this project
3. Paste it into the SQL editor
4. Click **Run**

You should see `nodes` and `edges` in the results, confirming realtime is enabled.

## Step 5: Add Node Labels (Migration)

If you set up the database before the node labels feature was added:

1. In Supabase SQL Editor, create a new query
2. Copy the entire contents of `supabase/add-node-labels.sql` from this project
3. Paste it into the SQL editor
4. Click **Run**

This adds the `label` column to the `nodes` table.

## Step 6: Get API Credentials

1. Go to **Project Settings** (gear icon in left sidebar)
2. Click **API** in the settings menu
3. Copy these values:
   - **Project URL** → This is your `VITE_SUPABASE_URL`
   - **anon public** key → This is your `VITE_SUPABASE_ANON_KEY`

## Step 7: Configure Environment

Create a `.env` file in the `sugr` directory:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

Replace the values with what you copied from Supabase.

## Step 8: Configure Authentication

1. Go to **Authentication** → **Providers**
2. Make sure **Email** is enabled
3. (Optional) Disable email confirmation for testing:
   - Go to **Authentication** → **Settings**
   - Scroll to "Email" section
   - Turn OFF "Enable email confirmations"

## Step 9: Run the App

```bash
cd sugr
npm run dev
```

Open http://localhost:5173 in your browser.

## Troubleshooting

### 404 Errors on API Calls
- Make sure you ran the SQL schema in Step 2
- Verify your `VITE_SUPABASE_URL` is correct (no trailing slash)

### 406 Errors on Profiles
- The profiles table might not exist
- Re-run the schema SQL
- Check that the `profiles` table appears in Table Editor

### 500 Errors on Graphs
- Run the `fix-rls.sql` script in Supabase SQL Editor
- This simplifies RLS policies to avoid complex policy evaluation errors

### Authentication Issues
- If email confirmation is enabled, check your email for the confirmation link
- Check the Supabase logs: **Logs** → **Auth Logs**

### Real-time Not Working
- Make sure you ran `enable-realtime.sql` in Supabase SQL Editor
- Check browser console for WebSocket connection errors
- Look for "Realtime subscription status: SUBSCRIBED" in console logs
- If you see "CHANNEL_ERROR", the tables may not be in the realtime publication

### Member List Failing to Load
- This should be fixed with the updated `fix-rls.sql` policies
- The profiles table now allows public read access
- Check browser console for specific error messages

## Deployment to Netlify

1. Push your code to GitHub
2. Connect your repo to Netlify
3. Set build command: `npm run build`
4. Set publish directory: `dist`
5. Add environment variables in Netlify:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
