
create policy "Profile and portfolio files are viewable"
  on storage.objects for select to anon, authenticated
  using (bucket_id in ('avatars', 'portfolio'));

create policy "Users upload to own folder"
  on storage.objects for insert to authenticated
  with check (bucket_id in ('avatars', 'portfolio') and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users update own files"
  on storage.objects for update to authenticated
  using (bucket_id in ('avatars', 'portfolio') and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users delete own files"
  on storage.objects for delete to authenticated
  using (bucket_id in ('avatars', 'portfolio') and (storage.foldername(name))[1] = auth.uid()::text);
