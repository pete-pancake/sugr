# Sugr Features Documentation

This document provides a comprehensive overview of all features in the Sugr collaborative graph editor.

## Features Table

| Feature | Description | Implementation Location | Key Code | Dependencies |
|---------|-------------|------------------------|----------|--------------|
| **User Registration** | Users can create an account with email and password. Supabase Auth handles the registration flow. If email confirmation is disabled, users are auto-confirmed and can immediately sign in. | [`sugr/src/pages/SignupPage.tsx`](sugr/src/pages/SignupPage.tsx:1), [`sugr/src/components/auth/SignupForm.tsx`](sugr/src/components/auth/SignupForm.tsx:1) | `signUp(email, password)` in [`supabase.ts:17`](sugr/src/lib/supabase.ts:17) calls `supabase.auth.signUp()` | [`AuthProvider.tsx`](sugr/src/components/auth/AuthProvider.tsx:1) for state management, [`supabase.ts`](sugr/src/lib/supabase.ts:1) for API calls |
| **User Login** | Users sign in with email/password. Session is persisted in localStorage and restored on page reload. | [`sugr/src/pages/LoginPage.tsx`](sugr/src/pages/LoginPage.tsx:1), [`sugr/src/components/auth/LoginForm.tsx`](sugr/src/components/auth/LoginForm.tsx:1) | `signIn(email, password)` in [`supabase.ts:26`](sugr/src/lib/supabase.ts:26) calls `supabase.auth.signInWithPassword()` | [`AuthProvider.tsx`](sugr/src/components/auth/AuthProvider.tsx:1) manages session state |
| **User Logout** | Clears the session and redirects to login page. | [`sugr/src/components/common/Layout.tsx`](sugr/src/components/common/Layout.tsx:1) | `signOut()` in [`supabase.ts:35`](sugr/src/lib/supabase.ts:35) calls `supabase.auth.signOut()` | [`AuthProvider.tsx`](sugr/src/components/auth/AuthProvider.tsx:1) clears user state |
| **Session Persistence** | Session is stored in browser localStorage and automatically restored when the user returns to the app. | [`sugr/src/components/auth/AuthProvider.tsx:65`](sugr/src/components/auth/AuthProvider.tsx:65) | `supabase.auth.getSession()` retrieves stored session, `onAuthStateChange` listens for auth events | [`supabase.ts`](sugr/src/lib/supabase.ts:1) client configuration |
| **Profile Management** | User profiles are automatically created on signup with email and user ID. Profiles store display name and avatar URL. | [`sugr/src/lib/supabase.ts:57`](sugr/src/lib/supabase.ts:57) | `createProfile(userId, email)` inserts into `profiles` table | [`AuthProvider.tsx:44`](sugr/src/components/auth/AuthProvider.tsx:44) calls `fetchOrCreateProfile()` |
| **Protected Routes** | Routes that require authentication redirect to login if user is not authenticated. | [`sugr/src/App.tsx:15`](sugr/src/App.tsx:15) | `ProtectedRoute` component checks `user` from `useAuth()` | [`AuthProvider.tsx`](sugr/src/components/auth/AuthProvider.tsx:1) provides auth state |
| **Create Graph** | Users can create new graphs with a title and public/private visibility setting. The creator becomes the owner. | [`sugr/src/components/dashboard/CreateGraphModal.tsx`](sugr/src/components/dashboard/CreateGraphModal.tsx:1) | `createGraph(title, isPublic)` in [`supabase.ts:72`](sugr/src/lib/supabase.ts:72) | [`DashboardPage.tsx`](sugr/src/pages/DashboardPage.tsx:1) handles modal state |
| **Graph List** | Dashboard displays all graphs the user has access to (owned or shared). Shows title, visibility, and role. | [`sugr/src/components/dashboard/GraphList.tsx`](sugr/src/components/dashboard/GraphList.tsx:1), [`sugr/src/components/dashboard/GraphCard.tsx`](sugr/src/components/dashboard/GraphCard.tsx:1) | `getGraphs()` in [`supabase.ts:85`](sugr/src/lib/supabase.ts:85) fetches with `graph_members` join | [`DashboardPage.tsx`](sugr/src/pages/DashboardPage.tsx:1) manages graph list state |
| **Delete Graph** | Graph owners can delete their graphs. This cascades to delete all nodes, edges, and member records. | [`sugr/src/components/dashboard/GraphCard.tsx`](sugr/src/components/dashboard/GraphCard.tsx:1) | `deleteGraph(graphId)` in [`supabase.ts:110`](sugr/src/lib/supabase.ts:110) | Database cascade deletes configured in [`schema.sql`](sugr/supabase/schema.sql:1) |
| **Graph Canvas** | Interactive canvas using Cytoscape.js for visualizing and editing node-edge graphs. Supports pan, zoom, and selection. | [`sugr/src/components/graph/GraphCanvas.tsx`](sugr/src/components/graph/GraphCanvas.tsx:1) | Cytoscape instance created in `useEffect` at line 33 | [`ctoscape-config.ts`](sugr/src/lib/ctoscape-config.ts:1) for styling and helpers |
| **Add Node** | Double-click on canvas or click "Add Node" button to create a new node at that position. | [`sugr/src/components/graph/GraphCanvas.tsx:106`](sugr/src/components/graph/GraphCanvas.tsx:106) | `createNode(graphId, x, y)` in [`supabase.ts:142`](sugr/src/lib/supabase.ts:142) | [`GraphPage.tsx:119`](sugr/src/pages/GraphPage.tsx:119) passes handler to canvas |
| **Move Node** | Drag nodes to reposition them. Position is saved to database on drag end. | [`sugr/src/components/graph/GraphCanvas.tsx:116`](sugr/src/components/graph/GraphCanvas.tsx:116) | `updateNode(nodeId, x, y)` in [`supabase.ts:152`](sugr/src/lib/supabase.ts:152) | [`GraphPage.tsx:128`](sugr/src/pages/GraphPage.tsx:128) passes handler |
| **Delete Node** | Right-click on a node to delete it. Also deletes connected edges via database cascade. | [`sugr/src/components/graph/GraphCanvas.tsx:131`](sugr/src/components/graph/GraphCanvas.tsx:131) | `deleteNode(nodeId)` in [`supabase.ts:164`](sugr/src/lib/supabase.ts:164) | Database cascade in [`schema.sql`](sugr/supabase/schema.sql:1) |
| **Create Edge** | Enable "Edge Mode" and click two nodes to connect them, or Shift+click two nodes. Edges are directed (source → target). | [`sugr/src/components/graph/GraphCanvas.tsx:143`](sugr/src/components/graph/GraphCanvas.tsx:143) | `createEdge(graphId, sourceId, targetId)` in [`supabase.ts:174`](sugr/src/lib/supabase.ts:174) | [`GraphPage.tsx:145`](sugr/src/pages/GraphPage.tsx:145) passes handler |
| **Delete Edge** | Right-click on an edge to delete it. | [`sugr/src/components/graph/GraphCanvas.tsx:163`](sugr/src/components/graph/GraphCanvas.tsx:163) | `deleteEdge(edgeId)` in [`supabase.ts:184`](sugr/src/lib/supabase.ts:184) | [`GraphPage.tsx:154`](sugr/src/pages/GraphPage.tsx:154) passes handler |
| **Edge Mode Toggle** | Button to toggle edge creation mode. When active, clicking two nodes creates an edge between them. | [`sugr/src/components/graph/GraphCanvas.tsx:236`](sugr/src/components/graph/GraphCanvas.tsx:236) | `edgeMode` state and `toggleEdgeMode()` callback | Visual indicator in [`index.css:819`](sugr/src/index.css:819) |
| **Real-time Node Updates** | When any user creates, moves, or deletes a node, all connected clients see the change instantly via Supabase Realtime. | [`sugr/src/hooks/useRealtime.ts:57`](sugr/src/hooks/useRealtime.ts:57) | `channel.on('postgres_changes', {table: 'nodes'})` subscribes to node events | [`GraphPage.tsx:68`](sugr/src/pages/GraphPage.tsx:68) handles incoming events |
| **Real-time Edge Updates** | When any user creates or deletes an edge, all connected clients see the change instantly. | [`sugr/src/hooks/useRealtime.ts:87`](sugr/src/hooks/useRealtime.ts:87) | `channel.on('postgres_changes', {table: 'edges'})` subscribes to edge events | [`GraphPage.tsx:87`](sugr/src/pages/GraphPage.tsx:87) handles incoming events |
| **Real-time Connection Status** | Visual indicator showing if real-time connection is established. | [`sugr/src/hooks/useRealtime.ts:117`](sugr/src/hooks/useRealtime.ts:117) | `channel.subscribe((status) => setConnected(status === 'SUBSCRIBED'))` | [`GraphPage.tsx:103`](sugr/src/pages/GraphPage.tsx:103) receives `connected` state |
| **Public/Private Graphs** | Graphs can be public (accessible by anyone) or private (accessible only to members). | [`sugr/src/components/graph/GraphToolbar.tsx`](sugr/src/components/graph/GraphToolbar.tsx:1) | `updateGraph(graphId, {is_public: !graph.is_public})` | [`GraphPage.tsx:163`](sugr/src/pages/GraphPage.tsx:163) handles toggle |
| **Member Management** | Graph owners can view all members, invite new members, change roles, and remove members. | [`sugr/src/components/members/MemberList.tsx`](sugr/src/components/members/MemberList.tsx:1) | Fetches from `graph_members` and `profiles` tables | [`GraphPage.tsx`](sugr/src/pages/GraphPage.tsx:1) provides graph context |
| **Invite Members** | Owners can invite users by email. The user must already have an account. | [`sugr/src/components/members/InviteMemberModal.tsx`](sugr/src/components/members/InviteMemberModal.tsx:1) | `handleInvite()` in [`MemberList.tsx:77`](sugr/src/components/members/MemberList.tsx:77) finds user and adds to `graph_members` | [`MemberList.tsx`](sugr/src/components/members/MemberList.tsx:1) manages modal |
| **Role-based Permissions** | Three roles: Owner (full access), Editor (can modify graph), Viewer (read-only). | [`sugr/src/types/database.ts:21`](sugr/src/types/database.ts:21) | `MemberRole` type, checked in [`GraphCanvas.tsx:30`](sugr/src/components/graph/GraphCanvas.tsx:30) | [`GraphPage.tsx:49`](sugr/src/pages/GraphPage.tsx:49) fetches user role |
| **Role Badges** | Visual display of member roles with color coding. | [`sugr/src/components/members/RoleBadge.tsx`](sugr/src/components/members/RoleBadge.tsx:1) | Renders colored badge based on `role` prop | [`MemberList.tsx:196`](sugr/src/components/members/MemberList.tsx:196) uses badges |
| **Change Member Role** | Owners can change a member's role between viewer, editor, and owner. | [`sugr/src/components/members/MemberList.tsx:99`](sugr/src/components/members/MemberList.tsx:99) | `update({role: newRole})` on `graph_members` table | [`MemberList.tsx`](sugr/src/components/members/MemberList.tsx:1) handles UI |
| **Remove Member** | Owners can remove members from a graph. | [`sugr/src/components/members/MemberList.tsx:114`](sugr/src/components/members/MemberList.tsx:114) | `delete()` on `graph_members` table | Confirmation dialog before removal |
| **View-only Mode** | Viewers see a notice that they cannot edit the graph. Editing controls are hidden. | [`sugr/src/components/graph/GraphCanvas.tsx:252`](sugr/src/components/graph/GraphCanvas.tsx:252) | `!isEditing && <div>View only...</div>` | [`GraphCanvas.tsx:30`](sugr/src/components/graph/GraphCanvas.tsx:30) checks `userRole` |
| **Zoom Controls** | Zoom in, zoom out, and fit-to-view buttons for navigating large graphs. | [`sugr/src/components/graph/GraphCanvas.tsx:199`](sugr/src/components/graph/GraphCanvas.tsx:199) | `cy.zoom()`, `cy.fit()` Cytoscape methods | Cytoscape instance from `cyRef` |
| **Sidebar Toggle** | Toggle the members sidebar visibility. | [`sugr/src/pages/GraphPage.tsx:227`](sugr/src/pages/GraphPage.tsx:227) | `showSidebar` state, toggle button | [`GraphPage.tsx`](sugr/src/pages/GraphPage.tsx:1) manages state |
| **Error Handling** | User-friendly error messages for failed operations. | Throughout codebase | `setError()` state, error display components | [`AuthProvider.tsx`](sugr/src/components/auth/AuthProvider.tsx:1), [`GraphPage.tsx`](sugr/src/pages/GraphPage.tsx:1) |
| **Loading States** | Spinner indicators during async operations. | Throughout codebase | `loading` state, `<div className="spinner">` | CSS in [`index.css`](sugr/src/index.css:1) |
| **Responsive Layout** | App adapts to different screen sizes with flexible layout. | [`sugr/src/index.css`](sugr/src/index.css:1) | CSS flexbox, grid, and media queries | All components use responsive classes |

