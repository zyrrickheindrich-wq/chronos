create table if not exists users (
  id bigserial primary key,
  email text not null unique,
  role text not null check (role in ('admin', 'ra')),
  password_hash text not null,
  first_name text,
  last_name text,
  created_at timestamptz not null default now(),
  is_archived boolean not null default false,
  archived_at timestamptz,
  archived_by bigint references users(id) on delete restrict
);

create table if not exists courses (
  id bigserial primary key,
  name text not null,
  code text not null unique,
  duration_minutes integer not null check (duration_minutes > 0),
  required_room_type text not null,
  program text,
  study_level text,
  is_archived boolean not null default false,
  archived_at timestamptz,
  archived_by bigint references users(id) on delete restrict
);

create table if not exists rooms (
  id bigserial primary key,
  name text not null unique,
  type text not null,
  capacity integer not null check (capacity > 0),
  is_archived boolean not null default false,
  archived_at timestamptz,
  archived_by bigint references users(id) on delete restrict
);

create table if not exists professors (
  id bigserial primary key,
  first_name text not null,
  last_name text not null,
  email text,
  specialty text,
  is_archived boolean not null default false,
  archived_at timestamptz,
  archived_by bigint references users(id) on delete restrict
);

create table if not exists professor_availability (
  id bigserial primary key,
  professor_id bigint not null references professors(id) on delete restrict,
  day_date date not null,
  start_time time not null,
  end_time time not null,
  constraint professor_availability_time_check check (start_time < end_time)
);

create table if not exists plannings (
  id bigserial primary key,
  course_id bigint not null references courses(id) on delete restrict,
  room_id bigint not null references rooms(id) on delete restrict,
  day_date date not null,
  start_time time not null,
  end_time time not null,
  status text not null check (status in ('PLANNED', 'CANCELLED', 'TO_FIX')),
  created_at timestamptz not null default now(),
  created_by bigint references users(id) on delete restrict,
  constraint plannings_time_check check (start_time < end_time)
);

create table if not exists assignments (
  id bigserial primary key,
  planning_id bigint not null unique references plannings(id) on delete restrict,
  professor_id bigint not null references professors(id) on delete restrict,
  created_at timestamptz not null default now(),
  created_by bigint references users(id) on delete restrict
);

create index if not exists idx_plannings_day_date_room on plannings(day_date, room_id);
create index if not exists idx_assignments_prof on assignments(professor_id);

 insert into users (email, role, password_hash, first_name, last_name)
values
  ('admin@collegecite.ca', 'admin', 'TEMP', 'Admin', 'Système'),
  ('prof@collegecite.ca', 'ra', 'TEMP', 'Jean', 'Professeur')
on conflict do nothing;
