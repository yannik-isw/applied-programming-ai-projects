-- Run once in the Supabase dashboard: SQL Editor, paste, Run.

create table if not exists public.books (
  slug       text primary key,          -- last part of the product address, unique in the shop
  title      text not null,
  price_gbp  numeric(6, 2) not null check (price_gbp >= 0),
  stars      smallint not null check (stars between 1 and 5),
  in_stock   boolean not null,
  page_url   text not null,
  cover_url  text not null,
  first_seen timestamptz not null default now(),  -- set by the first insert, never sent again
  last_seen  timestamptz not null                 -- set by every run
);

-- The public API keys must not reach this table: row level security is on, there is no policy,
-- and the public roles lose their rights. Only the secret key (role service_role) can use it.
alter table public.books enable row level security;
revoke all on public.books from anon, authenticated;
grant select, insert, update on public.books to service_role;
