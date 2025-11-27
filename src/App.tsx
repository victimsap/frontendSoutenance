import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Login } from './components/Login';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { UserManagement } from './components/admin/UserManagement';
import { ProjectManagement } from './components/projects/ProjectManagement';
import { ReportManagement } from './components/reports/ReportManagement';
import { DefenseManagement } from './components/defenses/DefenseManagement';
import { EvaluationManagement } from './components/evaluations/EvaluationManagement';

function AppContent() {
  const { user, loading } = useAuth();
  const [currentHash, setCurrentHash] = useState<string>(window.location.hash.slice(1) || 'dashboard');

  // Listen for hash changes so the view updates when links change the URL hash
  useEffect(() => {
    const onHashChange = () => setCurrentHash(window.location.hash.slice(1) || 'dashboard');
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-600">Chargement...</div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  const renderView = () => {
    const hash = currentHash || 'dashboard';

    switch (hash) {
      case 'dashboard':
        return <Dashboard />;
      case 'users':
        return user.role === 'admin' ? <UserManagement /> : <Dashboard />;
      case 'projects':
        return <ProjectManagement />;
      case 'reports':
        return <ReportManagement />;
      case 'defenses':
        return <DefenseManagement />;
      case 'evaluations':
        return <EvaluationManagement />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <Layout>
      {renderView()}
    </Layout>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
