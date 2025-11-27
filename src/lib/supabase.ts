import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type UserRole = 'admin' | 'student' | 'etudiant' | 'encadreur' | 'jury';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  phone?: string;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  domain: string;
  student_id: string;
  encadreur_id?: string;
  status: 'draft' | 'submitted' | 'validated' | 'rejected';
  created_at: string;
  updated_at: string;
  student?: Profile;
  encadreur?: Profile;
}

export interface Report {
  id: string;
  project_id: string;
  file_url: string;
  file_name: string;
  file_size: number;
  version: number;
  submitted_at: string;
  created_at: string;
}

export interface Defense {
  id: string;
  project_id: string;
  defense_date: string;
  defense_time: string;
  room: string;
  status: 'en_attente' | 'programmee' | 'realisee' | 'validee';
  final_grade?: number;
  created_at: string;
  updated_at: string;
  project?: Project;
}

export interface DefenseJuryMember {
  id: string;
  defense_id: string;
  jury_id: string;
  role: 'president' | 'examiner' | 'member';
  created_at: string;
  jury?: Profile;
}

export interface Evaluation {
  id: string;
  defense_id: string;
  jury_id: string;
  grade: number;
  comment?: string;
  evaluated_at: string;
  created_at: string;
  jury?: Profile;
}
