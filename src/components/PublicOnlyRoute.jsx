import React, { useContext } from 'react';
import HardRedirect from './HardRedirect';
import { AuthContext } from '../context/AuthContext';

const PublicOnlyRoute = ({ children }) => {
  const { token, loading } = useContext(AuthContext);

  if (loading) return null;

  // If already logged in, redirect them directly to the dashboard
  if (token) {
    return <HardRedirect to="/dashboard" />;
  }

  return children;
};

export default PublicOnlyRoute;
