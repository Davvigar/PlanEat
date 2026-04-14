-- ============================================================
-- PlanEat — Schema completo
-- Ejecutar en Supabase > SQL Editor
-- ============================================================

-- Extensiones
create extension if not exists "uuid-ossp";

-- ============================================================
-- TABLAS (sin políticas, en orden de dependencias)
-- ============================================================

create table profiles (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null unique,
  name text not null,
  avatar_url text,
  restrictions text[] default '{}',
  dislikes text[] default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table groups (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  type text not null check (type in ('viaje','amigos','familia','fiesta','otro')),
  cooking_level text not null default 'normal' check (cooking_level in ('sencillo','normal','gourmet')),
  budget_mode text not null default 'orientativo' check (budget_mode in ('orientativo','estricto')),
  budget_per_person numeric(8,2) not null,
  duration_days int not null default 1,
  invite_code char(6) not null unique,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz default now()
);

create table group_members (
  id uuid primary key default uuid_generate_v4(),
  group_id uuid references groups(id) on delete cascade not null,
  profile_id uuid references profiles(id) on delete cascade not null,
  role text not null default 'member' check (role in ('admin','member')),
  preferences_done boolean default false,
  joined_at timestamptz default now(),
  unique(group_id, profile_id)
);

create table group_preferences (
  id uuid primary key default uuid_generate_v4(),
  group_id uuid references groups(id) on delete cascade not null,
  profile_id uuid references profiles(id) on delete cascade not null,
  breakfast_style text check (breakfast_style in ('dulce','salado','ambos')),
  breakfast_items text[] default '{}',
  takes_coffee boolean default false,
  coffee_type text,
  takes_milk boolean default false,
  milk_type text,
  takes_juice boolean default false,
  juice_type text,
  fruit_types text[] default '{}',
  embutido_types text[] default '{}',
  drinks jsonb default '[]',
  aperitivo boolean default false,
  aperitivo_items text[] default '{}',
  snack_items text[] default '{}',
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(group_id, profile_id)
);

create table menus (
  id uuid primary key default uuid_generate_v4(),
  group_id uuid references groups(id) on delete cascade not null unique,
  status text not null default 'borrador' check (status in ('borrador','votando','cerrado')),
  skipped_slots jsonb default '[]',
  generated_at timestamptz,
  closed_at timestamptz
);

create table menu_options (
  id uuid primary key default uuid_generate_v4(),
  menu_id uuid references menus(id) on delete cascade not null,
  day int not null,
  meal_type text not null check (meal_type in ('desayuno','comida','cena')),
  option_index int not null check (option_index in (1,2,3)),
  name text not null,
  description text,
  ingredients jsonb not null default '[]',
  total_cost numeric(8,2) default 0,
  unique(menu_id, day, meal_type, option_index)
);

create table menu_votes (
  id uuid primary key default uuid_generate_v4(),
  menu_option_id uuid references menu_options(id) on delete cascade not null,
  menu_id uuid references menus(id) on delete cascade not null,
  profile_id uuid references profiles(id) on delete cascade not null,
  day int not null,
  meal_type text not null,
  voted_at timestamptz default now(),
  unique(profile_id, menu_id, day, meal_type)
);

create table shopping_lists (
  id uuid primary key default uuid_generate_v4(),
  group_id uuid references groups(id) on delete cascade not null unique,
  created_at timestamptz default now()
);

create table shopping_subcategories (
  id uuid primary key default uuid_generate_v4(),
  list_id uuid references shopping_lists(id) on delete cascade not null,
  name text not null,
  created_by uuid references profiles(id) on delete set null,
  position int default 0,
  created_at timestamptz default now()
);

create table shopping_items (
  id uuid primary key default uuid_generate_v4(),
  list_id uuid references shopping_lists(id) on delete cascade not null,
  subcategory_id uuid references shopping_subcategories(id) on delete set null,
  name text not null,
  quantity text,
  unit text,
  price numeric(8,2),
  mercadona_product_id text,
  added_by uuid references profiles(id) on delete set null,
  checked boolean default false,
  checked_by uuid references profiles(id) on delete set null,
  checked_at timestamptz,
  deleted boolean default false,
  deleted_by uuid references profiles(id) on delete set null,
  created_at timestamptz default now()
);

-- ============================================================
-- ROW LEVEL SECURITY (todas las políticas al final)
-- ============================================================

alter table profiles enable row level security;
alter table groups enable row level security;
alter table group_members enable row level security;
alter table group_preferences enable row level security;
alter table menus enable row level security;
alter table menu_options enable row level security;
alter table menu_votes enable row level security;
alter table shopping_lists enable row level security;
alter table shopping_subcategories enable row level security;
alter table shopping_items enable row level security;

-- profiles
create policy "Perfil propio" on profiles
  for all using (auth.uid() = user_id);

create policy "Leer perfiles del grupo" on profiles
  for select using (
    exists (
      select 1 from group_members gm1
      join group_members gm2 on gm1.group_id = gm2.group_id
      where gm1.profile_id = profiles.id
      and gm2.profile_id = (select id from profiles p2 where p2.user_id = auth.uid() limit 1)
    )
  );

-- groups
create policy "Ver grupos donde soy miembro" on groups
  for select using (
    exists (
      select 1 from group_members
      where group_id = groups.id
      and profile_id = (select id from profiles where user_id = auth.uid() limit 1)
    )
  );

-- Necesario para poder buscar un grupo por código de invitación antes de unirse
create policy "Buscar grupo por código de invitación" on groups
  for select using (auth.uid() is not null);

create policy "Crear grupos" on groups
  for insert with check (auth.uid() is not null);

create policy "Editar grupo si soy admin" on groups
  for update using (
    exists (
      select 1 from group_members
      where group_id = groups.id
      and profile_id = (select id from profiles where user_id = auth.uid() limit 1)
      and role = 'admin'
    )
  );

-- group_members
-- Función auxiliar: comprobar si el usuario es miembro (sin recursión)
create or replace function is_group_member(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(
    select 1 from group_members
    where group_id = gid
    and profile_id = (select id from profiles where user_id = auth.uid() limit 1)
  );
$$;

create policy "Ver miembros del mismo grupo" on group_members
  for select using (is_group_member(group_id));

create policy "Unirse a grupo" on group_members
  for insert with check (
    profile_id = (select id from profiles where user_id = auth.uid() limit 1)
  );

-- Función auxiliar sin recursión para verificar si el usuario es admin del grupo
create or replace function is_group_admin(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(
    select 1 from group_members
    where group_id = gid
    and profile_id = (select id from profiles where user_id = auth.uid() limit 1)
    and role = 'admin'
  );
$$;

create policy "Admin puede actualizar miembros" on group_members
  for update using (is_group_admin(group_id));

create policy "Miembro actualiza su propia fila" on group_members
  for update using (
    profile_id = (select id from profiles where user_id = auth.uid() limit 1)
  )
  with check (
    profile_id = (select id from profiles where user_id = auth.uid() limit 1)
  );

create policy "Admin puede eliminar miembros" on group_members
  for delete using (is_group_admin(group_id));

-- group_preferences
create policy "Ver preferencias del mismo grupo" on group_preferences
  for select using (
    exists (
      select 1 from group_members gm
      where gm.group_id = group_preferences.group_id
      and gm.profile_id = (select id from profiles where user_id = auth.uid() limit 1)
    )
  );

create policy "Gestionar propias preferencias" on group_preferences
  for all using (
    profile_id = (select id from profiles where user_id = auth.uid() limit 1)
  );

-- menus
create policy "Ver menú del grupo" on menus
  for select using (
    exists (
      select 1 from group_members
      where group_id = menus.group_id
      and profile_id = (select id from profiles where user_id = auth.uid() limit 1)
    )
  );

create policy "Admin gestiona menú" on menus
  for all using (
    exists (
      select 1 from group_members
      where group_id = menus.group_id
      and profile_id = (select id from profiles where user_id = auth.uid() limit 1)
      and role = 'admin'
    )
  );

-- menu_options
create policy "Ver opciones del menú del grupo" on menu_options
  for select using (
    exists (
      select 1 from menus m
      join group_members gm on gm.group_id = m.group_id
      where m.id = menu_options.menu_id
      and gm.profile_id = (select id from profiles where user_id = auth.uid() limit 1)
    )
  );

create policy "Admin inserta opciones de menú" on menu_options
  for insert with check (
    exists (
      select 1 from menus m
      join group_members gm on gm.group_id = m.group_id
      where m.id = menu_options.menu_id
      and gm.profile_id = (select id from profiles where user_id = auth.uid() limit 1)
      and gm.role = 'admin'
    )
  );

create policy "Admin elimina opciones de menú" on menu_options
  for delete using (
    exists (
      select 1 from menus m
      join group_members gm on gm.group_id = m.group_id
      where m.id = menu_options.menu_id
      and gm.profile_id = (select id from profiles where user_id = auth.uid() limit 1)
      and gm.role = 'admin'
    )
  );

-- menu_votes
create policy "Ver votos del grupo" on menu_votes
  for select using (
    exists (
      select 1 from menu_options mo
      join menus m on m.id = mo.menu_id
      join group_members gm on gm.group_id = m.group_id
      where mo.id = menu_votes.menu_option_id
      and gm.profile_id = (select id from profiles where user_id = auth.uid() limit 1)
    )
  );

create policy "Votar una vez" on menu_votes
  for insert with check (
    profile_id = (select id from profiles where user_id = auth.uid() limit 1)
  );

create policy "Eliminar voto propio" on menu_votes
  for delete using (
    profile_id = (select id from profiles where user_id = auth.uid() limit 1)
  );

-- shopping_lists
create policy "Ver lista del grupo" on shopping_lists
  for select using (
    exists (
      select 1 from group_members
      where group_id = shopping_lists.group_id
      and profile_id = (select id from profiles where user_id = auth.uid() limit 1)
    )
  );

create policy "Admin crea lista" on shopping_lists
  for insert with check (
    exists (
      select 1 from group_members
      where group_id = shopping_lists.group_id
      and profile_id = (select id from profiles where user_id = auth.uid() limit 1)
      and role = 'admin'
    )
  );

-- shopping_subcategories
create policy "Ver subcarpetas del grupo" on shopping_subcategories
  for select using (
    exists (
      select 1 from shopping_lists sl
      join group_members gm on gm.group_id = sl.group_id
      where sl.id = shopping_subcategories.list_id
      and gm.profile_id = (select id from profiles where user_id = auth.uid() limit 1)
    )
  );

create policy "Admin gestiona subcarpetas" on shopping_subcategories
  for insert with check (
    exists (
      select 1 from shopping_lists sl
      join group_members gm on gm.group_id = sl.group_id
      where sl.id = shopping_subcategories.list_id
      and gm.profile_id = (select id from profiles where user_id = auth.uid() limit 1)
      and gm.role = 'admin'
    )
  );

-- shopping_items
create policy "Ver items del grupo" on shopping_items
  for select using (
    exists (
      select 1 from shopping_lists sl
      join group_members gm on gm.group_id = sl.group_id
      where sl.id = shopping_items.list_id
      and gm.profile_id = (select id from profiles where user_id = auth.uid() limit 1)
    )
  );

create policy "Miembros añaden items" on shopping_items
  for insert with check (
    exists (
      select 1 from shopping_lists sl
      join group_members gm on gm.group_id = sl.group_id
      where sl.id = shopping_items.list_id
      and gm.profile_id = (select id from profiles where user_id = auth.uid() limit 1)
    )
  );

create policy "Miembros actualizan items" on shopping_items
  for update using (
    exists (
      select 1 from shopping_lists sl
      join group_members gm on gm.group_id = sl.group_id
      where sl.id = shopping_items.list_id
      and gm.profile_id = (select id from profiles where user_id = auth.uid() limit 1)
    )
  );

-- ============================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================

create or replace function handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into profiles (user_id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

create or replace function generate_invite_code()
returns char(6) language plpgsql as $$
declare
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code char(6);
  exists_already boolean;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    end loop;
    select exists(select 1 from groups where invite_code = code) into exists_already;
    exit when not exists_already;
  end loop;
  return code;
end;
$$;

-- ============================================================
-- REALTIME
-- ============================================================
alter publication supabase_realtime add table shopping_items;
alter publication supabase_realtime add table shopping_subcategories;
alter publication supabase_realtime add table menu_votes;
alter publication supabase_realtime add table group_members;
