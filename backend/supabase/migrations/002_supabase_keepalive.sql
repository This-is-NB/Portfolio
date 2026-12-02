create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'portfolio-database-keepalive',
  '0 12 */4 * *',
  'select 1;'
);
