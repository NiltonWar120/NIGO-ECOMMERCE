-- =====================================================================
-- E-commerce streetwear · Esquema Supabase
-- Tablas, seguridad (RLS), storage, triggers y función de pedidos.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Perfiles (1 a 1 con auth.users)
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  notify_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

-- ¿El usuario actual es administrador?
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ¿El usuario actual es miembro con correo verificado?
create or replace function public.is_verified_member()
returns boolean
language sql stable security definer set search_path = public, auth
as $$
  select exists (select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null);
$$;

-- ---------------------------------------------------------------------
-- Catálogo
-- ---------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  image_url text,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  material_care text,
  price numeric(10,2) not null check (price >= 0),
  compare_at_price numeric(10,2),
  category_id uuid references public.categories(id) on delete set null,
  images text[] not null default '{}',
  sizes text[] not null default '{}',
  colors text[] not null default '{}',
  tags text[] not null default '{}',
  stock int not null default 0 check (stock >= 0),
  badge text,
  is_published boolean not null default true,
  is_featured boolean not null default false,
  is_new boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);
create index products_category_idx on public.products(category_id);
create index products_published_idx on public.products(is_published);

-- ---------------------------------------------------------------------
-- Ofertas / promociones
-- ---------------------------------------------------------------------
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  discount_type text not null default 'percent' check (discount_type in ('percent', 'fixed')),
  discount_value numeric(10,2) not null check (discount_value > 0),
  scope text not null default 'all' check (scope in ('all', 'category', 'products')),
  category_id uuid references public.categories(id) on delete cascade,
  product_ids uuid[] not null default '{}',
  members_only boolean not null default false,
  banner_url text,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

-- ---------------------------------------------------------------------
-- Contenido administrable: banners (hero / llamados) y videos
-- ---------------------------------------------------------------------
create table public.banners (
  id uuid primary key default gen_random_uuid(),
  placement text not null default 'hero' check (placement in ('hero', 'look', 'callout', 'feature')),
  title text,
  subtitle text,
  image_url text,
  video_url text,
  cta_label text,
  cta_url text,
  sort int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

create table public.videos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  video_url text not null,
  poster_url text,
  orientation text not null default 'landscape' check (orientation in ('landscape', 'portrait')),
  show_on_home boolean not null default false,
  sort int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

-- ---------------------------------------------------------------------
-- Ajustes de la tienda (una sola fila)
-- ---------------------------------------------------------------------
create table public.settings (
  id int primary key default 1 check (id = 1),
  brand_name text not null default 'NIGO',
  announcement text,
  member_discount_percent numeric(5,2) not null default 10,
  free_shipping_threshold numeric(10,2) not null default 250,
  shipping_flat_rate numeric(10,2) not null default 15,
  contact_email text,
  instagram_url text,
  tiktok_url text,
  updated_at timestamptz
);

-- ---------------------------------------------------------------------
-- Notificaciones por correo: suscriptores y campañas
-- ---------------------------------------------------------------------
create table public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  confirmed boolean not null default false,
  token uuid not null default gen_random_uuid(),   -- para confirmar / darse de baja
  source text,
  created_at timestamptz not null default now(),
  unsubscribed_at timestamptz,
  updated_at timestamptz
);

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  preheader text,
  body_html text not null,
  offer_id uuid references public.offers(id) on delete set null,
  cta_label text,
  cta_url text,
  status text not null default 'draft' check (status in ('draft', 'sending', 'sent', 'failed')),
  recipients_count int not null default 0,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

-- ---------------------------------------------------------------------
-- Pedidos
-- ---------------------------------------------------------------------
create sequence public.order_number_seq start 1001;
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number int not null default nextval('public.order_number_seq'),
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  items jsonb not null,
  subtotal numeric(10,2) not null,
  discount numeric(10,2) not null default 0,
  shipping_cost numeric(10,2) not null default 0,
  total numeric(10,2) not null,
  shipping jsonb,
  status text not null default 'pendiente' check (status in ('pendiente', 'pagado', 'enviado', 'entregado', 'cancelado')),
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

-- =====================================================================
-- Triggers
-- =====================================================================

-- updated_at automático
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles','categories','products','offers','banners','videos','settings','subscribers','campaigns','orders'] loop
    execute format('create trigger %I_touch before update on public.%I for each row execute function public.touch_updated_at()', t, t);
  end loop;
