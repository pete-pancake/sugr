import React, { useEffect, useRef, useCallback, useState } from 'react';
import cytoscape from 'cytoscape';
import type { Core, NodeSingular, EdgeSingular } from 'cytoscape';
import { cytoscapeConfig, nodesToCytoscape, edgesToCytoscape, generateRandomPosition } from '../../lib/ctoscape-config';
import type { Node, Edge, MemberRole } from '../../types/database';

interface GraphCanvasProps {
  nodes: Node[];
  edges: Edge[];
  userRole: MemberRole | null;
  onNodeAdd: (position: { x: number; y: number }) => Promise<void>;
  onNodeMove: (nodeId: string, position: { x: number; y: number }) => Promise<void>;
  onNodeDelete: (nodeId: string) => Promise<void>;
  onEdgeAdd: (sourceId: string, targetId: string) => Promise<void>;
  onEdgeDelete: (edgeId: string) => Promise<void>;
}

export const GraphCanvas: React.FC<GraphCanvasProps> = ({
  nodes,
  edges,
  userRole,
  onNodeAdd,
  onNodeMove,
  onNodeDelete,
  onEdgeAdd,
  onEdgeDelete,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);
  const isEditing = userRole === 'owner' || userRole === 'editor';
  const [edgeMode, setEdgeMode] = useState(false);
  const selectedNodeRef = useRef<NodeSingular | null>(null);

  // Initialize Cytoscape
  useEffect(() => {
    if (!containerRef.current) return;

    const cy = cytoscape({
      ...cytoscapeConfig,
      container: containerRef.current,
    });

    cyRef.current = cy;

    // Fit to viewport after initial render
    cy.ready(() => {
      if (nodes.length > 0) {
        cy.fit(undefined, 50);
      }
    });

    return () => {
      cy.destroy();
      cyRef.current = null;
    };
  }, []);

  // Update elements when nodes/edges change
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    const cytoscapeNodes = nodesToCytoscape(nodes);
    const cytoscapeEdges = edgesToCytoscape(edges);

    // Batch update for performance
    cy.batch(() => {
      // Remove elements that no longer exist
      cy.elements().forEach((ele) => {
        const id = ele.id();
        if (ele.isNode()) {
          if (!nodes.find((n) => n.id === id)) {
            cy.remove(ele);
          }
        } else {
          if (!edges.find((e) => e.id === id)) {
            cy.remove(ele);
          }
        }
      });

      // Add or update nodes
      cytoscapeNodes.forEach((node) => {
        const existing = cy.getElementById(node.data.id);
        if (existing.length === 0) {
          cy.add(node);
        } else {
          existing.position(node.position);
        }
      });

      // Add or update edges
      cytoscapeEdges.forEach((edge) => {
        const existing = cy.getElementById(edge.data.id);
        if (existing.length === 0) {
          cy.add(edge);
        }
      });
    });
  }, [nodes, edges]);

  // Set up event handlers
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    // Double-click to add node
    const handleDoubleClick = (e: cytoscape.EventObject) => {
      if (!isEditing) return;
      
      const position = e.position;
      if (position) {
        onNodeAdd({ x: position.x, y: position.y });
      }
    };

    // Node drag to update position
    let dragTimeout: ReturnType<typeof setTimeout>;
    const handleNodeDrag = (e: cytoscape.EventObject) => {
      if (!isEditing) return;
      
      const node = e.target as NodeSingular;
      clearTimeout(dragTimeout);
      dragTimeout = setTimeout(() => {
        onNodeMove(node.id(), {
          x: node.position().x,
          y: node.position().y,
        });
      }, 100);
    };

    // Right-click on node to delete
    const handleNodeRightClick = (e: cytoscape.EventObject) => {
      if (!isEditing) return;
      
      e.originalEvent.preventDefault();
      const node = e.target as NodeSingular;
      if (window.confirm('Delete this node?')) {
        onNodeDelete(node.id());
      }
    };

    // Click on node - handle edge creation
    const handleNodeClick = (e: cytoscape.EventObject) => {
      if (!isEditing) return;
      
      const node = e.target as NodeSingular;
      
      // Edge mode - click two nodes to create edge
      if (edgeMode) {
        if (selectedNodeRef.current) {
          if (selectedNodeRef.current.id() !== node.id()) {
            // Create edge
            onEdgeAdd(selectedNodeRef.current.id(), node.id());
          }
          selectedNodeRef.current.removeClass('selected-for-edge');
          selectedNodeRef.current = null;
        } else {
          selectedNodeRef.current = node;
          node.addClass('selected-for-edge');
        }
      } else if (e.originalEvent.shiftKey) {
        // Shift+click fallback
        if (selectedNodeRef.current) {
          if (selectedNodeRef.current.id() !== node.id()) {
            onEdgeAdd(selectedNodeRef.current.id(), node.id());
          }
          selectedNodeRef.current.removeClass('selected-for-edge');
          selectedNodeRef.current = null;
        } else {
          selectedNodeRef.current = node;
          node.addClass('selected-for-edge');
        }
      }
    };

    // Right-click on edge to delete
    const handleEdgeRightClick = (e: cytoscape.EventObject) => {
      if (!isEditing) return;
      
      e.originalEvent.preventDefault();
      const edge = e.target as EdgeSingular;
      if (window.confirm('Delete this edge?')) {
        onEdgeDelete(edge.id());
      }
    };

    // Bind events
    cy.on('dblclick', handleDoubleClick);
    cy.on('dragfree', 'node', handleNodeDrag);
    cy.on('cxttap', 'node', handleNodeRightClick);
    cy.on('tap', 'node', handleNodeClick);
    cy.on('cxttap', 'edge', handleEdgeRightClick);

    return () => {
      cy.off('dblclick', handleDoubleClick);
      cy.off('dragfree', 'node', handleNodeDrag);
      cy.off('cxttap', 'node', handleNodeRightClick);
      cy.off('tap', 'node', handleNodeClick);
      cy.off('cxttap', 'edge', handleEdgeRightClick);
      clearTimeout(dragTimeout);
    };
  }, [isEditing, edgeMode, onNodeAdd, onNodeMove, onNodeDelete, onEdgeAdd, onEdgeDelete]);

  // Clear selection when exiting edge mode
  useEffect(() => {
    if (!edgeMode && selectedNodeRef.current) {
      selectedNodeRef.current.removeClass('selected-for-edge');
      selectedNodeRef.current = null;
    }
  }, [edgeMode]);

  // Add node button handler
  const handleAddNode = useCallback(async () => {
    const cy = cyRef.current;
    if (!cy || !isEditing) return;

    const position = generateRandomPosition(cy);
    await onNodeAdd(position);
  }, [isEditing, onNodeAdd]);

  // Toggle edge mode
  const toggleEdgeMode = useCallback(() => {
    setEdgeMode((prev) => !prev);
  }, []);

  // Zoom controls
  const handleZoomIn = useCallback(() => {
    cyRef.current?.zoom(cyRef.current.zoom() * 1.2);
  }, []);

  const handleZoomOut = useCallback(() => {
    cyRef.current?.zoom(cyRef.current.zoom() / 1.2);
  }, []);

  const handleFit = useCallback(() => {
    cyRef.current?.fit(undefined, 50);
  }, []);

  return (
    <div className="graph-canvas-container">
      <div ref={containerRef} className="graph-canvas" />
      
      <div className="graph-toolbar">
        {isEditing && (
          <>
            <button
              className="toolbar-btn toolbar-btn-primary"
              onClick={handleAddNode}
              title="Add Node"
            >
              + Add Node
            </button>
            <button
              className={`toolbar-btn ${edgeMode ? 'toolbar-btn-active' : ''}`}
              onClick={toggleEdgeMode}
              title="Toggle Edge Mode - Click two nodes to connect them"
            >
              🔗 {edgeMode ? 'Exit Edge Mode' : 'Edge Mode'}
            </button>
          </>
        )}
        
        <div className="toolbar-divider" />
        
        <button
          className="toolbar-btn"
          onClick={handleZoomIn}
          title="Zoom In"
        >
          🔍+
        </button>
        <button
          className="toolbar-btn"
          onClick={handleZoomOut}
          title="Zoom Out"
        >
          🔍-
        </button>
        <button
          className="toolbar-btn"
          onClick={handleFit}
          title="Fit to View"
        >
          ⛶
        </button>
      </div>
      
      {edgeMode && isEditing && (
        <div className="edge-mode-notice">
          🔗 Edge Mode: Click on a node, then click on another node to create an edge
        </div>
      )}
      
      {!isEditing && (
        <div className="view-only-notice">
          View only - You need editor permissions to modify this graph
        </div>
      )}
    </div>
  );
};
