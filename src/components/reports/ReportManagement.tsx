import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { reportsApi, projectsApi } from '../../lib/api';
import { Report, Project } from '../../lib/supabase';
import { Upload, FileText, Download } from 'lucide-react';

export function ReportManagement() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadData();
  }, [user?.id]);

  async function loadData() {
    try {
      setLoading(true);
      setError(null);
      const projectsRes = await projectsApi.getAllProjects();
      const loadedProjects = projectsRes.data || [];
      setProjects(loadedProjects);

      // If there are projects, fetch reports for each and aggregate
      if (loadedProjects.length > 0) {
        const reportsResponses = await Promise.all(
          loadedProjects.map((p) => reportsApi.getSujetReports(p.id))
        );

        const aggregated: Report[] = [];
        for (const r of reportsResponses) {
          if (r.error) {
            // keep going but record error
            setError('Erreur lors du chargement des rapports');
            console.error('reportsApi error', r.error);
          }
          aggregated.push(...(r.data || []));
        }
        setReports(aggregated);
      } else {
        setReports([]);
      }
    } catch (err) {
      console.error('Erreur:', err);
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setLoading(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>, projectId: string) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      // reportsApi.uploadReport expects (sujetId, file)
      await reportsApi.uploadReport(projectId, file);
      await loadData();
    } catch (err) {
      console.error('Erreur:', err);
      alert('Erreur lors du téléchargement');
    } finally {
      setUploading(false);
    }
  }

  if (loading) {
    return <div className="text-center py-8">Chargement des rapports...</div>;
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <div className="text-red-600 mb-4">{error}</div>
        <button onClick={loadData} className="px-4 py-2 bg-slate-900 text-white rounded">Réessayer</button>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-900 mb-6">Rapports</h2>

      {user?.role === 'etudiant' && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Télécharger un rapport</h3>
          <div className="grid gap-4">
            {projects.map((project) => (
              <div key={project.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="font-semibold text-slate-900">{project.title}</h4>
                    <p className="text-sm text-slate-600">{project.domain}</p>
                  </div>
                  <label className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-slate-800 cursor-pointer">
                    <Upload className="w-4 h-4" />
                    <span>Télécharger</span>
                    <input
                      type="file"
                      onChange={(e) => handleFileUpload(e, project.id)}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Rapports soumis</h3>
        <div className="grid gap-4">
          {reports.map((report) => {
            const project = projects.find(p => p.id === report.project_id);
            return (
              <div key={report.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-slate-400" />
                    <div>
                      <h4 className="font-semibold text-slate-900">{report.file_name}</h4>
                      <p className="text-sm text-slate-600">
                        {project?.title} • v{report.version} • {new Date(report.submitted_at).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                  </div>
                  <a
                    href={`${import.meta.env.VITE_API_URL}${report.file_url}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 text-slate-900 hover:text-slate-700"
                  >
                    <Download className="w-4 h-4" />
                    Télécharger
                  </a>
                </div>
              </div>
            );
          })}

          {reports.length === 0 && (
            <div className="text-center py-12 text-slate-600">
              Aucun rapport trouvé
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
