-- Ensure professors.specialty is always present and non-empty.

update professors
set specialty = 'Non spécifiée'
where specialty is null
   or btrim(specialty) = '';

alter table professors
  alter column specialty set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'professors_specialty_not_empty'
  ) then
    alter table professors
      add constraint professors_specialty_not_empty check (btrim(specialty) <> '');
  end if;
end $$;
