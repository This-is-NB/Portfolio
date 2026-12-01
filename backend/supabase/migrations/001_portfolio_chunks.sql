create extension if not exists vector with schema extensions;

create table if not exists public.portfolio_chunks (
  id text primary key,
  project text not null,
  section text not null,
  source_file text not null,
  content text not null,
  embedding extensions.vector(1536) not null,
  updated_at timestamptz not null default now()
);

create index if not exists portfolio_chunks_embedding_hnsw_idx
  on public.portfolio_chunks
  using hnsw (embedding extensions.vector_cosine_ops);

revoke all on public.portfolio_chunks from anon, authenticated;
grant select, insert, update, delete on public.portfolio_chunks to service_role;

create table if not exists public.chat_rate_limits (
  client_hash text primary key,
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0)
);

create index if not exists chat_rate_limits_expiry_idx
  on public.chat_rate_limits (window_started_at);

revoke all on public.chat_rate_limits from anon, authenticated;
grant select, insert, update, delete on public.chat_rate_limits to service_role;
