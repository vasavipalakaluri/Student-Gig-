
-- ===== Enums =====
create type public.app_role as enum ('admin', 'student', 'client');
create type public.application_status as enum ('pending', 'accepted', 'rejected', 'completed');
create type public.gig_status as enum ('open', 'in_progress', 'completed', 'closed');

-- ===== Shared updated_at helper =====
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ===== Profiles =====
create table public.profiles (
  id uuid primary key,
  full_name text not null default '',
  avatar_url text,
  headline text,
  bio text,
  college text,
  course text,
  academic_year text,
  skills text[] not null default '{}',
  portfolio_links text[] not null default '{}',
  company text,
  location text,
  is_verified boolean not null default false,
  is_suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.profiles to anon;
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

-- ===== Roles =====
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_suspended(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_suspended from public.profiles where id = _user_id), false)
$$;

create policy "Users read own roles, admins read all" on public.user_roles
  for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

create policy "Profiles are public" on public.profiles
  for select to anon, authenticated using (true);
create policy "Users insert own profile" on public.profiles
  for insert to authenticated with check (auth.uid() = id);
create policy "Users update own profile, admins any" on public.profiles
  for update to authenticated
  using (auth.uid() = id or public.has_role(auth.uid(), 'admin'))
  with check (auth.uid() = id or public.has_role(auth.uid(), 'admin'));

-- Only admins may change verification / suspension flags
create or replace function public.guard_profile_flags()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.has_role(auth.uid(), 'admin') then
    new.is_verified := old.is_verified;
    new.is_suspended := old.is_suspended;
  end if;
  new.id := old.id;
  return new;
end;
$$;
create trigger profiles_guard_flags before update on public.profiles
  for each row execute function public.guard_profile_flags();
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create profile + role on signup (admin is never granted from metadata)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  skill_list text[] := '{}';
begin
  if jsonb_typeof(meta->'skills') = 'array' then
    select coalesce(array_agg(trim(s)), '{}') into skill_list
    from jsonb_array_elements_text(meta->'skills') as s
    where trim(s) <> '';
  end if;

  insert into public.profiles (id, full_name, college, course, academic_year, skills, company)
  values (
    new.id,
    coalesce(nullif(meta->>'full_name', ''), split_part(new.email, '@', 1)),
    nullif(meta->>'college', ''),
    nullif(meta->>'course', ''),
    nullif(meta->>'academic_year', ''),
    skill_list,
    nullif(meta->>'company', '')
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, case when meta->>'role' = 'client' then 'client'::public.app_role else 'student'::public.app_role end)
  on conflict do nothing;

  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ===== Categories =====
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  icon text not null default 'Briefcase',
  description text,
  sort_order int not null default 0
);
grant select on public.categories to anon;
grant select, insert, update, delete on public.categories to authenticated;
grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "Categories are public" on public.categories for select to anon, authenticated using (true);
create policy "Admins manage categories" on public.categories for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- ===== Gigs =====
create table public.gigs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  title text not null check (char_length(title) between 5 and 120),
  description text not null check (char_length(description) between 20 and 5000),
  skills text[] not null default '{}',
  budget numeric(10,2) not null check (budget >= 0 and budget <= 10000000),
  project_type text not null default 'fixed' check (project_type in ('fixed', 'hourly')),
  deadline date,
  duration text,
  status public.gig_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index gigs_client_idx on public.gigs(client_id);
create index gigs_category_idx on public.gigs(category_id);
grant select on public.gigs to anon;
grant select, insert, update, delete on public.gigs to authenticated;
grant all on public.gigs to service_role;
alter table public.gigs enable row level security;
create policy "Gigs are public" on public.gigs for select to anon, authenticated using (true);
create policy "Clients create gigs" on public.gigs for insert to authenticated
  with check (client_id = auth.uid() and public.has_role(auth.uid(), 'client') and not public.is_suspended(auth.uid()));
