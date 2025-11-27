import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { projectsApi, defensesApi, usersApi } from '../lib/api';
import {
  Users,
  FolderOpen,
  Calendar,
  Award,
  Clock,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { Defense } from '../lib/supabase';

interface Stats {
  totalStudents: number;
  totalProjects: number;
  totalDefenses: number;
  pendingDefenses: number;
  completedDefenses: number;
  averageGrade: number;
}

export function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats>({
    totalStudents: 0,
    totalProjects: 0,
    totalDefenses: 0,
    pendingDefenses: 0,
    completedDefenses: 0,
    averageGrade: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, [user]);

  async function loadStats() {
    try {
      if (user?.role === 'admin') {
        const [studentsRes, projectsRes, defensesRes] = await Promise.all([
          usersApi.getAllUsers('etudiant'),
          projectsApi.getAllProjects(),
          defensesApi.getDefensesByStatus(),
        ]);

        const defenses = defensesRes.data as Defense[];
        const pending = defenses.filter((d: any) => d.status === 'en_attente' || d.status === 'programmee').length;
        const completed = defenses.filter((d: any) => d.status === 'validee').length;
        const grades = defenses
          .filter((d: any) => d.final_grade)
          .map((d: any) => d.final_grade);
        const avgGrade = grades.length > 0 ? grades.reduce((a: number, b: number) => a + b, 0) / grades.length : 0;

        setStats({
          totalStudents: studentsRes.data.length,
          totalProjects: projectsRes.data.length,
          totalDefenses: defenses.length,
          pendingDefenses: pending,
          completedDefenses: completed,
          averageGrade: avgGrade,
        });
      } else if (user?.role === 'student' || user?.role === 'etudiant') {
        const [projectsRes, defensesRes] = await Promise.all([
          projectsApi.getStudentProjects(user.id),
          defensesApi.getDefensesByStatus(),
        ]);

        const defenses = defensesRes.data as Defense[];
        const studentDefenses = defenses.filter((d: any) => 
          projectsRes.data.some((p: any) => p.id === d.project_id)
        );

        setStats({
          totalStudents: 0,
          totalProjects: projectsRes.data.length,
          totalDefenses: studentDefenses.length,
          pendingDefenses: studentDefenses.filter((d: any) => d.status === 'en_attente' || d.status === 'programmee').length,
          completedDefenses: studentDefenses.filter((d: any) => d.status === 'validee').length,
          averageGrade: studentDefenses[0]?.final_grade || 0,
        });
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-600">Chargement...</div>
      </div>
    );
  }

  const statCards = user?.role === 'admin' ? [
    { label: 'Étudiants', value: stats.totalStudents, icon: Users, color: 'bg-blue-500' },
    { label: 'Projets', value: stats.totalProjects, icon: FolderOpen, color: 'bg-green-500' },
    { label: 'Soutenances', value: stats.totalDefenses, icon: Calendar, color: 'bg-amber-500' },
    { label: 'En attente', value: stats.pendingDefenses, icon: Clock, color: 'bg-orange-500' },
    { label: 'Validées', value: stats.completedDefenses, icon: CheckCircle, color: 'bg-emerald-500' },
    { label: 'Note moyenne', value: stats.averageGrade.toFixed(2), icon: Award, color: 'bg-slate-700' },
  ] : [
    { label: 'Mes projets', value: stats.totalProjects, icon: FolderOpen, color: 'bg-green-500' },
    { label: 'Soutenances', value: stats.totalDefenses, icon: Calendar, color: 'bg-amber-500' },
    { label: 'En attente', value: stats.pendingDefenses, icon: Clock, color: 'bg-orange-500' },
    { label: 'Note finale', value: stats.averageGrade > 0 ? stats.averageGrade.toFixed(2) : 'N/A', icon: Award, color: 'bg-slate-700' },
  ];

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-slate-900">Tableau de bord</h2>
        <p className="text-slate-600 mt-2">
          {user?.role === 'admin' && 'Vue d\'ensemble de la gestion des soutenances'}
          {(user?.role === 'student' || user?.role === 'etudiant') && 'Suivez vos projets et soutenances'}
          {user?.role === 'encadreur' && 'Gérez vos projets encadrés'}
          {user?.role === 'jury' && 'Vos soutenances assignées'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {statCards.map((stat) => (
          <div
            key={stat.label}
            className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`${stat.color} p-3 rounded-lg`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
            </div>
            <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
            <p className="text-sm text-slate-600 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {(user?.role === 'student' || user?.role === 'etudiant') && stats.totalProjects === 0 && (
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-xl p-6 flex items-start gap-4">
          <AlertCircle className="w-6 h-6 text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-blue-900 mb-1">Commencez votre projet</h3>
            <p className="text-blue-700 text-sm">
              Vous n'avez pas encore de projet. Créez votre premier projet dans la section Projets.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
