import { createClient } from '@supabase/supabase-js';
import type { Profile, Graph, Node, Edge, GraphMember, MemberRole, NodeType } from '../types/database';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.');
}

// Create client with realtime enabled
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

// Helper functions for common operations

// Auth helpers
export const signUp = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });
  if (error) throw error;
  return data;
};

export const signIn = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  return data;
};

export const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
};

export const getCurrentUser = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
};

export const getSession = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  return session;
};

// Profile helpers
export const createProfile = async (userId: string, email: string): Promise<Profile> => {
  const { data, error } = await supabase
    .from('profiles')
    .insert({ id: userId, email })
    .select()
    .single();
  if (error) throw error;
  return data as Profile;
};

export const getProfile = async (userId: string): Promise<Profile> => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  if (error) throw error;
  return data as Profile;
};

// Graph helpers
export const createGraph = async (title: string, isPublic: boolean = false): Promise<Graph> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('graphs')
    .insert({ title, is_public: isPublic, owner_id: user.id })
    .select()
    .single();
  if (error) throw error;
  return data as Graph;
};

export const getGraphs = async (): Promise<(Graph & { graph_members: { role: MemberRole }[] })[]> => {
  const { data, error } = await supabase
    .from('graphs')
    .select(`
      *,
      graph_members(role)
    `)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return data as (Graph & { graph_members: { role: MemberRole }[] })[];
};

export const getGraph = async (graphId: string): Promise<Graph> => {
  const { data, error } = await supabase
    .from('graphs')
    .select('*')
    .eq('id', graphId)
    .single();
  if (error) throw error;
  return data as Graph;
};

export const updateGraph = async (graphId: string, updates: { title?: string; is_public?: boolean }): Promise<Graph> => {
  const { data, error } = await supabase
    .from('graphs')
    .update(updates)
    .eq('id', graphId)
    .select()
    .single();
  if (error) throw error;
  return data as Graph;
};

export const deleteGraph = async (graphId: string): Promise<void> => {
  const { error } = await supabase
    .from('graphs')
    .delete()
    .eq('id', graphId);
  if (error) throw error;
};

// Node helpers
export const getNodes = async (graphId: string): Promise<Node[]> => {
  const { data, error } = await supabase
    .from('nodes')
    .select('*')
    .eq('graph_id', graphId);
  if (error) throw error;
  return data as Node[];
};

export const createNode = async (
  graphId: string, 
  positionX: number, 
  positionY: number, 
  label: string = '',
  parentId: string | null = null,
  nodeType: string = 'default'
): Promise<Node> => {
  const { data, error } = await supabase
    .from('nodes')
    .insert({ 
      graph_id: graphId, 
      position_x: positionX, 
      position_y: positionY, 
      label,
      parent_id: parentId,
      node_type: nodeType
    })
    .select()
    .single();
  if (error) throw error;
  return data as Node;
};

export const updateNode = async (nodeId: string, positionX: number, positionY: number, label?: string): Promise<Node> => {
  const updates: { position_x: number; position_y: number; label?: string } = { 
    position_x: positionX, 
    position_y: positionY 
  };
  if (label !== undefined) {
    updates.label = label;
  }
  
  const { data, error } = await supabase
    .from('nodes')
    .update(updates)
    .eq('id', nodeId)
    .select()
    .single();
  if (error) throw error;
  return data as Node;
};

export const updateNodeLabel = async (nodeId: string, label: string): Promise<Node> => {
  const { data, error } = await supabase
    .from('nodes')
    .update({ label })
    .eq('id', nodeId)
    .select()
    .single();
  if (error) throw error;
  return data as Node;
};

export const updateNodeType = async (nodeId: string, nodeType: string): Promise<Node> => {
  const { data, error } = await supabase
    .from('nodes')
    .update({ node_type: nodeType })
    .eq('id', nodeId)
    .select()
    .single();
  if (error) throw error;
  return data as Node;
};

export const updateNodeCollapsed = async (nodeId: string, isCollapsed: boolean): Promise<Node> => {
  const { data, error } = await supabase
    .from('nodes')
    .update({ is_collapsed: isCollapsed })
    .eq('id', nodeId)
    .select()
    .single();
  if (error) throw error;
  return data as Node;
};

