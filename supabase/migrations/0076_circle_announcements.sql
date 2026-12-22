-- Circle announcements: a circle's owners and moderators post one-to-many notices
-- that every member reads. Unlike chat (public.messages, which is 1:1 and keyed to a
-- match), these are broadcast and keyed to the circle, with a per-member read
-- watermark (circle_post_reads) rather than per-row read receipts.

create table public.circle_posts (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create index circle_posts_circle_id_created_at_idx
  on public.circle_posts (circle_id, created_at);

-- One row per member per circle: when they last opened the announcements. Unread =
-- posts newer than read_at (api/circlePosts.ts). Upserted on open (markCircleRead).
create table public.circle_post_reads (
  circle_id uuid not null references public.circles (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);

alter table public.circle_posts enable row level security;
alter table public.circle_post_reads enable row level security;

-- circle_posts: readable by the circle's members; written only by its owners and
-- moderators, or an app admin -- the same rule as circle events (migrations 0003, 0031).
create policy "circle posts are readable by members"
  on public.circle_posts for select
  to authenticated
  using (
    exists (
      select 1 from public.circle_members
      where circle_id = circle_posts.circle_id and user_id = auth.uid()
    )
  );

create policy "circle posts are writable by owners, moderators and admins"
  on public.circle_posts for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and (
      public.is_app_admin()
      or exists (
        select 1 from public.circle_members
        where circle_id = circle_posts.circle_id and user_id = auth.uid() and role in ('owner', 'moderator')
      )
    )
  );

-- The author, an owner/moderator, or an app admin can remove a post -- for moderation
-- and to undo a mistaken announcement. (No UI uses this yet, but it's correct to have
-- in place now, like the event-creation policy was in 0003.)
create policy "circle posts are deletable by author or organizers"
  on public.circle_posts for delete
  to authenticated
  using (
    author_id = auth.uid()
    or public.is_app_admin()
    or exists (
      select 1 from public.circle_members
      where circle_id = circle_posts.circle_id and user_id = auth.uid() and role in ('owner', 'moderator')
    )
  );

-- circle_post_reads: each member reads and writes only their own watermark.
create policy "own circle read state is readable"
  on public.circle_post_reads for select
  to authenticated
  using (auth.uid() = user_id);

create policy "own circle read state is insertable"
  on public.circle_post_reads for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "own circle read state is updatable"
  on public.circle_post_reads for update
  to authenticated
  using (auth.uid() = user_id);

-- The feed updates live for anyone viewing it (RLS only delivers rows a member may read).
alter publication supabase_realtime add table public.circle_posts;
