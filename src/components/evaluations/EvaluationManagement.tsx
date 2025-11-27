import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { evaluationsApi, defensesApi } from '../../lib/api';
import { Defense, Evaluation } from '../../lib/supabase';
import { Star, MessageSquare } from 'lucide-react';

export function EvaluationManagement() {
  const { user } = useAuth();
  const [defenses, setDefenses] = useState<Defense[]>([]);
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDefenseId, setSelectedDefenseId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ grade: '', comment: '' });

  useEffect(() => {
    loadData();
  }, [user?.id]);

  async function loadData() {
    try {
      setLoading(true);
      const defensesRes = await defensesApi.getCompletedDefenses();
      setDefenses(defensesRes.data || []);

      if (selectedDefenseId) {
        const evaluationsRes = await evaluationsApi.getEvaluations(selectedDefenseId);
        setEvaluations(evaluationsRes.data || []);
      }
    } catch (err) {
      console.error('Erreur:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitEvaluation(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedDefenseId) return;

    try {
      await evaluationsApi.submitEvaluation({
        grade: parseFloat(formData.grade),
        comment: formData.comment || undefined,
        defense_id: selectedDefenseId,
        jury_id: user?.id || '',
        evaluated_at: new Date().toISOString(),
      });
      setFormData({ grade: '', comment: '' });
      setSelectedDefenseId(null);
      await loadData();
    } catch (err) {
      console.error('Erreur:', err);
      alert('Erreur lors de la soumission');
    }
  }

  if (loading) {
    return <div className="text-center py-8">Chargement des évaluations...</div>;
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-900 mb-6">Évaluations</h2>

      {user?.role === 'jury' && (
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Soumettre une évaluation</h3>
          <form onSubmit={handleSubmitEvaluation} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Soutenance</label>
                <select
                  value={selectedDefenseId || ''}
                  onChange={(e) => setSelectedDefenseId(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                >
                  <option value="">Sélectionner une soutenance</option>
                  {defenses.map((defense) => (
                    <option key={defense.id} value={defense.id}>
                      {defense.project?.title} - {defense.project?.student?.full_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Note (/20)</label>
                <input
                  type="number"
                  min="0"
                  max="20"
                  step="0.5"
                  value={formData.grade}
                  onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Commentaire</label>
                <textarea
                  value={formData.comment}
                  onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-slate-800 transition-colors"
              >
                Soumettre l'évaluation
              </button>
            </div>
          </form>
        </div>
      )}

      <div>
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Évaluations</h3>
        <div className="grid gap-4">
          {evaluations.map((evaluation) => (
            <div key={evaluation.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h4 className="font-semibold text-slate-900">
                    Jury: {evaluation.jury?.full_name}
                  </h4>
                  <p className="text-sm text-slate-600">
                    {new Date(evaluation.evaluated_at).toLocaleDateString('fr-FR')}
                  </p>
                </div>
                <div className="flex items-center gap-1 bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full">
                  <Star className="w-4 h-4 fill-current" />
                  <span className="font-semibold">{evaluation.grade}/20</span>
                </div>
              </div>

              {evaluation.comment && (
                <div className="mt-3 pt-3 border-t border-slate-200">
                  <div className="flex items-start gap-2">
                    <MessageSquare className="w-4 h-4 text-slate-500 mt-0.5" />
                    <p className="text-slate-700 text-sm">{evaluation.comment}</p>
                  </div>
                </div>
              )}
            </div>
          ))}

          {evaluations.length === 0 && (
            <div className="text-center py-12 text-slate-600">
              Aucune évaluation trouvée
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
