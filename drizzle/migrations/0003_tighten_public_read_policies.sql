
drop policy "Gigs are public" on public.gigs;
create policy "Open gigs are public; owners, applicants, admins see the rest" on public.gigs
  for select to anon, authenticated
  using (
    status = 'open'
    or client_id = auth.uid()
    or public.has_role(auth.uid(), 'admin')
    or exists (select 1 from public.applications a where a.gig_id = gigs.id and a.student_id = auth.uid())
  );

drop policy "Profiles are public" on public.profiles;
create policy "Active profiles are public; self and admins see all" on public.profiles
  for select to anon, authenticated
  using (not is_suspended or id = auth.uid() or public.has_role(auth.uid(), 'admin'));

drop policy "Portfolios are public" on public.portfolios;
create policy "Portfolios of active students are public" on public.portfolios
  for select to anon, authenticated
  using (student_id = auth.uid() or public.has_role(auth.uid(), 'admin') or not public.is_suspended(student_id));

drop policy "Reviews are public" on public.reviews;
create policy "Reviews of active students are public" on public.reviews
  for select to anon, authenticated
  using (student_id = auth.uid() or reviewer_id = auth.uid() or public.has_role(auth.uid(), 'admin') or not public.is_suspended(student_id));

drop policy "Profile and portfolio files are viewable" on storage.objects;
create policy "Owners, admins and viewers of active profiles read files" on storage.objects
  for select to anon, authenticated
  using (
    bucket_id in ('avatars', 'portfolio')
    and (
      (storage.foldername(name))[1] = (select auth.uid()::text)
      or public.has_role(auth.uid(), 'admin')
      or exists (
        select 1 from public.profiles p
        where p.id::text = (storage.foldername(name))[1] and not p.is_suspended
      )
    )
  );
