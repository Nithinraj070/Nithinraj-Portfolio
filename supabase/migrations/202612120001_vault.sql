-- Apply in Supabase SQL Editor, then configure the one owner as documented in docs/VAULT.md.
create table if not exists public.vault_config (
  id boolean primary key default true check (id),
  owner_id uuid not null unique references auth.users(id) on delete restrict
);

alter table public.vault_config enable row level security;
revoke all on public.vault_config from anon, authenticated;
grant select on public.vault_config to authenticated;

create policy "Configured owner can read vault config"
  on public.vault_config for select to authenticated
  using (owner_id = (select auth.uid()));

create or replace function public.is_vault_owner()
returns boolean language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.vault_config
    where owner_id = (select auth.uid())
  );
$$;

revoke all on function public.is_vault_owner() from public;
grant execute on function public.is_vault_owner() to anon, authenticated;

create table if not exists public.vault_certificates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete restrict,
  title text not null check (length(btrim(title)) between 1 and 160),
  issuer text not null check (length(btrim(issuer)) between 1 and 160),
  category text not null check (category in ('Cybersecurity','Programming','Development','Hackathons','Competitions','Courses','Other achievements')),
  credential_id text check (credential_id is null or length(credential_id) <= 200),
  issued_at date not null,
  description text check (description is null or length(description) <= 4000),
  credential_url text check (credential_url is null or (length(credential_url) <= 2048 and credential_url ~* '^https?://')),
  tags text[] not null default '{}',
  sort_order integer not null default 0,
  published boolean not null default false,
  file_path text unique,
  file_name text,
  file_mime text check (file_mime is null or file_mime in ('application/pdf','image/jpeg','image/png')),
  file_size integer check (file_size is null or file_size between 1 and 4194304),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint file_metadata_complete check (
    (file_path is null and file_name is null and file_mime is null and file_size is null)
    or (file_path is not null and file_name is not null and file_mime is not null and file_size is not null)
  ),
  constraint file_path_owned check (file_path is null or split_part(file_path, '/', 1) = owner_id::text),
  constraint published_requires_file check (not published or file_path is not null)
);

create index if not exists vault_certificates_public_order
  on public.vault_certificates (sort_order, issued_at desc) where published = true;

create or replace function public.touch_vault_certificate()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger touch_vault_certificate before update on public.vault_certificates
for each row execute function public.touch_vault_certificate();

alter table public.vault_certificates enable row level security;
revoke all on public.vault_certificates from anon, authenticated;
grant select on public.vault_certificates to anon, authenticated;
grant insert, update, delete on public.vault_certificates to authenticated;

create policy "Published certificates are readable"
  on public.vault_certificates for select to anon, authenticated
  using (published = true);

create policy "Owner can read certificates"
  on public.vault_certificates for select to authenticated
  using (public.is_vault_owner() and owner_id = (select auth.uid()));

create policy "Owner can insert certificates"
  on public.vault_certificates for insert to authenticated
  with check (public.is_vault_owner() and owner_id = (select auth.uid()));

create policy "Owner can update certificates"
  on public.vault_certificates for update to authenticated
  using (public.is_vault_owner() and owner_id = (select auth.uid()))
  with check (public.is_vault_owner() and owner_id = (select auth.uid()));

create policy "Owner can delete certificates"
  on public.vault_certificates for delete to authenticated
  using (public.is_vault_owner() and owner_id = (select auth.uid()));

create table if not exists public.vault_cleanup_queue (
  path text primary key,
  owner_id uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint cleanup_path_owned check (split_part(path, '/', 1) = owner_id::text)
);

alter table public.vault_cleanup_queue enable row level security;
revoke all on public.vault_cleanup_queue from anon, authenticated;
grant select, insert, delete on public.vault_cleanup_queue to authenticated;

create policy "Owner can read cleanup queue" on public.vault_cleanup_queue
  for select to authenticated
  using (public.is_vault_owner() and owner_id = (select auth.uid()));

create policy "Owner can queue cleanup" on public.vault_cleanup_queue
  for insert to authenticated
  with check (public.is_vault_owner() and owner_id = (select auth.uid()));

create policy "Owner can dequeue cleanup" on public.vault_cleanup_queue
  for delete to authenticated
  using (public.is_vault_owner() and owner_id = (select auth.uid()));

create or replace function public.queue_replaced_vault_file()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if old.file_path is not null then
      insert into public.vault_cleanup_queue (path, owner_id)
      values (old.file_path, old.owner_id)
      on conflict (path) do nothing;
    end if;
    return old;
  end if;
  if old.file_path is not null and old.file_path is distinct from new.file_path then
    insert into public.vault_cleanup_queue (path, owner_id)
    values (old.file_path, old.owner_id)
    on conflict (path) do nothing;
  end if;
  return new;
end;
$$;

create trigger queue_replaced_vault_file
  after update of file_path or delete on public.vault_certificates
  for each row execute function public.queue_replaced_vault_file();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vault-certificates', 'vault-certificates', false, 4194304,
        array['application/pdf','image/jpeg','image/png'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Owner can read own vault objects"
  on storage.objects for select to authenticated
  using (bucket_id = 'vault-certificates' and public.is_vault_owner()
         and split_part(name, '/', 1) = (select auth.uid())::text);

create policy "Owner can upload own vault objects"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'vault-certificates' and public.is_vault_owner()
              and split_part(name, '/', 1) = (select auth.uid())::text);

create policy "Owner can remove own vault objects"
  on storage.objects for delete to authenticated
  using (bucket_id = 'vault-certificates' and public.is_vault_owner()
         and split_part(name, '/', 1) = (select auth.uid())::text);
