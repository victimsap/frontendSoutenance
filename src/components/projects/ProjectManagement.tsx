import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { projectsApi, usersApi } from '../../lib/api';
import { Project } from '../../lib/supabase';
import { Plus } from 'lucide-react';

export function ProjectManagement() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', domain: '', encadreur_id: '' });
  const [encadreurs, setEncadreurs] = useState<{ id: string; first_name?: string; last_name?: string }[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadProjects();
    loadEncadreurs();
  }, [user?.id]);

  async function loadProjects() {
    try {
      setLoading(true);
      const response = await projectsApi.getAllProjects();
      // Response is ApiListResponse<Project> with data property
      setProjects(response.data || []);
    } catch (err) {
      console.error('Erreur:', err);
    } finally {
      setLoading(false);
    }
  }

  async function loadEncadreurs() {
    try {
      const res = await usersApi.getEncadreurs();
      setEncadreurs(res.data || []);
    } catch (err) {
      console.error('Erreur chargement encadreurs', err);
    }
  }

  if (loading) {
    return <div className="text-center py-8">Chargement des projets...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-900">Gestion des projets</h2>
        {user?.role === 'etudiant' && (
          <div>
            <button
              onClick={() => setShowForm((s) => !s)}
              className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Nouveau projet
            </button>
          </div>
        )}
      </div>

      {showForm && user?.role === 'etudiant' && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Créer un projet</h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!user) return;
              setSubmitting(true);
              try {
                const payload = {
                  title: form.title,
                  description: form.description,
                  domain: form.domain,
                  student_id: user.id,
                  encadreur_id: form.encadreur_id || null,
                  status: 'draft',
                } as Omit<Project, 'id' | 'created_at' | 'updated_at'>;

                const res = await projectsApi.createProject(payload);
                if (res.error) throw res.error;
                // refresh list
                await loadProjects();
                setShowForm(false);
                setForm({ title: '', description: '', domain: '', encadreur_id: '' });
              } catch (err) {
                console.error('Erreur création projet', err);
                alert('Erreur lors de la création du projet');
              } finally {
                setSubmitting(false);
              }
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Titre</label>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                required
                rows={4}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Domaine</label>
              <input
                value={form.domain}
                onChange={(e) => setForm({ ...form, domain: e.target.value })}
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Encadreur (optionnel)</label>
              <select
                value={form.encadreur_id}
                onChange={(e) => setForm({ ...form, encadreur_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              >
                <option value="">-- Aucun --</option>
                {encadreurs.map((enc) => (
                  <option key={enc.id} value={enc.id}>{enc.first_name || ''} {enc.last_name || ''}</option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <button disabled={submitting} className="bg-slate-900 text-white px-4 py-2 rounded">
                {submitting ? 'En cours...' : 'Créer'}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border rounded">Annuler</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid gap-4">
        {projects.map((project) => (
          <div key={project.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">{project.title}</h3>
                <p className="text-sm text-slate-600 mt-1">{project.domain}</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                project.status === 'draft' ? 'bg-slate-100 text-slate-800' :
                project.status === 'submitted' ? 'bg-blue-100 text-blue-800' :
                project.status === 'validated' ? 'bg-green-100 text-green-800' :
                'bg-red-100 text-red-800'
              }`}>
                {project.status}
              </span>
            </div>

            <p className="text-slate-700 mb-4">{project.description}</p>

            <div className="flex items-center justify-between pt-4 border-t border-slate-200">
              <div className="text-sm text-slate-600">
                {project.student && (
                  <p>Étudiant: <span className="font-medium text-slate-900">{project.student.full_name}</span></p>
                )}
                {project.encadreur && (
                  <p>Encadreur: <span className="font-medium text-slate-900">{project.encadreur.full_name}</span></p>
                )}
              </div>
            </div>
          </div>
        ))}

        {projects.length === 0 && (
          <div className="text-center py-12 text-slate-600">
            Aucun projet pour le moment
          </div>
        )}
      </div>
    </div>
  );
}