## Database Schema

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| `profiles` | User profile data | `id` (FK to auth.users), `email`, `display_name`, `avatar_url` |
| `graphs` | Graph metadata | `id`, `title`, `is_public`, `owner_id` (FK to profiles) |
| `nodes` | Graph nodes | `id`, `graph_id` (FK), `position_x`, `position_y` |
| `edges` | Graph edges | `id`, `graph_id` (FK), `source_node_id` (FK), `target_node_id` (FK) |
| `graph_members` | Graph access control | `graph_id` (FK), `user_id` (FK), `role` |

## Row Level Security Policies

All tables have RLS enabled. Key policies:

- **Profiles**: Public read, users can update own profile
- **Graphs**: Public read, only owner can update/delete
- **Nodes/Edges**: Public read, authenticated users can modify
- **Graph Members**: Public read, no restrictions on modify (simplified for MVP)

See [`sugr/supabase/fix-rls.sql`](sugr/supabase/fix-rls.sql:1) for the complete RLS policy definitions.

## Real-time Configuration

Real-time is enabled for `nodes` and `edges` tables. See [`sugr/supabase/enable-realtime.sql`](sugr/supabase/enable-realtime.sql:1) for setup.

## Deployment

The app is configured for Netlify deployment with:
- Build command: `npm run build`
- Publish directory: `dist`
- SPA redirects configured in [`netlify.toml`](sugr/netlify.toml:1)
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
