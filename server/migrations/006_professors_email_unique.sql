-- Empêche deux professeurs actifs ou archivés de partager le même email.
-- NULL reste autorisé plusieurs fois (email optionnel) : un index unique partiel
-- n'applique la contrainte que sur les emails non vides.
create unique index if not exists professors_email_unique_idx
  on professors (email)
  where email is not null;
