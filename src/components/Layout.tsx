import { ReactNode } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  LogOut,
  LayoutDashboard,
  FolderOpen,
  Calendar,
  Users,
  FileText,
  Star
} from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { user, signOut } = useAuth();

  const navigation = [
    { name: 'Tableau de bord', icon: LayoutDashboard, href: '#dashboard' },
    { name: 'Projets', icon: FolderOpen, href: '#projects', roles: ['admin', 'student', 'etudiant', 'encadreur'] },
    { name: 'Soutenances', icon: Calendar, href: '#defenses', roles: ['admin', 'jury', 'encadreur', 'student', 'etudiant'] },
    { name: 'Évaluations', icon: Star, href: '#evaluations', roles: ['jury', 'admin'] },
    { name: 'Rapports', icon: FileText, href: '#reports', roles: ['admin', 'student', 'etudiant', 'encadreur', 'jury'] },
    { name: 'Utilisateurs', icon: Users, href: '#users', roles: ['admin'] },
  ];

  const filteredNav = navigation.filter(
    item => !item.roles || item.roles.includes(user?.role || '')
  );

  const roleLabels: { [key: string]: string } = {
    admin: 'Administrateur',
    student: 'Étudiant',
    etudiant: 'Étudiant',
    encadreur: 'Encadreur',
    jury: 'Jury',
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-slate-900">
                Gestion des Soutenances
              </h1>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm font-medium text-slate-900">{user?.first_name} {user?.last_name}</p>
                <p className="text-xs text-slate-600">
                  {user?.role && roleLabels[user.role]}
                </p>
              </div>
              <button
                onClick={() => signOut()}
                className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                title="Déconnexion"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="flex">
        <aside className="w-64 bg-white border-r border-slate-200 min-h-[calc(100vh-4rem)] sticky top-16">
          <nav className="p-4 space-y-1">
            {filteredNav.map((item) => (
              <a
                key={item.name}
                href={item.href}
                className="flex items-center gap-3 px-4 py-3 text-slate-700 hover:bg-slate-100 hover:text-slate-900 rounded-lg transition-colors"
              >
                <item.icon className="w-5 h-5" />
                <span className="font-medium">{item.name}</span>
              </a>
            ))}
          </nav>
        </aside>

        <main className="flex-1 p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