create policy "Owners or admins update gigs" on public.gigs for update to authenticated
  using (client_id = auth.uid() or public.has_role(auth.uid(), 'admin'))
  with check (client_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "Owners or admins delete gigs" on public.gigs for delete to authenticated
  using (client_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create trigger gigs_updated_at before update on public.gigs
  for each row execute function public.set_updated_at();

create or replace function public.is_gig_owner(_gig_id uuid, _user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.gigs where id = _gig_id and client_id = _user_id)
$$;

-- ===== Applications =====
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  gig_id uuid not null references public.gigs(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  cover_letter text not null check (char_length(cover_letter) between 30 and 3000),
  skills text[] not null default '{}',
  portfolio_link text check (portfolio_link is null or char_length(portfolio_link) <= 500),
  expected_time text not null check (char_length(expected_time) between 1 and 100),
  status public.application_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (gig_id, student_id)
);
create index applications_student_idx on public.applications(student_id);
create index applications_gig_idx on public.applications(gig_id);
grant select, insert, update, delete on public.applications to authenticated;
grant all on public.applications to service_role;
alter table public.applications enable row level security;
create policy "Students, gig owners, admins read applications" on public.applications for select to authenticated
  using (student_id = auth.uid() or public.is_gig_owner(gig_id, auth.uid()) or public.has_role(auth.uid(), 'admin'));
create policy "Students apply to open gigs" on public.applications for insert to authenticated
  with check (
    student_id = auth.uid()
    and public.has_role(auth.uid(), 'student')
    and not public.is_suspended(auth.uid())
    and exists (select 1 from public.gigs g where g.id = gig_id and g.status = 'open' and g.client_id <> auth.uid())
  );
create policy "Students or gig owners update applications" on public.applications for update to authenticated
  using (student_id = auth.uid() or public.is_gig_owner(gig_id, auth.uid()) or public.has_role(auth.uid(), 'admin'))
  with check (student_id = auth.uid() or public.is_gig_owner(gig_id, auth.uid()) or public.has_role(auth.uid(), 'admin'));
create policy "Students withdraw pending, admins delete" on public.applications for delete to authenticated
  using ((student_id = auth.uid() and status = 'pending') or public.has_role(auth.uid(), 'admin'));
create trigger applications_updated_at before update on public.applications
  for each row execute function public.set_updated_at();

-- Students may only edit content while pending; gig owners may only change status
create or replace function public.guard_application_update()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
begin
  new.id := old.id; new.gig_id := old.gig_id; new.student_id := old.student_id; new.created_at := old.created_at;
  if uid is null or public.has_role(uid, 'admin') then
    return new;
  end if;
  if public.is_gig_owner(old.gig_id, uid) then
    new.cover_letter := old.cover_letter; new.skills := old.skills;
    new.portfolio_link := old.portfolio_link; new.expected_time := old.expected_time;
    return new;
  end if;
  -- student
  if old.status <> 'pending' then
    raise exception 'Only pending applications can be edited';
  end if;
  new.status := old.status;
  return new;
end;
$$;
create trigger applications_guard before update on public.applications
  for each row execute function public.guard_application_update();

-- ===== Notifications =====
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null default 'info',
  title text not null,
  body text,
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications(user_id, created_at desc);
grant select, update, delete on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;
create policy "Users read own notifications" on public.notifications for select to authenticated using (user_id = auth.uid());
create policy "Users update own notifications" on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Users delete own notifications" on public.notifications for delete to authenticated using (user_id = auth.uid());

create or replace function public.notify_application_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  g record;
  student_name text;
begin
  select id, title, client_id into g from public.gigs where id = new.gig_id;
  select full_name into student_name from public.profiles where id = new.student_id;
  insert into public.notifications (user_id, type, title, body, link)
  values (g.client_id, 'application', 'New application received',
          coalesce(student_name, 'A student') || ' applied to "' || g.title || '"',
          '/client/gigs/' || g.id);
  return new;
end;
$$;
create trigger applications_notify_insert after insert on public.applications
  for each row execute function public.notify_application_insert();

create or replace function public.on_application_status_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  g record;
begin
  if new.status = old.status then return new; end if;
  select id, title into g from public.gigs where id = new.gig_id;
  insert into public.notifications (user_id, type, title, body, link)
  values (new.student_id, 'status',
          'Application ' || new.status::text,
          'Your application for "' || g.title || '" is now ' || new.status::text || '.',
          '/student/applications');
  if new.status = 'accepted' then
    update public.gigs set status = 'in_progress' where id = new.gig_id and status = 'open';
  elsif new.status = 'completed' then
    update public.gigs set status = 'completed' where id = new.gig_id;
  end if;
  return new;
end;
$$;
create trigger applications_status_change after update of status on public.applications
  for each row execute function public.on_application_status_change();

-- ===== Portfolios =====
create table public.portfolios (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  description text check (description is null or char_length(description) <= 2000),
  image_url text,
  file_url text,
  file_name text,
  project_link text,
  created_at timestamptz not null default now()
);
create index portfolios_student_idx on public.portfolios(student_id);
grant select on public.portfolios to anon;
grant select, insert, update, delete on public.portfolios to authenticated;
grant all on public.portfolios to service_role;
alter table public.portfolios enable row level security;
create policy "Portfolios are public" on public.portfolios for select to anon, authenticated using (true);
create policy "Students add own portfolio" on public.portfolios for insert to authenticated with check (student_id = auth.uid());
create policy "Students update own portfolio" on public.portfolios for update to authenticated using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy "Students or admins delete portfolio" on public.portfolios for delete to authenticated using (student_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

-- ===== Reviews =====
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  gig_id uuid not null references public.gigs(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  unique (gig_id, student_id)
);
create index reviews_student_idx on public.reviews(student_id);
grant select on public.reviews to anon;
grant select, insert, delete on public.reviews to authenticated;
grant all on public.reviews to service_role;
alter table public.reviews enable row level security;
create policy "Reviews are public" on public.reviews for select to anon, authenticated using (true);
create policy "Clients review completed work" on public.reviews for insert to authenticated
  with check (
    reviewer_id = auth.uid()
    and exists (
      select 1 from public.applications a join public.gigs g on g.id = a.gig_id
      where a.gig_id = reviews.gig_id and a.student_id = reviews.student_id
        and a.status = 'completed' and g.client_id = auth.uid()
    )
  );
create policy "Admins delete reviews" on public.reviews for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

create or replace function public.notify_review_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications (user_id, type, title, body, link)
  values (new.student_id, 'review', 'You received a ' || new.rating || '-star review', new.comment, '/students/' || new.student_id);
  return new;
end;
$$;
create trigger reviews_notify after insert on public.reviews
  for each row execute function public.notify_review_insert();

-- ===== Saved gigs =====
create table public.saved_gigs (
  user_id uuid not null references public.profiles(id) on delete cascade,
  gig_id uuid not null references public.gigs(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, gig_id)
);
grant select, insert, delete on public.saved_gigs to authenticated;
grant all on public.saved_gigs to service_role;
alter table public.saved_gigs enable row level security;
create policy "Users read own saved gigs" on public.saved_gigs for select to authenticated using (user_id = auth.uid());
create policy "Users save gigs" on public.saved_gigs for insert to authenticated with check (user_id = auth.uid());
create policy "Users unsave gigs" on public.saved_gigs for delete to authenticated using (user_id = auth.uid());

-- ===== Messages =====
create or replace function public.can_message(_a uuid, _b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select _a <> _b and (
    public.has_role(_a, 'admin') or public.has_role(_b, 'admin')
    or exists (
      select 1 from public.applications a join public.gigs g on g.id = a.gig_id
      where (a.student_id = _a and g.client_id = _b) or (a.student_id = _b and g.client_id = _a)
    )
  )
$$;

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index messages_pair_idx on public.messages(sender_id, recipient_id, created_at);
create index messages_recipient_idx on public.messages(recipient_id, created_at);
grant select, insert, update on public.messages to authenticated;
grant all on public.messages to service_role;
alter table public.messages enable row level security;
create policy "Participants read messages" on public.messages for select to authenticated
  using (sender_id = auth.uid() or recipient_id = auth.uid());
create policy "Users send messages to contacts" on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and not public.is_suspended(auth.uid()) and public.can_message(auth.uid(), recipient_id));
create policy "Recipients mark messages read" on public.messages for update to authenticated
  using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());

create or replace function public.guard_message_update()
returns trigger language plpgsql set search_path = public as $$
begin
  new.body := old.body; new.sender_id := old.sender_id; new.recipient_id := old.recipient_id; new.created_at := old.created_at;
  return new;
end;
$$;
create trigger messages_guard before update on public.messages
  for each row execute function public.guard_message_update();

-- ===== Reports =====
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  gig_id uuid not null references public.gigs(id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 100),
  details text check (details is null or char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.reports to authenticated;
grant all on public.reports to service_role;
alter table public.reports enable row level security;
create policy "Users file reports" on public.reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "Reporters and admins read reports" on public.reports for select to authenticated
  using (reporter_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "Admins update reports" on public.reports for update to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins delete reports" on public.reports for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

-- ===== College verification =====
create table public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  college_email text not null check (college_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(college_email) <= 255),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.verification_requests to authenticated;
grant all on public.verification_requests to service_role;
alter table public.verification_requests enable row level security;
create policy "Users and admins read verification" on public.verification_requests for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "Students request verification" on public.verification_requests for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending');
create policy "Admins review verification" on public.verification_requests for update to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "Users withdraw, admins delete verification" on public.verification_requests for delete to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create trigger verification_updated_at before update on public.verification_requests
  for each row execute function public.set_updated_at();

create or replace function public.on_verification_review()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = old.status then return new; end if;
  update public.profiles set is_verified = (new.status = 'approved') where id = new.user_id;
  insert into public.notifications (user_id, type, title, body, link)
  values (new.user_id, 'verification',
          case when new.status = 'approved' then 'You are now a verified student' else 'Verification not approved' end,
          case when new.status = 'approved' then 'Your college email has been verified.' else 'Please check your college email and try again.' end,
          '/settings');
  return new;
end;
$$;
create trigger verification_review after update of status on public.verification_requests
  for each row execute function public.on_verification_review();

-- ===== Admin user listing (emails live in auth, never in public tables) =====
create or replace function public.admin_list_users()
returns table (id uuid, full_name text, email text, role text, is_suspended boolean, is_verified boolean, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Not authorized';
  end if;
  return query
    select p.id, p.full_name, u.email::text,
      coalesce((select string_agg(r.role::text, ',') from public.user_roles r where r.user_id = p.id), 'demo'),
      p.is_suspended, p.is_verified, p.created_at
    from public.profiles p left join auth.users u on u.id = p.id
    order by p.created_at desc;
end;
$$;
revoke execute on function public.admin_list_users() from anon;

-- ===== Realtime =====
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.notifications;

-- ===== Seed data =====
insert into public.categories (name, slug, icon, description, sort_order) values
  ('Web Development', 'web-development', 'Code2', 'Websites, web apps and landing pages', 1),
  ('Graphic Design', 'graphic-design', 'Palette', 'Logos, posters, social creatives', 2),
  ('Content Writing', 'content-writing', 'PenLine', 'Blogs, copy, scripts and articles', 3),
  ('Video Editing', 'video-editing', 'Clapperboard', 'Reels, YouTube edits and motion', 4),
  ('Data Entry', 'data-entry', 'Table2', 'Spreadsheets, research and cleanup', 5),
  ('Digital Marketing', 'digital-marketing', 'Megaphone', 'SEO, social media and ads', 6),
  ('UI/UX Design', 'ui-ux-design', 'Figma', 'App screens, wireframes and prototypes', 7),
  ('Mobile Apps', 'mobile-apps', 'Smartphone', 'Android, iOS and cross-platform apps', 8);

insert into public.profiles (id, full_name, company, headline, bio, location) values
  ('00000000-0000-4000-a000-000000000001', 'Ananya Rao', 'Brewline Coffee Co.', 'Founder', 'Independent cafe chain growing its online presence.', 'Bengaluru'),
  ('00000000-0000-4000-a000-000000000002', 'Marcus Lee', 'Northbeam Labs', 'Product Lead', 'Early-stage SaaS startup building tools for small teams.', 'Remote'),
  ('00000000-0000-4000-a000-000000000003', 'Priya Sharma', 'GreenLeaf NGO', 'Program Manager', 'Non-profit working on urban sustainability programs.', 'Pune');

insert into public.gigs (client_id, category_id, title, description, skills, budget, project_type, deadline, duration, created_at)
select v.client_id::uuid, c.id, v.title, v.description, v.skills, v.budget, v.project_type, (now() + (v.days || ' days')::interval)::date, v.duration, now() - (v.age || ' hours')::interval
from (values
  ('00000000-0000-4000-a000-000000000001', 'web-development', 'Build a responsive landing page for a coffee brand', 'We are launching a new seasonal menu and need a fast, mobile-friendly landing page with a menu section, store locator and an email signup form. Designs are ready in Figma.', array['React','Tailwind CSS','HTML','CSS'], 8000, 'fixed', 14, '2 weeks', 2),
  ('00000000-0000-4000-a000-000000000001', 'graphic-design', 'Design 10 Instagram posts for our winter campaign', 'Looking for a creative designer to produce 10 on-brand Instagram posts and 5 stories for a winter drinks campaign. Brand guide and photos will be shared.', array['Canva','Photoshop','Illustrator'], 3500, 'fixed', 7, '1 week', 6),
  ('00000000-0000-4000-a000-000000000002', 'content-writing', 'Write 4 SEO blog posts about remote team productivity', 'We need four 1,200-word blog posts on remote collaboration topics. Must be original, well-researched and optimised for target keywords we provide.', array['SEO','Copywriting','Research'], 4800, 'fixed', 21, '3 weeks', 12),
  ('00000000-0000-4000-a000-000000000002', 'ui-ux-design', 'Redesign onboarding screens for a SaaS dashboard', 'Help us simplify our 5-step onboarding flow. Deliverables: user flow, wireframes and high-fidelity Figma screens for desktop and mobile.', array['Figma','UI Design','UX Research'], 12000, 'fixed', 20, '3 weeks', 20),
  ('00000000-0000-4000-a000-000000000002', 'web-development', 'Fix bugs and add charts to a React admin panel', 'Our internal admin panel needs a few bug fixes and two new chart widgets using Recharts. Codebase is TypeScript + React.', array['React','TypeScript','JavaScript'], 600, 'hourly', 10, '10 hours per week', 30),
  ('00000000-0000-4000-a000-000000000003', 'video-editing', 'Edit a 3-minute documentary reel about urban gardens', 'Cut a 3-minute reel from about 2 hours of raw footage. Add subtitles, background music and simple lower-third titles.', array['Premiere Pro','After Effects','Subtitling'], 6000, 'fixed', 12, '10 days', 36),
  ('00000000-0000-4000-a000-000000000003', 'data-entry', 'Digitise volunteer survey responses into Google Sheets', 'Enter roughly 400 paper survey responses (scanned PDFs) into a structured Google Sheet and do basic cleanup.', array['Google Sheets','Excel','Data Entry'], 250, 'hourly', 9, '1-2 weeks', 48),
  ('00000000-0000-4000-a000-000000000003', 'digital-marketing', 'Plan a one-month social media calendar', 'Create a content calendar for Instagram and LinkedIn with post ideas, captions and hashtags for our tree-planting drive.', array['Social Media','Content Strategy','Canva'], 4000, 'fixed', 15, '2 weeks', 60),
  ('00000000-0000-4000-a000-000000000001', 'mobile-apps', 'Prototype a loyalty-points app in Flutter', 'Build a clickable Flutter prototype with login, points balance, rewards list and QR scanner screen. No backend needed yet.', array['Flutter','Dart','UI Design'], 15000, 'fixed', 30, '1 month', 72)
) as v(client_id, cat, title, description, skills, budget, project_type, days, duration, age)
join public.categories c on c.slug = v.cat;
