-- Atletas master (40+): lo marca cada atleta en su perfil; da acceso a la clasificación «Master» (además de Élite y RX)
alter table public.profiles add column if not exists is_master boolean not null default false;
grant select (is_master), update (is_master) on public.profiles to authenticated;
