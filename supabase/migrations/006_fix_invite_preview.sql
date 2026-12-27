-- xor migration 006: invite keys work again
-- preview_subject_by_key failed with 'column reference "id" is ambiguous'
-- (42702) for every valid key, so invite links and "Join with a key" always
-- said the key was wrong. Only the function body changes. Safe to run twice.

create or replace function public.preview_subject_by_key(p_key text)
returns table (
  id uuid,
  name text,
  description text,
  share_enabled boolean,
  member_count bigint,
  owner_username text
) language plpgsql stable security definer set search_path = public as $$
declare
  v_clean text := regexp_replace(upper(coalesce(p_key, '')), '[^A-Z0-9]', '', 'g');
  v_sub public.subjects%rowtype;
begin
  select s.* into v_sub
  from public.subjects s
  where regexp_replace(s.share_key, '[^A-Z0-9]', '', 'g') = v_clean;

  if v_sub.id is null then
    return;
  end if;

  -- If invites are paused, do NOT reveal name, description or member count
  if not v_sub.share_enabled then
    return query
    select
      v_sub.id,
      null::text as name,
      null::text as description,
      false as share_enabled,
      null::bigint as member_count,
      null::text as owner_username;
    return;
  end if;

  return query
  select
    v_sub.id,
    v_sub.name,
    v_sub.description,
    v_sub.share_enabled,
    -- qualified: a bare "id" clashes with this function's own id column
    (select count(*) from public.library_entries e where e.subject_id = v_sub.id),
    (select p.username from public.profiles p where p.id = v_sub.owner_id);
end $$;

grant execute on function public.preview_subject_by_key(text) to authenticated, anon;
