-- Pastikan admin dapat INSERT, UPDATE, dan DELETE pada tabel destinations (termasuk WITH CHECK).
drop policy if exists "admin all" on destinations;
create policy "admin all" on destinations
  for all
  using (is_admin())
  with check (is_admin());
