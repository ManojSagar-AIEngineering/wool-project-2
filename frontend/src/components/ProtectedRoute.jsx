import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader } from 'lucide-react';

const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-gray-900">
                <Loader className="w-10 h-10 text-orange-500 animate-spin" />
            </div>
        );
    }

    // Not logged in -> Redirect to login page
    if (!user) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    // Logged in, but wrong role -> Redirect to unauthorized or their respective dashboard
    if (allowedRoles && !allowedRoles.includes(user.role)) {
        if (user.role === 'admin') return <Navigate to="/admin" replace />;
        if (user.role === 'producer') return <Navigate to="/producer" replace />;
        return <Navigate to="/marketplace" replace />;
    }

    return children;
};

export default ProtectedRoute;
