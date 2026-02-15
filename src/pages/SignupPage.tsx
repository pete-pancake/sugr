import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../components/auth/AuthProvider';
import { SignupForm } from '../components/auth/SignupForm';

export const SignupPage: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner-large"></div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <SignupForm />;
};
