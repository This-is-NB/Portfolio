create table if not exists public.chat_question_analytics (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  question_text text not null,
  had_context boolean not null,
  answered boolean not null
);

create index if not exists chat_question_analytics_created_at_idx
  on public.chat_question_analytics (created_at);

alter table public.chat_question_analytics enable row level security;
revoke all on public.chat_question_analytics from public, anon, authenticated;
grant select, insert, delete on public.chat_question_analytics to service_role;
grant usage, select
  on sequence public.chat_question_analytics_id_seq
  to service_role;

select cron.schedule(
  'portfolio-chat-analytics-retention',
  '15 0 * * *',
  $$delete from public.chat_question_analytics
    where created_at < now() - interval '90 days';$$
);
