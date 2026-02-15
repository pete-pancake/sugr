import React, { useState, useEffect, useCallback } from 'react';
import { RoleBadge } from './RoleBadge';
import { InviteMemberModal } from './InviteMemberModal';
import { Button } from '../common/Button';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../auth/AuthProvider';
import type { GraphMember, Profile, MemberRole } from '../../types/database';

type MemberWithProfile = GraphMember & { profiles: Profile };

interface MemberListProps {
  graphId: string;
  isOwner: boolean;
}

export const MemberList: React.FC<MemberListProps> = ({
  graphId,
  isOwner,
}) => {
  const [members, setMembers] = useState<MemberWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const { user } = useAuth();

  const fetchMembers = useCallback(async () => {
    try {
      setLoading(true);
      
      // First get the graph members
      const { data: membersData, error: membersError } = await supabase
        .from('graph_members')
        .select('*')
        .eq('graph_id', graphId);

      if (membersError) throw membersError;

      if (!membersData || membersData.length === 0) {
        setMembers([]);
        setError(null);
        setLoading(false);
        return;
      }

      // Then get the profiles for those members
      const userIds = membersData.map((m: GraphMember) => m.user_id);
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .in('id', userIds);

      if (profilesError) throw profilesError;

      // Combine the data
      const combined = membersData.map((member: GraphMember) => {
        const profile = profilesData?.find((p: Profile) => p.id === member.user_id);
        return {
          ...member,
          profiles: profile || { id: member.user_id, email: 'Unknown', display_name: null, avatar_url: null, created_at: '', updated_at: '' },
        };
      });

      setMembers(combined as MemberWithProfile[]);
      setError(null);
    } catch (err) {
      console.error('Error fetching members:', err);
      setError(err instanceof Error ? err.message : 'Failed to load members');
    } finally {
      setLoading(false);
    }
  }, [graphId]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const handleInvite = async (email: string, role: MemberRole) => {
    // Find user by email using supabase client
    const { data: profiles, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('email', email);

    if (profileError || !profiles || profiles.length === 0) {
      throw new Error('User not found. They need to sign up first.');
    }

    const userId = profiles[0].id;
    
    // Add member
    const { error: addError } = await supabase
      .from('graph_members')
      .insert({ graph_id: graphId, user_id: userId, role });
    
    if (addError) throw addError;
    await fetchMembers();
  };

  const handleRoleChange = async (userId: string, newRole: MemberRole) => {
    try {
      const { error: updateError } = await supabase
        .from('graph_members')
        .update({ role: newRole })
        .eq('graph_id', graphId)
        .eq('user_id', userId);
      
      if (updateError) throw updateError;
      await fetchMembers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update role');
    }
  };

  const handleRemove = async (userId: string) => {
    if (!window.confirm('Are you sure you want to remove this member?')) {
      return;
    }

    try {
      const { error: deleteError } = await supabase
        .from('graph_members')
        .delete()
        .eq('graph_id', graphId)
        .eq('user_id', userId);
      
      if (deleteError) throw deleteError;
      await fetchMembers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove member');
    }
  };

  if (loading) {
    return (
      <div className="member-list">
        <div className="spinner-small"></div>
      </div>
    );
  }

  return (
    <div className="member-list">
      <div className="member-list-header">
        <h3>Members</h3>
        {isOwner && (
          <Button
            size="sm"
            onClick={() => setShowInviteModal(true)}
          >
            + Invite
          </Button>
        )}
      </div>

      {error && (
        <div className="error-message error-message-small">
          {error}
          <button onClick={() => { setError(null); fetchMembers(); }} style={{ marginLeft: '8px' }}>
            Retry
          </button>
        </div>
      )}

      <ul className="member-items">
        {members.map((member) => (
          <li key={member.id} className="member-item">
            <div className="member-info">
              <span className="member-email">
                {member.profiles.display_name || member.profiles.email}
              </span>
              {member.profiles.email === user?.email && (
                <span className="member-you">(you)</span>
              )}
            </div>
            
            <div className="member-actions">
              {isOwner && member.user_id !== user?.id ? (
                <>
                  <select
                    value={member.role}
                    onChange={(e) => handleRoleChange(member.user_id, e.target.value as MemberRole)}
                    className="role-select"
                  >
                    <option value="viewer">Viewer</option>
                    <option value="editor">Editor</option>
                    <option value="owner">Owner</option>
                  </select>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleRemove(member.user_id)}
                  >
                    Remove
                  </button>
                </>
              ) : (
                <RoleBadge role={member.role} />
              )}
            </div>
          </li>
        ))}
      </ul>

      <InviteMemberModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        onInvite={handleInvite}
      />
    </div>
  );
};