end $$;

-- Al registrarse un usuario se crea su perfil (y su suscripción si aceptó)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_notify boolean := coalesce((new.raw_user_meta_data->>'notify_opt_in')::boolean, false);
begin
  insert into public.profiles (id, email, full_name, notify_opt_in)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', v_notify);
  if v_notify then
    insert into public.subscribers (email, user_id, confirmed, source)
    values (lower(new.email), new.id, false, 'registro')
    on conflict (email) do update set user_id = excluded.user_id, unsubscribed_at = null;
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Cuando el usuario verifica su correo, su suscripción queda confirmada
create or replace function public.handle_user_confirmed()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    update public.subscribers set confirmed = true where email = lower(new.email);
  end if;
  return new;
end $$;
create trigger on_auth_user_confirmed after update on auth.users
  for each row execute function public.handle_user_confirmed();

-- Un usuario NO puede cambiarse el rol a sí mismo (solo un admin puede)
create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'No autorizado para cambiar el rol';
  end if;
  new.email := old.email;
  return new;
end $$;
create trigger profiles_protect_role before update on public.profiles
  for each row execute function public.protect_profile_role();

-- La preferencia de notificaciones del perfil sincroniza la tabla subscribers
create or replace function public.sync_profile_subscription()
returns trigger language plpgsql security definer set search_path = public, auth as $$
declare v_confirmed boolean;
begin
  if new.notify_opt_in is distinct from old.notify_opt_in then
    select email_confirmed_at is not null into v_confirmed from auth.users where id = new.id;
    if new.notify_opt_in then
      insert into public.subscribers (email, user_id, confirmed, source)
      values (lower(new.email), new.id, coalesce(v_confirmed, false), 'cuenta')
      on conflict (email) do update set unsubscribed_at = null, user_id = excluded.user_id,
        confirmed = public.subscribers.confirmed or excluded.confirmed;
    else
      update public.subscribers set unsubscribed_at = now() where email = lower(new.email);
    end if;
  end if;
  return new;
end $$;
create trigger profiles_sync_subscription after update on public.profiles
  for each row execute function public.sync_profile_subscription();

-- =====================================================================
-- Seguridad a nivel de fila (RLS)
-- =====================================================================
alter table public.profiles    enable row level security;
alter table public.categories  enable row level security;
alter table public.products    enable row level security;
alter table public.offers      enable row level security;
alter table public.banners     enable row level security;
alter table public.videos      enable row level security;
alter table public.settings    enable row level security;
alter table public.subscribers enable row level security;
alter table public.campaigns   enable row level security;
alter table public.orders      enable row level security;

-- Perfiles: cada uno ve/edita el suyo; el admin ve y edita todos
create policy "perfil propio" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "editar perfil propio" on public.profiles for update using (id = auth.uid() or public.is_admin());

-- Lectura pública del catálogo y contenido; escritura solo admin
create policy "leer categorias" on public.categories for select using (true);
create policy "admin categorias" on public.categories for all using (public.is_admin()) with check (public.is_admin());

create policy "leer productos publicados" on public.products for select using (is_published or public.is_admin());
create policy "admin productos" on public.products for all using (public.is_admin()) with check (public.is_admin());

create policy "leer ofertas" on public.offers for select using (is_active or public.is_admin());
create policy "admin ofertas" on public.offers for all using (public.is_admin()) with check (public.is_admin());

create policy "leer banners" on public.banners for select using (is_active or public.is_admin());
create policy "admin banners" on public.banners for all using (public.is_admin()) with check (public.is_admin());

create policy "leer videos" on public.videos for select using (is_active or public.is_admin());
create policy "admin videos" on public.videos for all using (public.is_admin()) with check (public.is_admin());

create policy "leer ajustes" on public.settings for select using (true);
create policy "admin ajustes" on public.settings for update using (public.is_admin()) with check (public.is_admin());

-- Suscriptores y campañas: solo admin (las altas públicas pasan por la Edge Function "subscribe")
create policy "admin suscriptores" on public.subscribers for all using (public.is_admin()) with check (public.is_admin());
create policy "admin campañas" on public.campaigns for all using (public.is_admin()) with check (public.is_admin());

