-- Lamplight Bible — initial schema
-- Public content tables are world-readable; personal tables are owner-only via RLS.

create extension if not exists pg_trgm;

-- ───────────────────────── Users ─────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  role text not null default 'reader' check (role in ('reader', 'editor', 'admin')),
  -- Reserved for future optional payments (reading is always free).
  plan_tier text not null default 'free',
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)), new.raw_user_meta_data ->> 'avatar_url');
  insert into public.user_preferences (user_id) values (new.id);
  return new;
end $$;

create or replace function public.is_editor() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('editor', 'admin'));
$$;

-- ───────────────────────── Canon ─────────────────────────
create table public.bible_books (
  id text primary key,               -- USFM code, e.g. GEN
  slug text not null unique,
  name text not null,
  testament text not null check (testament in ('OT', 'NT')),
  section text not null,
  position smallint not null unique,
  chapter_count smallint not null,
  author text,
  date_written text,
  intro text,
  background text
);

create table public.bible_chapters (
  id text primary key,               -- GEN.1
  book_id text not null references public.bible_books (id) on delete cascade,
  number smallint not null,
  verse_count smallint,
  unique (book_id, number)
);
create index on public.bible_chapters (book_id);

-- Optional local verse store. Only load a translation here that you are licensed to host
-- (e.g. a public-domain text, or NKJV under a written HarperCollins licence).
create table public.bible_verses (
  translation text not null,         -- 'KJV', 'NKJV', ...
  chapter_id text not null references public.bible_chapters (id) on delete cascade,
  number smallint not null,
  text text not null,
  primary key (translation, chapter_id, number)
);
create index bible_verses_text_trgm on public.bible_verses using gin (text gin_trgm_ops);

-- ───────────────────────── Chapter experience (CMS) ─────────────────────────
create table public.chapter_content (
  chapter_id text primary key references public.bible_chapters (id) on delete cascade,
  title text,
  overview text,
  events text[] not null default '{}',
  characters text[] not null default '{}',
  themes text[] not null default '{}',
  key_verses int[] not null default '{}',
  reflection text,
  related text[] not null default '{}',     -- chapter ids
  content_status text not null default 'missing' check (content_status in ('missing', 'draft', 'reviewed', 'published')),
  updated_by uuid references auth.users (id),
  updated_at timestamptz not null default now()
);

create table public.chapter_illustrations (
  id uuid primary key default gen_random_uuid(),
  chapter_id text not null references public.bible_chapters (id) on delete cascade,
  storage_path text,                        -- path in the 'illustrations' storage bucket
  alt text,
  artist text,
  license text,
  art_brief text,                           -- direction for the artist
  status text not null default 'needed' check (status in ('needed', 'commissioned', 'in_review', 'approved')),
  is_primary boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.chapter_illustrations (chapter_id);
create unique index chapter_illustrations_one_primary on public.chapter_illustrations (chapter_id) where is_primary;
create index on public.chapter_illustrations (status);

-- ───────────────────────── Personal library ─────────────────────────
create table public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  theme text not null default 'heavenly',
  reader jsonb not null default '{}'::jsonb,  -- font, size, leading, width, highlight style, colours
  updated_at timestamptz not null default now()
);

create table public.bookmarks (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  book_id text not null references public.bible_books (id),
  chapter smallint not null,
  verse smallint,
  label text,
  deleted boolean not null default false,
  updated_at timestamptz not null default now()
);
create index on public.bookmarks (user_id, updated_at desc);

create table public.highlights (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  verse_key text not null,                  -- GEN.1.1
  color text not null,
  deleted boolean not null default false,
  updated_at timestamptz not null default now()
);
create index on public.highlights (user_id, verse_key);

create table public.notes (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  verse_key text not null,
  body text not null,
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.notes (user_id, verse_key);

create table public.collections (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name text not null,
  description text not null default '',
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.collections (user_id);

create table public.collection_items (
  collection_id uuid not null references public.collections (id) on delete cascade,
  verse_key text not null,
  position int not null default 0,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  primary key (collection_id, verse_key)
);

create table public.reading_progress (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  chapter_id text not null references public.bible_chapters (id),
  completed_at timestamptz not null default now(),
  primary key (user_id, chapter_id)
);

create table public.reading_history (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  chapter_id text not null references public.bible_chapters (id),
  read_at timestamptz not null default now(),
  primary key (user_id, chapter_id)
);
create index on public.reading_history (user_id, read_at desc);

create table public.reading_days (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  day date not null,
  primary key (user_id, day)
);

create table public.reading_plans (
  id text primary key,                      -- e.g. 'one-year', '30-gospels'
  title text not null,
  description text,
  days smallint not null,
  schedule jsonb not null                   -- [[ "GEN.1", "GEN.2" ], ...]
);

create table public.user_plan_progress (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  plan_id text not null,
  started_at timestamptz not null default now(),
  completed_days smallint[] not null default '{}',
  deleted boolean not null default false,
  updated_at timestamptz not null default now()
);
create index on public.user_plan_progress (user_id);

-- Trigger must be created after user_preferences exists.
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────────────────── Row level security ─────────────────────────
alter table public.profiles enable row level security;
alter table public.bible_books enable row level security;
alter table public.bible_chapters enable row level security;
alter table public.bible_verses enable row level security;
alter table public.chapter_content enable row level security;
alter table public.chapter_illustrations enable row level security;
alter table public.user_preferences enable row level security;
alter table public.bookmarks enable row level security;
alter table public.highlights enable row level security;
alter table public.notes enable row level security;
alter table public.collections enable row level security;
alter table public.collection_items enable row level security;
alter table public.reading_progress enable row level security;
alter table public.reading_history enable row level security;
alter table public.reading_days enable row level security;
alter table public.reading_plans enable row level security;
alter table public.user_plan_progress enable row level security;

-- Public, read-only content
create policy "read books" on public.bible_books for select using (true);
create policy "read chapters" on public.bible_chapters for select using (true);
create policy "read verses" on public.bible_verses for select using (true);
create policy "read plans" on public.reading_plans for select using (true);
create policy "read chapter content" on public.chapter_content for select using (true);
create policy "read illustrations" on public.chapter_illustrations for select using (true);

-- Editors manage chapter experiences
create policy "editors write content" on public.chapter_content for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write illustrations" on public.chapter_illustrations for all using (public.is_editor()) with check (public.is_editor());

-- Profiles
create policy "own profile read" on public.profiles for select using (auth.uid() = id);
create policy "own profile update" on public.profiles for update using (auth.uid() = id)
  with check (auth.uid() = id and role = (select p.role from public.profiles p where p.id = auth.uid()));

-- Owner-only personal data
do $$
declare t text;
begin
  foreach t in array array['user_preferences','bookmarks','highlights','notes','collections','collection_items',
                           'reading_progress','reading_history','reading_days','user_plan_progress'] loop
    execute format('create policy "owner all" on public.%I for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- ───────────────────────── Storage ─────────────────────────
insert into storage.buckets (id, name, public) values ('illustrations', 'illustrations', true)
  on conflict (id) do nothing;
create policy "public read illustrations" on storage.objects for select using (bucket_id = 'illustrations');
create policy "editors upload illustrations" on storage.objects for insert with check (bucket_id = 'illustrations' and public.is_editor());
create policy "editors update illustrations" on storage.objects for update using (bucket_id = 'illustrations' and public.is_editor());
create policy "editors delete illustrations" on storage.objects for delete using (bucket_id = 'illustrations' and public.is_editor());
