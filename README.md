# Sugr - Collaborative Node-Edge Graph Editor

A real-time collaborative web application for creating and editing node-edge graphs. Users can create public or private graphs and collaborate with others based on role-based permissions.

## Features

- **Real-time Collaboration**: Multiple users can edit graphs simultaneously
- **Public/Private Graphs**: Share graphs publicly or keep them private with invite-only access
- **Role-based Permissions**: Owner, Editor, and Viewer roles
- **Interactive Graph Editor**: Powered by Cytoscape.js
- **Email/Password Authentication**: Secure authentication via Supabase

## Tech Stack

- **Frontend**: React + TypeScript + Vite
- **Graph Visualization**: Cytoscape.js
- **Backend**: Supabase (PostgreSQL + Realtime + Auth)
- **Deployment**: Netlify

## Getting Started

### Prerequisites

- Node.js 18+
- A Supabase account (free tier works)
- A Netlify account (for deployment)

### 1. Clone and Install

```bash
cd sugr
npm install
```

### 2. Set Up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to the SQL Editor in your Supabase dashboard
3. Copy and paste the contents of `supabase/schema.sql` and run it
4. Go to Project Settings > API and copy:
   - Project URL
   - anon/public key

### 3. Configure Environment

Create a `.env` file in the `sugr` directory:

```env
VITE_SUPABASE_URL=your-supabase-project-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 4. Run Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

### 5. Deploy to Netlify

1. Push your code to a Git repository
2. Connect the repository to Netlify
3. Set the build command: `npm run build`
4. Set the publish directory: `dist`
5. Add environment variables in Netlify dashboard:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`

## Project Structure

```
sugr/
├── src/
│   ├── components/
│   │   ├── auth/          # Authentication components
│   │   ├── common/        # Shared UI components
│   │   ├── dashboard/     # Dashboard components
│   │   ├── graph/         # Graph editor components
│   │   └── members/       # Member management components
│   ├── hooks/             # Custom React hooks
│   ├── lib/               # Utilities and configurations
│   ├── pages/             # Page components
│   ├── types/             # TypeScript type definitions
│   ├── App.tsx            # Main app component
│   └── index.css          # Global styles
├── supabase/
│   └── schema.sql         # Database schema and RLS policies
├── netlify.toml           # Netlify configuration
└── package.json
```

## Usage

### Creating Graphs

1. Sign up or log in
2. Click "New Graph" on the dashboard
3. Enter a title and choose visibility (public/private)
4. Start adding nodes and edges!

### Graph Editor Controls

- **Add Node**: Click "Add Node" button or double-click on canvas
- **Move Node**: Drag nodes to reposition
- **Connect Nodes**: Shift+click two nodes to create an edge
- **Delete Node**: Right-click on a node
- **Delete Edge**: Right-click on an edge
- **Zoom**: Use zoom buttons or scroll wheel
- **Fit to View**: Click the expand button

### Managing Members (Private Graphs)

1. Open a private graph
2. Use the sidebar to view members
3. Click "Invite" to add new members by email
4. Change roles or remove members as needed

## Role Permissions

| Action | Owner | Editor | Viewer |
|--------|-------|--------|--------|
| View graph | ✅ | ✅ | ✅ |
| Add/edit/delete nodes | ✅ | ✅ | ❌ |
| Add/delete edges | ✅ | ✅ | ❌ |
| Manage members | ✅ | ❌ | ❌ |
| Change visibility | ✅ | ❌ | ❌ |
| Delete graph | ✅ | ❌ | ❌ |

## License

MIT
