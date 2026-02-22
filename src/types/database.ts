// Database types for Supabase

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type MemberRole = 'owner' | 'editor' | 'viewer';

// Profile type
export interface Profile {
  id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

// Graph type
export interface Graph {
  id: string;
  owner_id: string;
  title: string;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

// Graph Member type
export interface GraphMember {
  id: string;
  graph_id: string;
  user_id: string;
  role: MemberRole;
  invited_by: string | null;
  created_at: string;
}

// Node type
export interface Node {
  id: string;
  graph_id: string;
  position_x: number;
  position_y: number;
  label: string;
  parent_id: string | null;
  node_type: string;
  is_collapsed: boolean;
  created_at: string;
  updated_at: string;
}

// Edge type
export interface Edge {
  id: string;
  graph_id: string;
  source_node_id: string;
  target_node_id: string;
  created_at: string;
}

// Node Type (custom types per graph)
export interface NodeType {
  id: string;
  graph_id: string;
  name: string;
  color: string;
  created_at: string;
}

// Cytoscape element types
export interface CytoscapeNode {
  data: {
    id: string;
    label: string;
    truncatedLabel: string;
    nodeType: string;
    parentId: string | null;
    isCollapsed: boolean;
  };
  position: {
    x: number;
    y: number;
  };
}

export interface CytoscapeEdge {
  data: {
    id: string;
    source: string;
    target: string;
  };
}

// Database interface for Supabase client
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Partial<Profile> & { id: string; email: string };
        Update: Partial<Profile>;
      };
      graphs: {
        Row: Graph;
        Insert: Partial<Graph> & { owner_id: string };
        Update: Partial<Graph>;
      };
      graph_members: {
        Row: GraphMember;
        Insert: Partial<GraphMember> & { graph_id: string; user_id: string };
        Update: Partial<GraphMember>;
      };
      nodes: {
        Row: Node;
        Insert: Partial<Node> & { graph_id: string; position_x: number; position_y: number };
        Update: Partial<Node>;
      };
      edges: {
        Row: Edge;
        Insert: Partial<Edge> & { graph_id: string; source_node_id: string; target_node_id: string };
        Update: Partial<Edge>;
      };
      node_types: {
        Row: NodeType;
        Insert: Partial<NodeType> & { graph_id: string; name: string };
        Update: Partial<NodeType>;
      };
    };
    Enums: {
      member_role: MemberRole;
    };
  };
}