-- Pedidos: el cliente ve los suyos; el admin todos. Se crean SOLO con place_order()
create policy "ver pedidos" on public.orders for select using (user_id = auth.uid() or public.is_admin());
create policy "admin pedidos" on public.orders for update using (public.is_admin()) with check (public.is_admin());

-- =====================================================================
-- Crear pedido calculando precios en el servidor (no se confía en el navegador)
-- p_items: [{ "product_id": uuid, "size": "M", "qty": 2 }, ...]
-- =====================================================================
create or replace function public.place_order(p_items jsonb, p_shipping jsonb, p_email text)
returns public.orders
language plpgsql security definer set search_path = public
as $$
declare
  v_member boolean := public.is_verified_member();
  v_settings public.settings;
  v_item jsonb;
  v_prod public.products;
  v_qty int;
  v_best numeric;
  v_amount numeric;
  v_after numeric;
  v_unit numeric;
  v_offer_title text;
  v_offer record;
  v_lines jsonb := '[]'::jsonb;
  v_subtotal numeric := 0;
  v_total_items numeric := 0;
  v_shipping numeric := 0;
  v_order public.orders;
begin
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'El carrito está vacío';
  end if;
  if p_email is null or p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Correo inválido';
  end if;
  select * into v_settings from public.settings where id = 1;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := greatest(1, least(20, coalesce((v_item->>'qty')::int, 1)));
    select * into v_prod from public.products
      where id = (v_item->>'product_id')::uuid and is_published for update;
    if not found then raise exception 'Producto no disponible'; end if;
    if v_prod.stock < v_qty then raise exception 'Sin stock suficiente de %', v_prod.name; end if;

    -- mejor oferta vigente
    v_best := 0; v_offer_title := null;
    for v_offer in
      select * from public.offers o
      where o.is_active
        and (o.starts_at is null or o.starts_at <= now())
        and (o.ends_at is null or o.ends_at >= now())
        and (not o.members_only or v_member)
        and (o.scope = 'all'
             or (o.scope = 'category' and o.category_id = v_prod.category_id)
             or (o.scope = 'products' and v_prod.id = any(o.product_ids)))
    loop
      v_amount := case when v_offer.discount_type = 'fixed'
                       then least(v_prod.price, v_offer.discount_value)
                       else v_prod.price * v_offer.discount_value / 100 end;
      if v_amount > v_best then v_best := v_amount; v_offer_title := v_offer.title; end if;
    end loop;

    v_after := round(v_prod.price - v_best, 2);
    v_unit := case when v_member
                   then round(v_after - round(v_after * v_settings.member_discount_percent / 100, 2), 2)
                   else v_after end;

    update public.products set stock = stock - v_qty where id = v_prod.id;

    v_subtotal := v_subtotal + v_prod.price * v_qty;
    v_total_items := v_total_items + v_unit * v_qty;
    v_lines := v_lines || jsonb_build_object(
      'product_id', v_prod.id, 'name', v_prod.name, 'image', v_prod.images[1],
      'size', v_item->>'size', 'qty', v_qty, 'base_price', v_prod.price,
      'unit_price', v_unit, 'line_total', round(v_unit * v_qty, 2), 'offer', v_offer_title);
  end loop;

  v_shipping := case when v_total_items >= v_settings.free_shipping_threshold then 0 else v_settings.shipping_flat_rate end;

  insert into public.orders (user_id, email, items, subtotal, discount, shipping_cost, total, shipping)
  values (auth.uid(), lower(p_email), v_lines, round(v_subtotal, 2), round(v_subtotal - v_total_items, 2),
          v_shipping, round(v_total_items + v_shipping, 2), p_shipping)
  returning * into v_order;
  return v_order;
end $$;

grant execute on function public.place_order(jsonb, jsonb, text) to anon, authenticated;

-- =====================================================================
-- Storage: bucket público "media" para imágenes y videos
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit)
values ('media', 'media', true, 104857600)  -- 100 MB por archivo
on conflict (id) do nothing;

create policy "media lectura publica" on storage.objects for select using (bucket_id = 'media');
create policy "media subida admin" on storage.objects for insert with check (bucket_id = 'media' and public.is_admin());
create policy "media edicion admin" on storage.objects for update using (bucket_id = 'media' and public.is_admin());
create policy "media borrado admin" on storage.objects for delete using (bucket_id = 'media' and public.is_admin());

-- Fila de ajustes por defecto
insert into public.settings (id) values (1) on conflict do nothing;
