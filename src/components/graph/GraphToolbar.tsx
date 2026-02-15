import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import type { Graph, MemberRole } from '../../types/database';

interface GraphToolbarProps {
  graph: Graph;
  userRole: MemberRole | null;
  onTogglePublic: () => Promise<void>;
  isUpdating: boolean;
}

export const GraphToolbar: React.FC<GraphToolbarProps> = ({
  graph,
  userRole,
  onTogglePublic,
  isUpdating,
}) => {
  const [showSettings, setShowSettings] = useState(false);
  const isOwner = userRole === 'owner';

  return (
    <div className="graph-toolbar-header">
      <div className="graph-toolbar-left">
        <Link to="/dashboard" className="back-link">
          ← Dashboard
        </Link>
        <h1 className="graph-title">{graph.title}</h1>
        <span className={`visibility-badge ${graph.is_public ? 'public' : 'private'}`}>
          {graph.is_public ? 'Public' : 'Private'}
        </span>
      </div>
      
      <div className="graph-toolbar-right">
        {isOwner && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowSettings(true)}
          >
            ⚙️ Settings
          </Button>
        )}
      </div>

      <Modal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        title="Graph Settings"
        size="sm"
      >
        <div className="graph-settings">
          <div className="setting-item">
            <div className="setting-info">
              <h4>Visibility</h4>
              <p>
                {graph.is_public
                  ? 'This graph is visible to everyone.'
                  : 'This graph is only accessible to invited members.'}
              </p>
            </div>
            <Button
              variant={graph.is_public ? 'secondary' : 'primary'}
              size="sm"
              onClick={onTogglePublic}
              loading={isUpdating}
            >
              {graph.is_public ? 'Make Private' : 'Make Public'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
