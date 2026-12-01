-- Quien te sigue puede verse a sí mismo como seguido: necesario para el aviso «nuevo seguidor» de la campanita.
drop policy if exists follows_select_followee on public.follows;
create policy follows_select_followee on public.follows for select to authenticated
  using (followee_id = (select auth.uid()));
