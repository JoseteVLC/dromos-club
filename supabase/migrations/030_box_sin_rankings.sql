-- Modo «Sin rankings»: resultados, feed, medallas y premios, pero sin clasificación de WODs ni ranking de puntos
alter table public.boxes add column if not exists rankings boolean not null default true;
comment on column public.boxes.rankings is 'false = modo «Sin rankings» (sin clasificación ordenada en los WODs ni ranking de puntos/constancia; sin medallas de podio)';