export const deleteNode = async (nodeId: string): Promise<void> => {
  const { error } = await supabase
    .from('nodes')
    .delete()
    .eq('id', nodeId);
  if (error) throw error;
};

// Edge helpers
export const getEdges = async (graphId: string): Promise<Edge[]> => {
  const { data, error } = await supabase
    .from('edges')
    .select('*')
    .eq('graph_id', graphId);
  if (error) throw error;
  return data as Edge[];
};

export const createEdge = async (graphId: string, sourceNodeId: string, targetNodeId: string): Promise<Edge> => {
  const { data, error } = await supabase
    .from('edges')
    .insert({ graph_id: graphId, source_node_id: sourceNodeId, target_node_id: targetNodeId })
    .select()
    .single();
  if (error) throw error;
  return data as Edge;
};

export const deleteEdge = async (edgeId: string): Promise<void> => {
  const { error } = await supabase
    .from('edges')
    .delete()
    .eq('id', edgeId);
  if (error) throw error;
};

// Member helpers
export const getMembers = async (graphId: string): Promise<(GraphMember & { profiles: Profile })[]> => {
  const { data, error } = await supabase
    .from('graph_members')
    .select(`
      *,
      profiles(*)
    `)
    .eq('graph_id', graphId);
  if (error) throw error;
  return data as (GraphMember & { profiles: Profile })[];
};

export const addMember = async (graphId: string, userId: string, role: MemberRole = 'viewer'): Promise<GraphMember> => {
  const { data: { user } } = await supabase.auth.getUser();
  
  const { data, error } = await supabase
    .from('graph_members')
    .insert({ graph_id: graphId, user_id: userId, role, invited_by: user?.id })
    .select()
    .single();
  if (error) throw error;
  return data as GraphMember;
};

export const updateMemberRole = async (graphId: string, userId: string, role: MemberRole): Promise<GraphMember> => {
  const { data, error } = await supabase
    .from('graph_members')
    .update({ role })
    .eq('graph_id', graphId)
    .eq('user_id', userId)
    .select()
    .single();
  if (error) throw error;
  return data as GraphMember;
};

export const removeMember = async (graphId: string, userId: string): Promise<void> => {
  const { error } = await supabase
    .from('graph_members')
    .delete()
    .eq('graph_id', graphId)
    .eq('user_id', userId);
  if (error) throw error;
};

// Get user's role in a graph
export const getUserRole = async (graphId: string): Promise<MemberRole | null> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('graph_members')
    .select('role')
    .eq('graph_id', graphId)
    .eq('user_id', user.id)
    .single();
  
  if (error) {
    // Check if graph is public
    const { data: graph } = await supabase
      .from('graphs')
      .select('is_public')
      .eq('id', graphId)
      .single();
    
    if (graph?.is_public) return 'viewer' as MemberRole;
    return null;
  }
  
  return (data as { role: MemberRole }).role;
};

// Node Type helpers
export const getNodeTypes = async (graphId: string): Promise<NodeType[]> => {
  const { data, error } = await supabase
    .from('node_types')
    .select('*')
    .eq('graph_id', graphId)
    .order('name');
  if (error) throw error;
  return data as NodeType[];
};

export const createNodeType = async (graphId: string, name: string, color: string): Promise<NodeType> => {
  const { data, error } = await supabase
    .from('node_types')
    .insert({ graph_id: graphId, name, color })
    .select()
    .single();
  if (error) throw error;
  return data as NodeType;
};

export const updateNodeTypeRecord = async (nodeTypeId: string, updates: { name?: string; color?: string }): Promise<NodeType> => {
  const { data, error } = await supabase
    .from('node_types')
    .update(updates)
    .eq('id', nodeTypeId)
    .select()
    .single();
  if (error) throw error;
  return data as NodeType;
};

export const deleteNodeType = async (nodeTypeId: string): Promise<void> => {
  const { error } = await supabase
    .from('node_types')
    .delete()
    .eq('id', nodeTypeId);
  if (error) throw error;
};
