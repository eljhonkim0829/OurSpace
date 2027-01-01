-- v5.0 Family Circle foundation. Run after earlier migrations.
create extension if not exists pgcrypto;
create table if not exists public.family_circles (
 id uuid primary key default gen_random_uuid(),
 name text not null check (char_length(name) between 2 and 80),
 description text not null default '',
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now()
);
create table if not exists public.family_members (
 family_id uuid not null references public.family_circles(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 nickname text not null check (char_length(nickname) between 1 and 50),
 relationship_label text not null default 'Family' check (char_length(relationship_label) between 1 and 40),
 access_role text not null default 'member' check (access_role in ('owner','admin','member')),
 joined_at timestamptz not null default now(),
 primary key(family_id,user_id)
);
create table if not exists public.family_invites (
 id uuid primary key default gen_random_uuid(),
 family_id uuid not null references public.family_circles(id) on delete cascade,
 code_hash text not null unique,
 created_by uuid not null references auth.users(id),
 expires_at timestamptz not null,
 revoked_at timestamptz,
 uses integer not null default 0,
 max_uses integer not null default 17 check(max_uses between 1 and 17),
 created_at timestamptz not null default now()
);
create index if not exists family_members_user_idx on public.family_members(user_id);
create index if not exists family_invites_family_idx on public.family_invites(family_id);
create or replace function public.is_family_member(p_family uuid)
returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.family_members where family_id=p_family and user_id=(select auth.uid()));
$$;
create or replace function public.is_family_manager(p_family uuid)
returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.family_members where family_id=p_family and user_id=(select auth.uid()) and access_role in ('owner','admin'));
$$;
revoke all on function public.is_family_member(uuid), public.is_family_manager(uuid) from public;
grant execute on function public.is_family_member(uuid), public.is_family_manager(uuid) to authenticated;
alter table public.family_circles enable row level security;
alter table public.family_members enable row level security;
alter table public.family_invites enable row level security;
drop policy if exists "family circles members read" on public.family_circles;
create policy "family circles members read" on public.family_circles for select to authenticated using (public.is_family_member(id));
drop policy if exists "family members read" on public.family_members;
create policy "family members read" on public.family_members for select to authenticated using (public.is_family_member(family_id));
drop policy if exists "family invites managers read" on public.family_invites;
create policy "family invites managers read" on public.family_invites for select to authenticated using (public.is_family_manager(family_id));
-- All mutations go through authenticated RPCs to enforce capacity and ownership atomically.
create or replace function public.create_family_circle(p_name text,p_nickname text,p_relationship text default 'Family')
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 if char_length(trim(coalesce(p_name,''))) not between 2 and 80 or char_length(trim(coalesce(p_nickname,''))) not between 1 and 50 or char_length(trim(coalesce(p_relationship,''))) not between 1 and 40 then raise exception 'Please enter a valid family name, nickname and relationship'; end if;
 insert into public.family_circles(name,created_by) values(trim(p_name),auth.uid()) returning id into v_id;
 insert into public.family_members(family_id,user_id,nickname,relationship_label,access_role) values(v_id,auth.uid(),trim(p_nickname),trim(p_relationship),'owner');
 return v_id;
end; $$;
create or replace function public.create_family_invite(p_family uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v_code text;
begin
 if not public.is_family_manager(p_family) then raise exception 'Only family managers can invite'; end if;
 v_code := upper(encode(gen_random_bytes(12),'hex'));
 insert into public.family_invites(family_id,code_hash,created_by,expires_at) values(p_family,encode(digest(v_code,'sha256'),'hex'),auth.uid(),now()+interval '2 days');
 return v_code;
end; $$;
create or replace function public.join_family_circle(p_code text,p_nickname text,p_relationship text default 'Family')
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_inv public.family_invites%rowtype; v_count integer;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 if char_length(trim(coalesce(p_nickname,''))) not between 1 and 50 or char_length(trim(coalesce(p_relationship,''))) not between 1 and 40 then raise exception 'Invalid nickname or family role'; end if;
 select * into v_inv from public.family_invites where code_hash=encode(digest(upper(trim(p_code)),'sha256'),'hex') for update;
 if not found or v_inv.revoked_at is not null or v_inv.expires_at<=now() or v_inv.uses>=v_inv.max_uses then raise exception 'Invite invalid, expired, or used up'; end if;
 perform 1 from public.family_circles where id=v_inv.family_id for update;
 if exists(select 1 from public.family_members where family_id=v_inv.family_id and user_id=auth.uid()) then return v_inv.family_id; end if;
 select count(*) into v_count from public.family_members where family_id=v_inv.family_id;
 if v_count>=18 then raise exception 'This Family Circle is full (18 members)'; end if;
 insert into public.family_members(family_id,user_id,nickname,relationship_label) values(v_inv.family_id,auth.uid(),trim(p_nickname),trim(p_relationship));
 update public.family_invites set uses=uses+1 where id=v_inv.id;
 return v_inv.family_id;
end; $$;
create or replace function public.update_my_family_identity(p_family uuid,p_nickname text,p_relationship text)
returns void language plpgsql security definer set search_path = '' as $$
begin
 if char_length(trim(coalesce(p_nickname,''))) not between 1 and 50 or char_length(trim(coalesce(p_relationship,''))) not between 1 and 40 then raise exception 'Invalid nickname or relationship'; end if;
 update public.family_members set nickname=trim(p_nickname),relationship_label=trim(p_relationship) where family_id=p_family and user_id=auth.uid();
 if not found then raise exception 'Not a member'; end if;
end; $$;
create or replace function public.leave_family_circle(p_family uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_role text;
begin
 select access_role into v_role from public.family_members where family_id=p_family and user_id=auth.uid() for update;
 if v_role is null then raise exception 'Not a member'; end if;
 if v_role='owner' then raise exception 'Owner must transfer ownership or delete the circle before leaving'; end if;
 delete from public.family_members where family_id=p_family and user_id=auth.uid();
end; $$;
revoke all on function public.create_family_circle(text,text,text),public.create_family_invite(uuid),public.join_family_circle(text,text,text),public.update_my_family_identity(uuid,text,text),public.leave_family_circle(uuid) from public;
grant execute on function public.create_family_circle(text,text,text),public.create_family_invite(uuid),public.join_family_circle(text,text,text),public.update_my_family_identity(uuid,text,text),public.leave_family_circle(uuid) to authenticated;
