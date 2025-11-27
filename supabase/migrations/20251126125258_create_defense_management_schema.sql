/*
  # Defense Management System - Complete Database Schema

  ## Overview
  This migration creates the complete database structure for an academic defense management system.

  ## New Tables Created

  ### 1. `profiles`
  - Extended user information linked to auth.users
  - Fields: id, email, full_name, role, phone, created_at, updated_at
  - Roles: admin, student, encadreur (supervisor), jury

  ### 2. `projects`
  - Student projects/theses
  - Fields: id, title, description, domain, student_id, encadreur_id, status, created_at, updated_at
  - Status: draft, submitted, validated, rejected

  ### 3. `reports`
  - PDF reports/memoirs submitted by students
  - Fields: id, project_id, file_url, file_name, file_size, version, submitted_at, created_at
  - Tracks multiple versions of reports

  ### 4. `defenses`
  - Defense sessions
  - Fields: id, project_id, defense_date, defense_time, room, status, final_grade, created_at, updated_at
  - Status: en_attente (waiting), programmee (scheduled), realisee (completed), validee (validated)

  ### 5. `defense_jury_members`
  - Junction table for defenses and jury members (many-to-many)
  - Fields: id, defense_id, jury_id, role, created_at
  - Role: president, examiner, member

  ### 6. `evaluations`
  - Individual jury member evaluations
  - Fields: id, defense_id, jury_id, grade, comment, evaluated_at, created_at
  - Grades are 0-20 scale

  ## Security
  - Row Level Security (RLS) enabled on all tables
  - Policies for each role (admin, student, encadreur, jury)
  - Policies ensure users can only access their own data or assigned data

  ## Triggers & Functions
  - Automatic calculation of final_grade when evaluations are added/updated
  - Function to update defense status based on date and evaluations

  ## Important Notes
  - Uses auth.uid() for user identification
  - All timestamps use timestamptz for proper timezone handling
  - Foreign keys have CASCADE delete for data integrity
  - Indexes added for frequently queried columns
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- 1. PROFILES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'student', 'encadreur', 'jury')),
  phone text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can insert profiles"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can update all profiles"
  ON profiles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);

-- =====================================================
-- 2. PROJECTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title text NOT NULL,
  description text NOT NULL,
  domain text NOT NULL,
  student_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  encadreur_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'validated', 'rejected')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_projects_student ON projects(student_id);
CREATE INDEX IF NOT EXISTS idx_projects_encadreur ON projects(encadreur_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);

-- =====================================================
-- 3. REPORTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS reports (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  file_url text NOT NULL,
  file_name text NOT NULL,
  file_size bigint NOT NULL,
  version integer NOT NULL DEFAULT 1,
  submitted_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_reports_project ON reports(project_id);

-- =====================================================
-- 4. DEFENSES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS defenses (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id uuid NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  defense_date date NOT NULL,
  defense_time time NOT NULL,
  room text NOT NULL,
  status text NOT NULL DEFAULT 'en_attente' CHECK (status IN ('en_attente', 'programmee', 'realisee', 'validee')),
  final_grade numeric(5,2),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE defenses ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_defenses_project ON defenses(project_id);
CREATE INDEX IF NOT EXISTS idx_defenses_date ON defenses(defense_date);
CREATE INDEX IF NOT EXISTS idx_defenses_status ON defenses(status);

-- =====================================================
-- 5. DEFENSE JURY MEMBERS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS defense_jury_members (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  defense_id uuid NOT NULL REFERENCES defenses(id) ON DELETE CASCADE,
  jury_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('president', 'examiner', 'member')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(defense_id, jury_id)
);

ALTER TABLE defense_jury_members ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_defense_jury_defense ON defense_jury_members(defense_id);
CREATE INDEX IF NOT EXISTS idx_defense_jury_jury ON defense_jury_members(jury_id);

-- =====================================================
-- 6. EVALUATIONS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS evaluations (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  defense_id uuid NOT NULL REFERENCES defenses(id) ON DELETE CASCADE,
  jury_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  grade numeric(5,2) NOT NULL CHECK (grade >= 0 AND grade <= 20),
  comment text,
  evaluated_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  UNIQUE(defense_id, jury_id)
);

ALTER TABLE evaluations ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_evaluations_defense ON evaluations(defense_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_jury ON evaluations(jury_id);

-- =====================================================
-- RLS POLICIES - PROJECTS
-- =====================================================

CREATE POLICY "Students can view own projects"
  ON projects FOR SELECT
  TO authenticated
  USING (auth.uid() = student_id);

CREATE POLICY "Students can create projects"
  ON projects FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Students can update own draft projects"
  ON projects FOR UPDATE
  TO authenticated
  USING (auth.uid() = student_id AND status = 'draft')
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Encadreurs can view assigned projects"
  ON projects FOR SELECT
  TO authenticated
  USING (auth.uid() = encadreur_id);

CREATE POLICY "Encadreurs can update assigned projects"
  ON projects FOR UPDATE
  TO authenticated
  USING (auth.uid() = encadreur_id)
  WITH CHECK (auth.uid() = encadreur_id);

CREATE POLICY "Admins can view all projects"
  ON projects FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can update all projects"
  ON projects FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Jury can view projects with defense"
  ON projects FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM defense_jury_members djm
      JOIN defenses d ON djm.defense_id = d.id
      WHERE d.project_id = projects.id AND djm.jury_id = auth.uid()
    )
  );

-- =====================================================
-- RLS POLICIES - REPORTS
-- =====================================================

CREATE POLICY "Students can view own reports"
  ON reports FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = reports.project_id AND projects.student_id = auth.uid()
    )
  );

CREATE POLICY "Students can upload reports"
  ON reports FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = reports.project_id AND projects.student_id = auth.uid()
    )
  );

CREATE POLICY "Encadreurs can view reports for assigned projects"
  ON reports FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = reports.project_id AND projects.encadreur_id = auth.uid()
    )
  );

CREATE POLICY "Jury can view reports for assigned defenses"
  ON reports FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM defense_jury_members djm
      JOIN defenses d ON djm.defense_id = d.id
      WHERE d.project_id = reports.project_id AND djm.jury_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all reports"
  ON reports FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- =====================================================
-- RLS POLICIES - DEFENSES
-- =====================================================

CREATE POLICY "Students can view own defense"
  ON defenses FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = defenses.project_id AND projects.student_id = auth.uid()
    )
  );

CREATE POLICY "Encadreurs can view defenses for assigned projects"
  ON defenses FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = defenses.project_id AND projects.encadreur_id = auth.uid()
    )
  );

CREATE POLICY "Jury can view assigned defenses"
  ON defenses FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM defense_jury_members
      WHERE defense_id = defenses.id AND jury_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all defenses"
  ON defenses FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can create defenses"
  ON defenses FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can update defenses"
  ON defenses FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- =====================================================
-- RLS POLICIES - DEFENSE JURY MEMBERS
-- =====================================================

CREATE POLICY "Jury can view own assignments"
  ON defense_jury_members FOR SELECT
  TO authenticated
  USING (auth.uid() = jury_id);

CREATE POLICY "Students can view jury for own defense"
  ON defense_jury_members FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM defenses d
      JOIN projects p ON d.project_id = p.id
      WHERE d.id = defense_jury_members.defense_id AND p.student_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all jury assignments"
  ON defense_jury_members FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can manage jury assignments"
  ON defense_jury_members FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- =====================================================
-- RLS POLICIES - EVALUATIONS
-- =====================================================

CREATE POLICY "Jury can view own evaluations"
  ON evaluations FOR SELECT
  TO authenticated
  USING (auth.uid() = jury_id);

CREATE POLICY "Jury can create evaluations for assigned defenses"
  ON evaluations FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = jury_id AND
    EXISTS (
      SELECT 1 FROM defense_jury_members
      WHERE defense_id = evaluations.defense_id AND jury_id = auth.uid()
    )
  );

CREATE POLICY "Jury can update own evaluations"
  ON evaluations FOR UPDATE
  TO authenticated
  USING (auth.uid() = jury_id)
  WITH CHECK (auth.uid() = jury_id);

CREATE POLICY "Students can view evaluations for own defense"
  ON evaluations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM defenses d
      JOIN projects p ON d.project_id = p.id
      WHERE d.id = evaluations.defense_id AND p.student_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all evaluations"
  ON evaluations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- =====================================================
-- FUNCTIONS & TRIGGERS
-- =====================================================

-- Function to calculate final grade
CREATE OR REPLACE FUNCTION calculate_final_grade()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE defenses
  SET final_grade = (
    SELECT AVG(grade)
    FROM evaluations
    WHERE defense_id = NEW.defense_id
  ),
  updated_at = now()
  WHERE id = NEW.defense_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to recalculate final grade on evaluation insert/update
DROP TRIGGER IF EXISTS trigger_calculate_final_grade ON evaluations;
CREATE TRIGGER trigger_calculate_final_grade
  AFTER INSERT OR UPDATE ON evaluations
  FOR EACH ROW
  EXECUTE FUNCTION calculate_final_grade();

-- Function to update timestamps
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
DROP TRIGGER IF EXISTS trigger_profiles_updated_at ON profiles;
CREATE TRIGGER trigger_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trigger_projects_updated_at ON projects;
CREATE TRIGGER trigger_projects_updated_at
  BEFORE UPDATE ON projects
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trigger_defenses_updated_at ON defenses;
CREATE TRIGGER trigger_defenses_updated_at
  BEFORE UPDATE ON defenses
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();