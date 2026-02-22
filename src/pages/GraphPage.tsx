import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { useAuth } from '../components/auth/AuthProvider';
import { Layout } from '../components/common/Layout';
import { GraphCanvas } from '../components/graph/GraphCanvas';
import { GraphToolbar } from '../components/graph/GraphToolbar';
import { MemberList } from '../components/members/MemberList';
import { useRealtime } from '../hooks/useRealtime';
import {
  getGraph,
  getNodes,
  getEdges,
  getUserRole,
  createNode,
  updateNode,
  updateNodeLabel,
  deleteNode,
  createEdge,
  deleteEdge,
  updateGraph,
  getNodeTypes,
  createNodeType,
  updateNodeType,
  updateNodeCollapsed,
} from '../lib/supabase';
import type { Graph, Node, Edge, MemberRole, NodeType } from '../types/database';

export const GraphPage: React.FC = () => {
  const { graphId } = useParams<{ graphId: string }>();
  const { user, loading: authLoading } = useAuth();
  
  const [graph, setGraph] = useState<Graph | null>(null);
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [nodeTypes, setNodeTypes] = useState<NodeType[]>([]);
  const [userRole, setUserRole] = useState<MemberRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);

  // Fetch initial data
  useEffect(() => {
    const fetchData = async () => {
      if (!graphId || !user) return;

      try {
        setLoading(true);
        
        // Fetch graph, nodes, edges, user role, and node types in parallel
        const [graphData, nodesData, edgesData, role, typesData] = await Promise.all([
          getGraph(graphId),
          getNodes(graphId),
          getEdges(graphId),
          getUserRole(graphId),
          getNodeTypes(graphId),
        ]);

        setGraph(graphData);
        setNodes(nodesData);
        setEdges(edgesData);
        setUserRole(role);
        setNodeTypes(typesData);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load graph');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [graphId, user]);

  // Real-time subscription handlers
  const handleNodeChange = useCallback((event: {
    eventType: 'INSERT' | 'UPDATE' | 'DELETE';
    new: Node;
    old: Node;
  }) => {
    if (event.eventType === 'INSERT') {
      setNodes((prev) => {
        if (prev.find((n) => n.id === event.new.id)) return prev;
        return [...prev, event.new];
      });
    } else if (event.eventType === 'UPDATE') {
      setNodes((prev) =>
        prev.map((n) => (n.id === event.new.id ? event.new : n))
      );
    } else if (event.eventType === 'DELETE') {
      setNodes((prev) => prev.filter((n) => n.id !== event.old.id));
    }
  }, []);

  const handleEdgeChange = useCallback((event: {
    eventType: 'INSERT' | 'UPDATE' | 'DELETE';
    new: Edge;
    old: Edge;
  }) => {
    if (event.eventType === 'INSERT') {
      setEdges((prev) => {
        if (prev.find((e) => e.id === event.new.id)) return prev;
        return [...prev, event.new];
      });
    } else if (event.eventType === 'DELETE') {
      setEdges((prev) => prev.filter((e) => e.id !== event.old.id));
    }
  }, []);

  // Set up real-time subscription (automatically subscribes when graphId is available)
  const { connected } = useRealtime({
    graphId: graphId || '',
    onNodeChange: handleNodeChange,
    onEdgeChange: handleEdgeChange,
  });

  // Node operations
  const handleNodeAdd = async (position: { x: number; y: number }, parentId: string | null = null, nodeType: string = 'default') => {
    if (!graphId) return;
    try {
      await createNode(graphId, position.x, position.y, '', parentId, nodeType);
    } catch (err) {
      console.error('Failed to add node:', err);
    }
  };

  const handleNodeMove = async (nodeId: string, position: { x: number; y: number }) => {
    try {
      await updateNode(nodeId, position.x, position.y);
    } catch (err) {
      console.error('Failed to update node:', err);
    }
  };

  const handleNodeDelete = async (nodeId: string) => {
    try {
      await deleteNode(nodeId);
    } catch (err) {
      console.error('Failed to delete node:', err);
    }
  };

  const handleNodeLabelUpdate = async (nodeId: string, label: string) => {
    try {
      await updateNodeLabel(nodeId, label);
    } catch (err) {
      console.error('Failed to update node label:', err);
    }
  };

  const handleNodeTypeUpdate = async (nodeId: string, nodeType: string) => {
    try {
      await updateNodeType(nodeId, nodeType);
    } catch (err) {
      console.error('Failed to update node type:', err);
    }
  };

  const handleNodeCollapseToggle = async (nodeId: string, isCollapsed: boolean) => {
    try {
      await updateNodeCollapsed(nodeId, isCollapsed);
    } catch (err) {
      console.error('Failed to update node collapse state:', err);
    }
  };

  // Edge operations
  const handleEdgeAdd = async (sourceId: string, targetId: string) => {
    if (!graphId) return;
    try {
      await createEdge(graphId, sourceId, targetId);
    } catch (err) {
      console.error('Failed to add edge:', err);
    }
  };

  const handleEdgeDelete = async (edgeId: string) => {
    try {
      await deleteEdge(edgeId);
    } catch (err) {
      console.error('Failed to delete edge:', err);
    }
  };

  // Node type operations
  const handleNodeTypeAdd = async (name: string, color: string) => {
    if (!graphId) return;
    try {
      const newType = await createNodeType(graphId, name, color);
      setNodeTypes((prev) => [...prev, newType]);
    } catch (err) {
      console.error('Failed to add node type:', err);
    }
  };

  // Graph settings
  const handleTogglePublic = async () => {
    if (!graph) return;
    setIsUpdating(true);
    try {
      const updated = await updateGraph(graph.id, { is_public: !graph.is_public });
      setGraph(updated);
    } catch (err) {
      console.error('Failed to update graph:', err);
    } finally {
      setIsUpdating(false);
    }
  };

  // Loading states
  if (authLoading || loading) {
    return (
      <div className="loading-screen">
        <div className="spinner-large"></div>
      </div>
    );
  }

  // Not authenticated
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Graph not found or no access
  if (!graph && !loading) {
    return (
      <Layout>
        <div className="error-page">
          <h2>Graph not found</h2>
          <p>You may not have access to this graph, or it may have been deleted.</p>
          <a href="/dashboard" className="btn btn-primary">Go to Dashboard</a>
        </div>
      </Layout>
    );
  }

  if (!graph) {
    return null;
  }

  const isOwner = userRole === 'owner';

  return (
    <Layout>
      <div className="graph-page">
        <GraphToolbar
          graph={graph}
          userRole={userRole}
          onTogglePublic={handleTogglePublic}
          isUpdating={isUpdating}
        />
        
        <div className="graph-content">
          <div className="graph-main">
            {error && (
              <div className="error-banner">
                {error}
                <button onClick={() => setError(null)}>×</button>
              </div>
            )}
            
            <div className="connection-status">
              {connected ? (
                <span className="status-connected">● Connected</span>
              ) : (
                <span className="status-disconnected">○ Reconnecting...</span>
              )}
            </div>
            
            <GraphCanvas
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              userRole={userRole}
              onNodeAdd={handleNodeAdd}
              onNodeMove={handleNodeMove}
              onNodeDelete={handleNodeDelete}
              onEdgeAdd={handleEdgeAdd}
              onEdgeDelete={handleEdgeDelete}
              onNodeLabelUpdate={handleNodeLabelUpdate}
              onNodeTypeUpdate={handleNodeTypeUpdate}
              onNodeCollapseToggle={handleNodeCollapseToggle}
              onNodeTypeAdd={handleNodeTypeAdd}
            />
          </div>
          
          {showSidebar && !graph.is_public && (
            <div className="graph-sidebar">
              <MemberList graphId={graph.id} isOwner={isOwner} />
            </div>
          )}
          
          {!graph.is_public && (
            <button
              className="sidebar-toggle"
              onClick={() => setShowSidebar(!showSidebar)}
            >
              {showSidebar ? '→' : '←'}
            </button>
          )}
        </div>
      </div>
    </Layout>
  );
};
