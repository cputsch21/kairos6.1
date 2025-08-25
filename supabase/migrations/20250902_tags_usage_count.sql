-- Add usage_count to tags and keep it in sync via note_tags triggers

alter table if exists public.tags
  add column if not exists usage_count integer not null default 0;

-- Trigger functions to update usage_count
create or replace function public.inc_tag_usage()
returns trigger as $$
begin
  update public.tags set usage_count = usage_count + 1, updated_at = now()
  where id = new.tag_id;
  return new;
end;
$$ language plpgsql;

create or replace function public.dec_tag_usage()
returns trigger as $$
begin
  update public.tags set usage_count = greatest(usage_count - 1, 0), updated_at = now()
  where id = old.tag_id;
  return old;
end;
$$ language plpgsql;

drop trigger if exists note_tags_inc_usage on public.note_tags;
create trigger note_tags_inc_usage
after insert on public.note_tags
for each row execute procedure public.inc_tag_usage();

drop trigger if exists note_tags_dec_usage on public.note_tags;
create trigger note_tags_dec_usage
after delete on public.note_tags
for each row execute procedure public.dec_tag_usage();



