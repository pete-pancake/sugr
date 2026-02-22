import React, { useEffect, useRef, useCallback, useState } from 'react';
import cytoscape from 'cytoscape';
import type { Core, NodeSingular, EdgeSingular } from 'cytoscape';
import { 
  cytoscapeConfig, 
  nodesToCytoscape, 
  edgesToCytoscape, 
  generateRandomPosition,
  getNodeTypeColor
} from '../../lib/ctoscape-config';
import type { Node, Edge, MemberRole, NodeType } from '../../types/database';

interface GraphCanvasProps {
  nodes: Node[];
  edges: Edge[];
  nodeTypes: NodeType[];
  userRole: MemberRole | null;
  onNodeAdd: (position: { x: number; y: number }, parentId?: string | null, nodeType?: string) => Promise<void>;
  onNodeMove: (nodeId: string, position: { x: number; y: number }) => Promise<void>;
  onNodeDelete: (nodeId: string) => Promise<void>;
  onEdgeAdd: (sourceId: string, targetId: string) => Promise<void>;
  onEdgeDelete: (edgeId: string) => Promise<void>;
  onNodeLabelUpdate: (nodeId: string, label: string) => Promise<void>;
  onNodeTypeUpdate: (nodeId: string, nodeType: string) => Promise<void>;
  onNodeCollapseToggle: (nodeId: string, isCollapsed: boolean) => Promise<void>;
  onNodeTypeAdd: (name: string, color: string) => Promise<void>;
}

