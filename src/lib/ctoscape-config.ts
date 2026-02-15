import cytoscape from 'cytoscape';
import type { CytoscapeNode, CytoscapeEdge } from '../types/database';

export const cytoscapeConfig: cytoscape.CytoscapeOptions = {
  container: undefined, // Will be set when mounting
  
  style: [
    {
      selector: 'node',
      style: {
        'background-color': '#4a5568',
        'border-width': 2,
        'border-color': '#2d3748',
        'width': 40,
        'height': 40,
        'label': 'data(id)',
        'font-size': '10px',
        'color': '#fff',
        'text-valign': 'center',
        'text-halign': 'center',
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
export const nodesToCytoscape = (nodes: { id: string; position_x: number; position_y: number }[]): CytoscapeNode[] => {
  return nodes.map((node) => ({
    data: { id: node.id },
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
