import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { usersApi } from '../../lib/api';
import { type AuthUser } from '../../lib/api';
import { Users, Lock, Mail } from 'lucide-react';

export function UserManagement() {
  const { user } = useAuth();
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUsers();
  }, [user?.id]);

  async function loadUsers() {
    try {
      setLoading(true);
      const response = await usersApi.getAllUsers();
      setUsers(response.data || []);
    } catch (err) {
      console.error('Erreur:', err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return <div className="text-center py-8">Chargement des utilisateurs...</div>;
  }

  if (user?.role !== 'admin') {
    return (
      <div className="text-center py-12">
        <Lock className="w-12 h-12 text-slate-400 mx-auto mb-4" />
        <p className="text-slate-600">Accès réservé aux administrateurs</p>
      </div>
    );
  }

  const groupedByRole = users.reduce((acc, u) => {
    if (!acc[u.role]) acc[u.role] = [];
    acc[u.role].push(u);
    return acc;
  }, {} as Record<string, AuthUser[]>);

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Users className="w-8 h-8 text-slate-900" />
        <h2 className="text-2xl font-bold text-slate-900">Gestion des utilisateurs</h2>
      </div>

      <div className="grid gap-6">
        {Object.entries(groupedByRole).map(([role, roleUsers]) => (
          <div key={role}>
            <h3 className="text-lg font-semibold text-slate-900 mb-3 capitalize">
              {role === 'etudiant' ? 'Étudiants' : role === 'encadreur' ? 'Encadreurs' : role === 'jury' ? 'Jury' : 'Administrateurs'} ({roleUsers.length})
            </h3>
            <div className="grid gap-3">
              {roleUsers.map((u) => (
                <div key={u.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h4 className="font-semibold text-slate-900">{u.first_name} {u.last_name}</h4>
                      <div className="flex items-center gap-2 text-sm text-slate-600 mt-1">
                        <Mail className="w-4 h-4" />
                        {u.email}
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      role === 'admin' ? 'bg-red-100 text-red-800' :
                      role === 'etudiant' ? 'bg-blue-100 text-blue-800' :
                      role === 'encadreur' ? 'bg-green-100 text-green-800' :
                      'bg-purple-100 text-purple-800'
                    }`}>
                      {role === 'etudiant' ? 'Étudiant' : role === 'encadreur' ? 'Encadreur' : role === 'jury' ? 'Jury' : 'Admin'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        {users.length === 0 && (
          <div className="text-center py-12 text-slate-600">
            Aucun utilisateur trouvé
          </div>
        )}
      </div>
    </div>
  );
}
