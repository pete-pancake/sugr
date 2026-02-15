import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Input } from '../common/Input';

interface CreateGraphModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (title: string, isPublic: boolean) => Promise<void>;
}

export const CreateGraphModal: React.FC<CreateGraphModalProps> = ({
  isOpen,
  onClose,
  onCreate,
}) => {
  const [title, setTitle] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Please enter a title');
      return;
    }

    setIsSubmitting(true);

    try {
      await onCreate(title.trim(), isPublic);
      setTitle('');
      setIsPublic(false);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create graph');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setTitle('');
    setIsPublic(false);
    setError(null);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Create New Graph">
      <form onSubmit={handleSubmit} className="create-graph-form">
        {error && <div className="error-message">{error}</div>}
        
        <Input
          label="Graph Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="My Awesome Graph"
          disabled={isSubmitting}
          autoFocus
        />
        
        <div className="form-group">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              disabled={isSubmitting}
            />
            <span>Make this graph public</span>
          </label>
          <small className="form-hint">
            Public graphs can be viewed by anyone. Private graphs are invite-only.
          </small>
        </div>
        
        <div className="modal-actions">
          <Button
            type="button"
            variant="secondary"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={isSubmitting}
          >
            Create Graph
          </Button>
        </div>
      </form>
    </Modal>
  );
};
