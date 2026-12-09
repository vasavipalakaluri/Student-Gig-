
alter table public.gigs add column search_text text not null default '';

create or replace function public.set_gig_search_text()
returns trigger language plpgsql set search_path = public as $$
begin
  new.search_text := lower(new.title || ' ' || array_to_string(new.skills, ' ') || ' ' || coalesce(new.description, ''));
  return new;
end;
$$;
create trigger gigs_search_text before insert or update on public.gigs
  for each row execute function public.set_gig_search_text();

update public.gigs set search_text = lower(title || ' ' || array_to_string(skills, ' ') || ' ' || coalesce(description, ''));
