import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraphCard } from './GraphCard';
import { CreateGraphModal } from './CreateGraphModal';
import { Button } from '../common/Button';
import { getGraphs, createGraph, deleteGraph } from '../../lib/supabase';
import type { Graph, MemberRole } from '../../types/database';

type GraphWithRole = Graph & { graph_members: { role: MemberRole }[] };

export const GraphList: React.FC = () => {
  const [graphs, setGraphs] = useState<GraphWithRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const navigate = useNavigate();

  const fetchGraphs = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getGraphs();
      setGraphs(data as GraphWithRole[]);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load graphs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGraphs();
  }, [fetchGraphs]);

  const handleCreateGraph = async (title: string, isPublic: boolean) => {
    const newGraph = await createGraph(title, isPublic);
    navigate(`/graph/${newGraph.id}`);
  };

  const handleDeleteGraph = async (id: string) => {
    try {
      setDeletingId(id);
      await deleteGraph(id);
      setGraphs((prev) => prev.filter((g) => g.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete graph');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner"></div>
        <p>Loading your graphs...</p>
      </div>
    );
  }

  return (
    <div className="graph-list-container">
      <div className="graph-list-header">
        <h2>Your Graphs</h2>
        <Button onClick={() => setIsModalOpen(true)}>
          + New Graph
        </Button>
      </div>

      {error && (
        <div className="error-message">
          {error}
          <button onClick={fetchGraphs} className="btn btn-secondary btn-sm">
            Retry
          </button>
        </div>
      )}

      {graphs.length === 0 && !error ? (
        <div className="empty-state">
          <h3>No graphs yet</h3>
          <p>Create your first graph to get started!</p>
          <Button onClick={() => setIsModalOpen(true)}>
            Create Your First Graph
          </Button>
        </div>
      ) : (
        <div className="graph-grid">
          {graphs.map((graph) => (
            <GraphCard
              key={graph.id}
              graph={graph}
              onDelete={handleDeleteGraph}
              isDeleting={deletingId === graph.id}
            />
          ))}
        </div>
      )}

      <CreateGraphModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreate={handleCreateGraph}
      />
    </div>
  );
};
