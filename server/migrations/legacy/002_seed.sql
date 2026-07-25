begin;

-- Ensure base users exist (password_hash is assumed already hashed by migrate.ts post-step)
insert into users (email, role, password_hash, first_name, last_name)
values
  ('admin@collegecite.ca', 'admin', 'TEMP', 'Admin', 'Système'),
  ('ra@collegecite.ca', 'ra', 'TEMP', 'Responsable', 'Pédagogique')
on conflict (email) do nothing;

-- Keep users, refresh functional data
delete from assignments;
delete from plannings;
delete from professor_availability;
delete from professors;
delete from rooms;
delete from courses;

with
u as (
  select
    (select id from users where email = 'admin@collegecite.ca' limit 1) as admin_id,
    (select id from users where email = 'ra@collegecite.ca' limit 1) as ra_id
),
ins_courses as (
  insert into courses (name, code, duration_minutes, required_room_type, program, study_level, archived_by)
  select
    'Cours ' || gs as name,
    'C' || lpad(gs::text, 3, '0') as code,
    (case when gs % 3 = 0 then 180 when gs % 3 = 1 then 120 else 90 end) as duration_minutes,
    (case when gs % 2 = 0 then 'classe' else 'labo' end) as required_room_type,
    (case when gs % 2 = 0 then 'Informatique' else 'Sciences' end) as program,
    (case when gs % 3 = 0 then '3' when gs % 3 = 1 then '2' else '1' end) as study_level,
    (select admin_id from u) as archived_by
  from generate_series(1, 12) as gs
  returning id, required_room_type
),
ins_rooms as (
  insert into rooms (name, type, capacity, archived_by)
  select
    'Salle ' || lpad(gs::text, 3, '0') as name,
    (case when gs % 2 = 0 then 'classe' else 'labo' end) as type,
    (case when gs % 3 = 0 then 40 when gs % 3 = 1 then 30 else 24 end) as capacity,
    (select admin_id from u) as archived_by
  from generate_series(1, 10) as gs
  returning id, type
),
ins_professors as (
  insert into professors (first_name, last_name, email, specialty, archived_by)
  select
    (case (gs % 10)
      when 0 then 'Jean'
      when 1 then 'Marie'
      when 2 then 'Lucas'
      when 3 then 'Sofia'
      when 4 then 'Nadia'
      when 5 then 'Omar'
      when 6 then 'Alice'
      when 7 then 'Mehdi'
      when 8 then 'Chloé'
      else 'Karim'
    end) as first_name,
    'Prof' || lpad(gs::text, 3, '0') as last_name,
    'prof' || lpad(gs::text, 3, '0') || '@collegecite.ca' as email,
    (case when gs % 2 = 0 then 'Informatique' else 'Sciences' end) as specialty,
    (select admin_id from u) as archived_by
  from generate_series(1, 20) as gs
  returning id
),
ins_avail as (
  insert into professor_availability (professor_id, day_date, start_time, end_time)
  select
    p.id,
    (current_date + d.gs) as day_date,
    time '09:00',
    time '17:00'
  from ins_professors p
  cross join generate_series(0, 13) as d(gs)
  returning id
),
-- Generate 14 days * 4 time slots * 6 rooms = 336 plannings
slot as (
  select
    d.gs as day_offset,
    s.gs as slot_idx,
    (case s.gs
      when 0 then time '09:00'
      when 1 then time '11:00'
      when 2 then time '13:00'
      else time '15:00'
    end) as start_time,
    (case s.gs
      when 0 then time '11:00'
      when 1 then time '13:00'
      when 2 then time '15:00'
      else time '17:00'
    end) as end_time
  from generate_series(0, 13) as d(gs)
  cross join generate_series(0, 3) as s(gs)
),
rooms_pick as (
  select id, type, row_number() over (order by id) as rn
  from ins_rooms
  order by rn
  limit 6
),
course_pick as (
  select id, required_room_type, row_number() over (order by id) as rn
  from ins_courses
),
ins_plannings as (
  insert into plannings (course_id, room_id, day_date, start_time, end_time, status, created_by)
  select
    c.id as course_id,
    r.id as room_id,
    (current_date + sl.day_offset) as day_date,
    sl.start_time,
    sl.end_time,
    'PLANNED' as status,
    (select ra_id from u) as created_by
  from slot sl
  join rooms_pick r on true
  join course_pick c
    on c.required_room_type = r.type
   and ((sl.day_offset * 10 + sl.slot_idx + r.rn) % 6) = (c.rn % 6)
  returning id
),
prof_pick as (
  select id, row_number() over (order by id) as rn
  from ins_professors
),
pl_pick as (
  select id, row_number() over (order by id) as rn
  from ins_plannings
)
insert into assignments (planning_id, professor_id, created_by)
select
  pl.id as planning_id,
  p.id as professor_id,
  (select ra_id from u) as created_by
from pl_pick pl
join prof_pick p
  on (pl.rn % 20) = (p.rn % 20)
where pl.rn % 3 <> 0; -- ~66% des planifications ont un prof

commit;
