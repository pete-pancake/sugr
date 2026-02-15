import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Node, Edge } from '../types/database';

interface UseRealtimeOptions {
  graphId: string;
  onNodeChange?: (event: { eventType: 'INSERT' | 'UPDATE' | 'DELETE'; new: Node; old: Node }) => void;
  onEdgeChange?: (event: { eventType: 'INSERT' | 'UPDATE' | 'DELETE'; new: Edge; old: Edge }) => void;
}

interface UseRealtimeReturn {
  connected: boolean;
}

export const useRealtime = ({
  graphId,
  onNodeChange,
  onEdgeChange,
}: UseRealtimeOptions): UseRealtimeReturn => {
  const [connected, setConnected] = useState(false);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const cleanupTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const graphIdRef = useRef(graphId);
  
  // Use refs for callbacks to avoid re-subscribing when they change
  const onNodeChangeRef = useRef(onNodeChange);
  const onEdgeChangeRef = useRef(onEdgeChange);
  
  // Update refs when callbacks change
  useEffect(() => {
    onNodeChangeRef.current = onNodeChange;
    onEdgeChangeRef.current = onEdgeChange;
  }, [onNodeChange, onEdgeChange]);

  useEffect(() => {
    graphIdRef.current = graphId;
    
    if (!graphId) return;

    // Clear any pending cleanup from StrictMode double-invocation
    if (cleanupTimeoutRef.current) {
      console.log('Clearing pending cleanup - reusing channel');
      clearTimeout(cleanupTimeoutRef.current);
      cleanupTimeoutRef.current = null;
      return; // Channel still exists, no need to recreate
    }

    console.log('Setting up realtime subscription for graph:', graphId);

    const channel = supabase.channel(`graph:${graphId}`, {
      config: {
        broadcast: { self: true },
      },
    });

    // Subscribe to node changes - filter by table in the callback to be sure
    channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'nodes',
        filter: `graph_id=eq.${graphId}`,
      },
      (payload) => {
        // Double-check this is actually a nodes event
        if (payload.table !== 'nodes') return;
        
        console.log('Node change received:', payload);
        const { eventType, new: newRecord, old: oldRecord } = payload;
        if (onNodeChangeRef.current) {
          if (eventType === 'DELETE') {
            onNodeChangeRef.current({
              eventType: 'DELETE',
              new: (newRecord || oldRecord) as Node,
              old: oldRecord as Node,
            });
          } else if (newRecord) {
            onNodeChangeRef.current({
              eventType: eventType as 'INSERT' | 'UPDATE' | 'DELETE',
              new: newRecord as Node,
              old: oldRecord as Node,
            });
          }
        }
      }
    );

    // Subscribe to edge changes - filter by table in the callback to be sure
    channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'edges',
        filter: `graph_id=eq.${graphId}`,
      },
      (payload) => {
        // Double-check this is actually an edges event
        if (payload.table !== 'edges') return;
        
        console.log('Edge change received:', payload);
        const { eventType, new: newRecord, old: oldRecord } = payload;
        if (onEdgeChangeRef.current) {
          if (eventType === 'DELETE') {
            onEdgeChangeRef.current({
              eventType: 'DELETE',
              new: (newRecord || oldRecord) as Edge,
              old: oldRecord as Edge,
            });
          } else if (newRecord) {
            onEdgeChangeRef.current({
              eventType: eventType as 'INSERT' | 'UPDATE' | 'DELETE',
              new: newRecord as Edge,
              old: oldRecord as Edge,
            });
          }
        }
      }
    );

    // Subscribe to the channel
    channel.subscribe((status) => {
      console.log('Realtime subscription status:', status);
      setConnected(status === 'SUBSCRIBED');
    });

    channelRef.current = channel;

    // Cleanup - delayed to handle StrictMode double-invocation
    return () => {
      console.log('Scheduling cleanup for graph:', graphId);
      
      // Delay cleanup to allow StrictMode to re-run the effect
      cleanupTimeoutRef.current = setTimeout(() => {
        console.log('Executing delayed cleanup for graph:', graphId);
        if (channelRef.current) {
          const channel = channelRef.current;
          channelRef.current = null;
          
          supabase.removeChannel(channel).catch((err) => {
            console.log('Channel cleanup error:', err);
          });
          
          setConnected(false);
        }
        cleanupTimeoutRef.current = null;
      }, 100); // 100ms delay to handle StrictMode
    };
  }, [graphId]);

  return {
    connected,
  };
};
