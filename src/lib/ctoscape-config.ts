import cytoscape from 'cytoscape';
import type { NodeSingular } from 'cytoscape';
import type { CytoscapeNode, CytoscapeEdge, NodeType } from '../types/database';

// Maximum characters to show before truncating
const MAX_LABEL_LENGTH = 15;
const TEXT_MAX_WIDTH = 90; // pixels for expanded nodes
const LINE_HEIGHT = 16; // approximate line height in pixels
const PADDING = 20; // padding inside node

// Default colors for node types (fallback when no type defined)
export const DEFAULT_NODE_COLOR = '#4a5568';
export const DEFAULT_TYPE_COLORS: Record<string, string> = {
  'default': '#4a5568',
  'important': '#e53e3e',
  'success': '#38a169',
  'warning': '#d69e2e',
  'info': '#3182ce',
};

// Truncate label with ellipsis if too long
export const truncateLabel = (label: string, maxLength: number = MAX_LABEL_LENGTH): string => {
  if (!label) return '';
  if (label.length <= maxLength) return label;
  return label.substring(0, maxLength) + '...';
};

// Calculate node height based on text content
export const calculateNodeHeight = (label: string): number => {
  if (!label) return 60;
  
  // Estimate number of lines based on text length and max width
  // Assuming average char width of ~7px at 12px font size
  const charsPerLine = Math.floor(TEXT_MAX_WIDTH / 7);
  const lines = Math.ceil(label.length / charsPerLine);
  
  // Calculate height: lines * line height + padding
  const height = Math.max(60, lines * LINE_HEIGHT + PADDING * 2);
  return Math.min(height, 200); // Cap at 200px
};

// Calculate node width based on text content
export const calculateNodeWidth = (label: string): number => {
  if (!label) return 60;
  
  // Find the longest word or line
  const words = label.split(/\s+/);
  const longestWord = words.reduce((max, word) => Math.max(max, word.length), 0);
  
  // Estimate width: longest word * char width + padding
  const estimatedWidth = Math.max(80, longestWord * 7 + PADDING * 2);
  return Math.min(estimatedWidth, 150); // Cap at 150px
};

// Get color for node type
export const getNodeTypeColor = (nodeType: string, nodeTypes: NodeType[]): string => {
  const found = nodeTypes.find(t => t.name === nodeType);
  if (found) return found.color;
  return DEFAULT_TYPE_COLORS[nodeType] || DEFAULT_NODE_COLOR;
};

// Create style for node types dynamically
export const createNodeStyle = (nodeTypes: NodeType[]) => {
  return {
    'background-color': function(ele: NodeSingular) {
      const nodeType = ele.data('nodeType') || 'default';
      return getNodeTypeColor(nodeType, nodeTypes);
    },
    'border-width': 2,
    'border-color': '#2d3748',
    'width': 60,
    'height': 60,
    'label': 'data(truncatedLabel)',
    'font-size': '12px',
    'color': '#fff',
    'text-valign': 'center',
    'text-halign': 'center',
    'text-wrap': 'wrap',
    'text-max-width': '50px',
  };
};

export const cytoscapeConfig: cytoscape.CytoscapeOptions = {
  container: undefined, // Will be set when mounting
  
  style: [
    {
      selector: 'node',
      style: {
        'background-color': '#4a5568',
        'border-width': 2,
        'border-color': '#2d3748',
        'width': 60,
        'height': 60,
        'label': 'data(truncatedLabel)',
        'font-size': '12px',
        'color': '#fff',
        'text-valign': 'center',
        'text-halign': 'center',
        'text-wrap': 'wrap',
        'text-max-width': '50px',
      },
    },
    {
      selector: 'node.expanded',
      style: {
        // Dynamic width/height based on content
        'width': function(ele: NodeSingular) {
          const label = ele.data('label') || '';
          return calculateNodeWidth(label);
        },
        'height': function(ele: NodeSingular) {
          const label = ele.data('label') || '';
          return calculateNodeHeight(label);
        },
        'shape': 'rectangle',
        'label': 'data(label)',
        'text-wrap': 'wrap',
        'text-max-width': `${TEXT_MAX_WIDTH}px`,
        'z-index': 999,
      },
    },
    {
      selector: 'node.collapsed-parent',
      style: {
        'border-width': 3,
        'border-style': 'double',
        'border-color': '#805ad5',
      },
    },
    {
      selector: 'edge',
      style: {
        'width': 2,
        'line-color': '#718096',
        'target-arrow-color': '#718096',
        'target-arrow-shape': 'triangle',
        'curve-style': 'bezier',
        'arrow-scale': 0.8,
      },
    },
    {
      selector: 'edge.hierarchy',
      style: {
        'line-color': '#805ad5',
        'target-arrow-color': '#805ad5',
        'line-style': 'dashed',
      },
    },
    {
      selector: 'node:selected',
      style: {
        'border-width': 3,
        'border-color': '#3182ce',
        'background-color': '#4299e1',
      },
    },
    {
      selector: 'edge:selected',
      style: {
        'line-color': '#3182ce',
        'target-arrow-color': '#3182ce',
        'width': 3,
      },
    },
    {
      selector: '.hover',
      style: {
        'border-color': '#63b3ed',
        'border-width': 3,
      },
    },
    {
      selector: '.selected-for-edge',
      style: {
        'border-color': '#38a169',
        'border-width': 4,
        'background-color': '#48bb78',
      },
    },
  ],
  
  elements: [],
  
  layout: {
    name: 'preset',
  },
  
  minZoom: 0.2,
  maxZoom: 3,
  wheelSensitivity: 0.3,
  
  // Interaction settings
  boxSelectionEnabled: true,
  autounselectify: false,
  autoungrabify: false,
};

// Convert database nodes to Cytoscape format
export const nodesToCytoscape = (nodes: { 
  id: string; 
  position_x: number; 
  position_y: number; 
  label: string;
  parent_id: string | null;
  node_type: string;
  is_collapsed: boolean;
}[]): CytoscapeNode[] => {
  return nodes.map((node) => ({
    data: { 
      id: node.id, 
      label: node.label || '',
      truncatedLabel: truncateLabel(node.label || ''),
      nodeType: node.node_type || 'default',
      parentId: node.parent_id,
      isCollapsed: node.is_collapsed,
    },
    position: { x: node.position_x, y: node.position_y },
  }));
};

// Convert database edges to Cytoscape format
export const edgesToCytoscape = (edges: { id: string; source_node_id: string; target_node_id: string }[]): CytoscapeEdge[] => {
  return edges.map((edge) => ({
    data: {
      id: edge.id,
      source: edge.source_node_id,
      target: edge.target_node_id,
    },
  }));
};

// Generate a random position for new nodes
export const generateRandomPosition = (cy: cytoscape.Core) => {
  const pan = cy.pan();
  const zoom = cy.zoom();
  const width = cy.width();
  const height = cy.height();
  
  // Calculate center of visible area in model coordinates
  const centerX = (width / 2 - pan.x) / zoom;
  const centerY = (height / 2 - pan.y) / zoom;
  
  // Add some randomness
  const offsetX = (Math.random() - 0.5) * 200;
  const offsetY = (Math.random() - 0.5) * 200;
  
  return {
    x: centerX + offsetX,
    y: centerY + offsetY,
  };
};

// Fit the graph to the viewport with padding
export const fitGraph = (cy: cytoscape.Core, padding: number = 50) => {
  cy.fit(undefined, padding);
};

// Center the graph in the viewport
export const centerGraph = (cy: cytoscape.Core) => {
  cy.center();
};
