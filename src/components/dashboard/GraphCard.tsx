import React from 'react';
import { Link } from 'react-router-dom';
import type { Graph, MemberRole } from '../../types/database';

interface GraphCardProps {
  graph: Graph & { graph_members: { role: MemberRole }[] };
  onDelete: (id: string) => void;
  isDeleting?: boolean;
}

export const GraphCard: React.FC<GraphCardProps> = ({
  graph,
  onDelete,
  isDeleting = false,
}) => {
  const userRole = graph.graph_members[0]?.role || 'viewer';
  const isOwner = userRole === 'owner';

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (window.confirm('Are you sure you want to delete this graph? This action cannot be undone.')) {
      onDelete(graph.id);
    }
  };

  return (
    <Link to={`/graph/${graph.id}`} className="graph-card">
      <div className="graph-card-header">
        <h3 className="graph-card-title">{graph.title}</h3>
        <div className="graph-card-badges">
          {graph.is_public ? (
            <span className="badge badge-public">Public</span>
          ) : (
            <span className="badge badge-private">Private</span>
          )}
          <span className={`badge badge-role badge-role-${userRole}`}>
            {userRole}
          </span>
        </div>
      </div>
      
      <div className="graph-card-body">
        <p className="graph-card-date">
          Updated {formatDate(graph.updated_at)}
        </p>
      </div>
      
      <div className="graph-card-footer">
        <span className="graph-card-link">Open →</span>
        {isOwner && (
          <button
            className="btn btn-danger btn-sm"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </button>
        )}
      </div>
    </Link>
  );
};
