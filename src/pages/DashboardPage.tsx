import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../components/auth/AuthProvider';
import { Layout } from '../components/common/Layout';
import { GraphList } from '../components/dashboard/GraphList';

export const DashboardPage: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner-large"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Layout>
      <div className="dashboard">
        <div className="dashboard-content">
          <GraphList />
        </div>
      </div>
    </Layout>
  );
};