export const GraphCanvas: React.FC<GraphCanvasProps> = ({
  nodes,
  edges,
  nodeTypes,
  userRole,
  onNodeAdd,
  onNodeMove,
  onNodeDelete,
  onEdgeAdd,
  onEdgeDelete,
  onNodeLabelUpdate,
  onNodeTypeUpdate,
  onNodeCollapseToggle,
  onNodeTypeAdd,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);
  const isEditing = userRole === 'owner' || userRole === 'editor';
  const [edgeMode, setEdgeMode] = useState(false);
  const selectedNodeRef = useRef<NodeSingular | null>(null);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [editLabelValue, setEditLabelValue] = useState('');
  const editInputRef = useRef<HTMLTextAreaElement>(null);
  const expandedNodesRef = useRef<Set<string>>(new Set());
  const [selectedNodeForAction, setSelectedNodeForAction] = useState<string | null>(null);
  const [showTypeSelector, setShowTypeSelector] = useState(false);
  const [showNewTypeModal, setShowNewTypeModal] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const [newTypeColor, setNewTypeColor] = useState('#4a5568');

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

  // Update node colors when nodeTypes change
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    // Update style for each node based on its type
    cy.nodes().forEach((node) => {
      const nodeType = node.data('nodeType') || 'default';
      const color = getNodeTypeColor(nodeType, nodeTypes);
      node.style('background-color', color);
    });
  }, [nodeTypes, nodes]);

  // Update elements when nodes/edges change
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    const cytoscapeNodes = nodesToCytoscape(nodes);
    const cytoscapeEdges = edgesToCytoscape(edges);

    // Get collapsed nodes
    const collapsedParentIds = new Set(
      nodes.filter(n => n.is_collapsed && n.parent_id === null).map(n => n.id)
    );

    // Get children of collapsed parents
    const hiddenNodeIds = new Set<string>();
    collapsedParentIds.forEach(parentId => {
      const children = nodes.filter(n => n.parent_id === parentId);
      children.forEach(child => hiddenNodeIds.add(child.id));
    });

    // Batch update for performance
    cy.batch(() => {
      // Remove elements that no longer exist
      cy.elements().forEach((ele) => {
        const id = ele.id();
        if (ele.isNode()) {
          if (!nodes.find((n) => n.id === id)) {
            cy.remove(ele);
            expandedNodesRef.current.delete(id);
          }
        } else {
          if (!edges.find((e) => e.id === id)) {
            cy.remove(ele);
          }
        }
      });

      // Add or update nodes
      cytoscapeNodes.forEach((node) => {
        // Skip hidden nodes (children of collapsed parents)
        if (hiddenNodeIds.has(node.data.id)) return;

        const existing = cy.getElementById(node.data.id);
        const nodeType = node.data.nodeType || 'default';
        const color = getNodeTypeColor(nodeType, nodeTypes);

        if (existing.length === 0) {
          cy.add({
            ...node,
            data: {
              ...node.data,
              color: color,
            }
          });
        } else {
          existing.position(node.position);
          existing.data('label', node.data.label);
          existing.data('truncatedLabel', node.data.truncatedLabel);
          existing.data('nodeType', node.data.nodeType);
          existing.data('parentId', node.data.parentId);
          existing.data('isCollapsed', node.data.isCollapsed);
          existing.style('background-color', color);
        }
        
        // Restore expanded state
        if (expandedNodesRef.current.has(node.data.id)) {
          cy.getElementById(node.data.id).addClass('expanded');
        }

        // Add collapsed-parent class
        if (node.data.isCollapsed && !node.data.parentId) {
          cy.getElementById(node.data.id).addClass('collapsed-parent');
        } else {
          cy.getElementById(node.data.id).removeClass('collapsed-parent');
        }
      });

      // Add or update edges
      cytoscapeEdges.forEach((edge) => {
        // Skip edges connected to hidden nodes
        if (hiddenNodeIds.has(edge.data.source) || hiddenNodeIds.has(edge.data.target)) return;

        const existing = cy.getElementById(edge.data.id);
        if (existing.length === 0) {
          cy.add(edge);
        }
      });
    });
  }, [nodes, edges, nodeTypes]);

  // Set up event handlers
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    // Double-click to add node (only on canvas, not on nodes)
    const handleDoubleClick = (e: cytoscape.EventObject) => {
      if (!isEditing) return;
      
      // Don't add node if we double-clicked on an element (node/edge)
      if (e.target !== cy) return;
      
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

    // Right-click on node for context menu
    const handleNodeRightClick = (e: cytoscape.EventObject) => {
      if (!isEditing) return;
      
      e.originalEvent.preventDefault();
      const node = e.target as NodeSingular;
      setSelectedNodeForAction(node.id());
    };

    // Click on node - handle edge creation and expansion
    const handleNodeClick = (e: cytoscape.EventObject) => {
      const node = e.target as NodeSingular;
      const nodeId = node.id();
      
      // Clear context menu
      if (selectedNodeForAction) {
        setSelectedNodeForAction(null);
        return;
      }
      
      // Edge mode - click two nodes to create edge
      if (isEditing && edgeMode) {
        if (selectedNodeRef.current) {
          if (selectedNodeRef.current.id() !== nodeId) {
            onEdgeAdd(selectedNodeRef.current.id(), nodeId);
          }
          selectedNodeRef.current.removeClass('selected-for-edge');
          selectedNodeRef.current = null;
        } else {
          selectedNodeRef.current = node;
          node.addClass('selected-for-edge');
        }
        return;
      }
      
      // Shift+click for edge creation fallback
      if (isEditing && e.originalEvent.shiftKey) {
        if (selectedNodeRef.current) {
          if (selectedNodeRef.current.id() !== nodeId) {
            onEdgeAdd(selectedNodeRef.current.id(), nodeId);
          }
          selectedNodeRef.current.removeClass('selected-for-edge');
          selectedNodeRef.current = null;
        } else {
          selectedNodeRef.current = node;
          node.addClass('selected-for-edge');
        }
        return;
      }
      
      // Toggle node expansion on click
      const nodeData = nodes.find(n => n.id === nodeId);
      if (nodeData && nodeData.label && nodeData.label.length > 15) {
        if (expandedNodesRef.current.has(nodeId)) {
          expandedNodesRef.current.delete(nodeId);
          node.removeClass('expanded');
        } else {
          expandedNodesRef.current.add(nodeId);
          node.addClass('expanded');
        }
      }
    };

    // Double-click on node to edit label
    const handleNodeDoubleClick = (e: cytoscape.EventObject) => {
      if (!isEditing) return;
      
      const node = e.target as NodeSingular;
      const nodeId = node.id();
      const nodeData = nodes.find(n => n.id === nodeId);
      
      if (nodeData) {
        setEditingNodeId(nodeId);
        setEditLabelValue(nodeData.label || '');
        
        // Expand node while editing
        expandedNodesRef.current.add(nodeId);
        node.addClass('expanded');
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
    cy.on('dblclick', 'node', handleNodeDoubleClick);
    cy.on('cxttap', 'edge', handleEdgeRightClick);

    return () => {
      cy.off('dblclick', handleDoubleClick);
      cy.off('dragfree', 'node', handleNodeDrag);
      cy.off('cxttap', 'node', handleNodeRightClick);
      cy.off('tap', 'node', handleNodeClick);
      cy.off('dblclick', 'node', handleNodeDoubleClick);
      cy.off('cxttap', 'edge', handleEdgeRightClick);
      clearTimeout(dragTimeout);
    };
  }, [isEditing, edgeMode, nodes, onNodeAdd, onNodeMove, onNodeDelete, onEdgeAdd, onEdgeDelete, selectedNodeForAction]);

  // Clear selection when exiting edge mode
  useEffect(() => {
    if (!edgeMode && selectedNodeRef.current) {
      selectedNodeRef.current.removeClass('selected-for-edge');
      selectedNodeRef.current = null;
    }
  }, [edgeMode]);

  // Focus input when editing starts
  useEffect(() => {
    if (editingNodeId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingNodeId]);

  // Handle label save
  const handleLabelSave = useCallback(async () => {
    if (editingNodeId) {
      await onNodeLabelUpdate(editingNodeId, editLabelValue);
      setEditingNodeId(null);
      setEditLabelValue('');
    }
  }, [editingNodeId, editLabelValue, onNodeLabelUpdate]);

  // Handle label cancel
  const handleLabelCancel = useCallback(() => {
    setEditingNodeId(null);
    setEditLabelValue('');
  }, []);

  // Handle key press in edit input
  const handleEditKeyPress = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleLabelSave();
    } else if (e.key === 'Escape') {
      handleLabelCancel();
    }
  }, [handleLabelSave, handleLabelCancel]);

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

  // Spread nodes to avoid overlap
  const handleSpreadNodes = useCallback(() => {
    const cy = cyRef.current;
    if (!cy) return;
    
    const layout = cy.layout({
      name: 'cose',
      animate: true,
      animationDuration: 500,
      nodeRepulsion: 10000,
      idealEdgeLength: 100,
      nodeOverlap: 20,
      randomize: false,
      fit: false,
    } as cytoscape.LayoutOptions);
    
    layout.run();
    
    layout.on('layoutstop', () => {
      cy.nodes().forEach((node) => {
        onNodeMove(node.id(), {
          x: node.position().x,
          y: node.position().y,
        });
      });
    });
  }, [onNodeMove]);

  // Create child node
  const handleCreateChild = useCallback(async () => {
    if (!selectedNodeForAction || !isEditing) return;
    
    const cy = cyRef.current;
    if (!cy) return;

    const parentNode = cy.getElementById(selectedNodeForAction);
    const parentPos = parentNode.position();
    
    // Create child slightly offset from parent
    const childPos = {
      x: parentPos.x + 80,
      y: parentPos.y + 60,
    };
    
    await onNodeAdd(childPos, selectedNodeForAction);
    setSelectedNodeForAction(null);
  }, [selectedNodeForAction, isEditing, onNodeAdd]);

  // Create sister node (same parent)
  const handleCreateSister = useCallback(async () => {
    if (!selectedNodeForAction || !isEditing) return;
    
    const cy = cyRef.current;
    if (!cy) return;

    const selectedNode = nodes.find(n => n.id === selectedNodeForAction);
    const parentNode = cy.getElementById(selectedNodeForAction);
    const parentPos = parentNode.position();
    
    // Create sister offset from selected node
    const sisterPos = {
      x: parentPos.x + 120,
      y: parentPos.y,
    };
    
    await onNodeAdd(sisterPos, selectedNode?.parent_id || null);
    setSelectedNodeForAction(null);
  }, [selectedNodeForAction, isEditing, nodes, onNodeAdd]);

  // Toggle collapse
  const handleToggleCollapse = useCallback(async () => {
    if (!selectedNodeForAction || !isEditing) return;
    
    const node = nodes.find(n => n.id === selectedNodeForAction);
    if (!node) return;
    
    await onNodeCollapseToggle(selectedNodeForAction, !node.is_collapsed);
    setSelectedNodeForAction(null);
  }, [selectedNodeForAction, isEditing, nodes, onNodeCollapseToggle]);

  // Delete node
  const handleDeleteSelectedNode = useCallback(async () => {
    if (!selectedNodeForAction || !isEditing) return;
    
    if (window.confirm('Delete this node and all its children?')) {
      await onNodeDelete(selectedNodeForAction);
      setSelectedNodeForAction(null);
    }
  }, [selectedNodeForAction, isEditing, onNodeDelete]);

  // Change node type
  const handleTypeChange = useCallback(async (typeName: string) => {
    if (!selectedNodeForAction || !isEditing) return;
    
    await onNodeTypeUpdate(selectedNodeForAction, typeName);
    setShowTypeSelector(false);
    setSelectedNodeForAction(null);
  }, [selectedNodeForAction, isEditing, onNodeTypeUpdate]);

  // Add new node type
  const handleAddNewType = useCallback(async () => {
    if (!newTypeName.trim()) return;
    
    await onNodeTypeAdd(newTypeName.trim(), newTypeColor);
    setNewTypeName('');
    setNewTypeColor('#4a5568');
    setShowNewTypeModal(false);
  }, [newTypeName, newTypeColor, onNodeTypeAdd]);

  // Get children count for a node
  const getChildrenCount = (nodeId: string): number => {
    return nodes.filter(n => n.parent_id === nodeId).length;
  };

  return (
    <div className="graph-canvas-container">
      <div ref={containerRef} className="graph-canvas" />
      
      {/* Label edit overlay */}
      {editingNodeId && (
        <div className="label-edit-overlay">
          <div className="label-edit-modal">
            <h3>Edit Node Label</h3>
            <textarea
              ref={editInputRef}
              value={editLabelValue}
              onChange={(e) => setEditLabelValue(e.target.value)}
              onKeyDown={handleEditKeyPress}
              placeholder="Enter node label..."
              maxLength={200}
              rows={3}
            />
            <div className="label-edit-actions">
              <button onClick={handleLabelCancel} className="btn-cancel">
                Cancel
              </button>
              <button onClick={handleLabelSave} className="btn-save">
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Node context menu */}
      {selectedNodeForAction && isEditing && (
        <div className="node-context-menu">
          <button onClick={handleCreateChild}>
            ➕ Add Child Node
          </button>
          <button onClick={handleCreateSister}>
            ➕ Add Sister Node
          </button>
          <button onClick={() => setShowTypeSelector(true)}>
            🎨 Change Type
          </button>
          {(() => {
            const node = nodes.find(n => n.id === selectedNodeForAction);
            const childCount = getChildrenCount(selectedNodeForAction);
            if (childCount > 0 || node?.parent_id === null) {
              return (
                <button onClick={handleToggleCollapse}>
                  {node?.is_collapsed ? '📂 Expand' : '📁 Collapse'} ({childCount} children)
                </button>
              );
            }
            return null;
          })()}
          <button onClick={handleDeleteSelectedNode} className="btn-danger">
            🗑️ Delete Node
          </button>
          <button onClick={() => setSelectedNodeForAction(null)}>
            ✕ Cancel
          </button>
        </div>
      )}

      {/* Type selector */}
      {showTypeSelector && (
        <div className="type-selector-overlay">
          <div className="type-selector-modal">
            <h3>Select Node Type</h3>
            <div className="type-list">
              {nodeTypes.map((type) => (
                <button
                  key={type.id}
                  className="type-option"
                  onClick={() => handleTypeChange(type.name)}
                >
                  <span 
                    className="type-color" 
                    style={{ backgroundColor: type.color }}
                  />
                  {type.name}
                </button>
              ))}
            </div>
            <button 
              className="add-type-btn"
              onClick={() => {
                setShowTypeSelector(false);
                setShowNewTypeModal(true);
              }}
            >
              + Add New Type
            </button>
            <button onClick={() => setShowTypeSelector(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* New type modal */}
      {showNewTypeModal && (
        <div className="label-edit-overlay">
          <div className="label-edit-modal">
            <h3>Add New Node Type</h3>
            <input
              type="text"
              value={newTypeName}
              onChange={(e) => setNewTypeName(e.target.value)}
              placeholder="Type name (e.g., 'task', 'idea')"
            />
            <div className="color-picker">
              <label>Color:</label>
              <input
                type="color"
                value={newTypeColor}
                onChange={(e) => setNewTypeColor(e.target.value)}
              />
            </div>
            <div className="label-edit-actions">
              <button onClick={() => setShowNewTypeModal(false)} className="btn-cancel">
                Cancel
              </button>
              <button onClick={handleAddNewType} className="btn-save">
                Add Type
              </button>
            </div>
          </div>
        </div>
      )}
      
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
        <button
          className="toolbar-btn"
          onClick={handleSpreadNodes}
          title="Spread Nodes - Push overlapping nodes apart"
        >
          ⟷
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
      
      <div className="graph-help-notice">
        💡 Double-click canvas to add node • Right-click node for options • Click node with long text to expand
      </div>
    </div>
  );
};
