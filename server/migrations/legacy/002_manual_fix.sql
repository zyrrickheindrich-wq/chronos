-- Fix manuel pour les problèmes de migration

-- D'abord, supprimer les contraintes problématiques
DROP TABLE IF EXISTS professor_availabilities CASCADE;
DROP TABLE IF EXISTS assignments CASCADE;
DROP TABLE IF EXISTS plannings CASCADE;
DROP TABLE IF EXISTS courses CASCADE;
DROP TABLE IF EXISTS rooms CASCADE;
DROP TABLE IF EXISTS professors CASCADE;

-- Recréer les tables avec les bons types
CREATE TABLE IF NOT EXISTS professors (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT,
  specialty TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  archived_at timestamptz,
  archived_by uuid REFERENCES users(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS rooms (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  equipment TEXT[],
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  archived_at timestamptz,
  archived_by uuid REFERENCES users(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS courses (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  program TEXT,
  study_level TEXT,
  required_room_type TEXT NOT NULL,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  archived_at timestamptz,
  archived_by uuid REFERENCES users(id) ON DELETE RESTRICT
);

CREATE TYPE planning_status AS ENUM ('PLANNED', 'CANCELLED', 'TO_FIX');

CREATE TABLE IF NOT EXISTS plannings (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
  room_id uuid NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
  date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  status planning_status NOT NULL DEFAULT 'PLANNED',
  created_at timestamptz NOT NULL DEFAULT NOW(),
  created_by uuid REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT plannings_time_check CHECK (start_time < end_time)
);

CREATE TABLE IF NOT EXISTS assignments (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  planning_id uuid NOT NULL UNIQUE REFERENCES plannings(id) ON DELETE RESTRICT,
  professor_id uuid NOT NULL REFERENCES professors(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  created_by uuid REFERENCES users(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS professor_availabilities (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  professor_id uuid NOT NULL REFERENCES professors(id) ON DELETE RESTRICT,
  date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  CONSTRAINT professor_availabilities_time_check CHECK (start_time < end_time)
);

-- Créer les indexes
CREATE INDEX IF NOT EXISTS idx_plannings_date_room ON plannings(date, room_id);
CREATE INDEX IF NOT EXISTS idx_assignments_prof ON assignments(professor_id);

-- Recréer les utilisateurs de base
INSERT INTO users (username, email, role, password_hash, first_name, last_name)
VALUES
  ('admin', 'admin@collegecite.ca', 'admin', 'TEMP', 'Admin', 'Système'),
  ('professeur', 'prof@collegecite.ca', 'ra', 'TEMP', 'Jean', 'Professeur')
ON CONFLICT DO NOTHING;
