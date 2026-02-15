import React from 'react';
import type { MemberRole } from '../../types/database';

interface RoleBadgeProps {
  role: MemberRole;
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({ role }) => {
  const roleClasses: Record<MemberRole, string> = {
    owner: 'role-badge role-owner',
    editor: 'role-badge role-editor',
    viewer: 'role-badge role-viewer',
  };

  return (
    <span className={roleClasses[role]}>
      {role}
    </span>
  );
};
