import { Navigate, useLocation } from 'react-router-dom';
import { useAdminAuth } from '../context/useAdminAuth';

export default function AdminProtectedRoute({ children, requiredPermission }) {
  const { admin, isAuthenticated, loading, hasPermission } = useAdminAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 text-sm font-medium">Authenticating Admin Session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredPermission && !hasPermission(requiredPermission)) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6">
        <div className="bg-slate-100 border border-red-500/30 p-8 rounded-2xl max-w-md text-center">
          <div className="w-14 h-14 bg-red-500/20 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">
            ⚠️
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">Access Restricted</h2>
          <p className="text-slate-500 text-sm mb-6">
            Your admin role doesn't have access to this section.
          </p>
          <button
            onClick={() => window.history.back()}
            className="px-5 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-900 text-sm font-semibold rounded-xl transition"
          >
            Return to Safety
          </button>
        </div>
      </div>
    );
  }

  return children;
}
