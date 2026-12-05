-- شغّله في Supabase > SQL Editor
create table profiles(id uuid primary key references auth.users on delete cascade, stage text, subjects text, goals text);
create table conversations(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, title text, created_at timestamptz default now());
create table messages(id uuid primary key default gen_random_uuid(), conv_id uuid references conversations on delete cascade, user_id uuid not null default auth.uid(), role text, content text, mode text, files text[], rating int default 0, created_at timestamptz default now());
create table weak_topics(user_id uuid references auth.users on delete cascade, topic text, misses int default 1, updated_at timestamptz default now(), primary key(user_id,topic));
create table events(id bigserial primary key, user_id uuid, mode text, ok boolean, error text, created_at timestamptz default now());
alter table profiles enable row level security; alter table conversations enable row level security; alter table messages enable row level security; alter table weak_topics enable row level security; alter table events enable row level security;
create policy own on profiles for all using(id=auth.uid()) with check(id=auth.uid());
create policy own on conversations for all using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy own on messages for all using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy own on weak_topics for all using(user_id=auth.uid()) with check(user_id=auth.uid());
-- events: لا سياسة = الوصول من السيرفر فقط (service key)
