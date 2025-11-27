import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { defensesApi } from '../../lib/api';
import { Defense } from '../../lib/supabase';
import { Calendar, Clock, MapPin } from 'lucide-react';

export function DefenseManagement() {
  const { user } = useAuth();
  const [defenses, setDefenses] = useState<Defense[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDefenses();
  }, [user?.id]);

  async function loadDefenses() {
    try {
      setLoading(true);
      const response = await defensesApi.getScheduledDefenses();
      setDefenses(response.data || []);
    } catch (err) {
      console.error('Erreur:', err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return <div className="text-center py-8">Chargement des soutenances...</div>;
  }

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      'en_attente': 'En attente',
      'programmee': 'Programmée',
      'realisee': 'Réalisée',
      'validee': 'Validée',
    };
    return labels[status] || status;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'en_attente': return 'bg-slate-100 text-slate-800';
      case 'programmee': return 'bg-blue-100 text-blue-800';
      case 'realisee': return 'bg-orange-100 text-orange-800';
      case 'validee': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-900 mb-6">Soutenances</h2>

      <div className="grid gap-4">
        {defenses.map((defense) => (
          <div key={defense.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {defense.project?.title || 'Projet non chargé'}
                </h3>
                <p className="text-sm text-slate-600 mt-1">
                  Étudiant: {defense.project?.student?.full_name}
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(defense.status)}`}>
                {getStatusLabel(defense.status)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="flex items-center gap-2 text-slate-700">
                <Calendar className="w-4 h-4 text-slate-500" />
                <span className="text-sm">{new Date(defense.defense_date).toLocaleDateString('fr-FR')}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <Clock className="w-4 h-4 text-slate-500" />
                <span className="text-sm">{defense.defense_time}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <MapPin className="w-4 h-4 text-slate-500" />
                <span className="text-sm">{defense.room}</span>
              </div>
            </div>

            {defense.final_grade && (
              <div className="text-sm text-slate-600 pt-4 border-t border-slate-200">
                Note finale: <span className="font-semibold text-slate-900">{defense.final_grade}/20</span>
              </div>
            )}
          </div>
        ))}

        {defenses.length === 0 && (
          <div className="text-center py-12 text-slate-600">
            Aucune soutenance programmée
          </div>
        )}
      </div>
    </div>
  );
}
