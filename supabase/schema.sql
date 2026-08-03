-- ============================================================
-- Shopfront e-commerce schema for Supabase (Postgres)
-- Run this in Supabase Dashboard -> SQL Editor -> New query
-- ============================================================

-- 1. PROFILES (extends auth.users with app-specific data)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

-- Auto-create a profile row whenever a new auth user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, new.raw_user_meta_data->>'full_name', 'customer');
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. CATEGORIES
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique
);

-- 3. PRODUCTS
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  price numeric(10,2) not null check (price >= 0),
  image_url text,
  category_id uuid references public.categories(id) on delete set null,
  stock integer not null default 0 check (stock >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. ORDERS
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  total numeric(10,2) not null default 0,
  shipping_name text,
  shipping_address text,
  shipping_city text,
  shipping_postal_code text,
  shipping_phone text,
  created_at timestamptz not null default now()
);

-- 5. ORDER ITEMS
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  price numeric(10,2) not null
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Helper: is the current user an admin?
create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$ language sql security definer stable;

-- PROFILES policies
create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- CATEGORIES policies (public read, admin write)
create policy "Anyone can view categories"
  on public.categories for select
  using (true);

create policy "Admins can manage categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- PRODUCTS policies (public read active products, admin full access)
create policy "Anyone can view active products"
  on public.products for select
  using (is_active = true or public.is_admin());

create policy "Admins can manage products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

-- ORDERS policies (customers see only their own, admins see all)
create policy "Users can view their own orders"
  on public.orders for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Users can create their own orders"
  on public.orders for insert
  with check (auth.uid() = user_id);

create policy "Admins can update any order"
  on public.orders for update
  using (public.is_admin());

-- ORDER ITEMS policies
create policy "Users can view items of their own orders"
  on public.order_items for select
  using (
    exists (
      select 1 from public.orders
      where orders.id = order_items.order_id
      and (orders.user_id = auth.uid() or public.is_admin())
    )
  );

create policy "Users can insert items into their own orders"
  on public.order_items for insert
  with check (
    exists (
      select 1 from public.orders
      where orders.id = order_items.order_id
      and orders.user_id = auth.uid()
    )
  );

-- ============================================================
-- SEED DATA (sample categories + products, optional)
-- ============================================================

insert into public.categories (name, slug) values
  ('Apparel', 'apparel'),
  ('Footwear', 'footwear'),
  ('Accessories', 'accessories')
on conflict (slug) do nothing;

insert into public.products (name, slug, description, price, image_url, category_id, stock)
select
  'Classic Canvas Jacket', 'classic-canvas-jacket',
  'A durable canvas jacket built for everyday wear, lined with soft brushed cotton.',
  89.00, 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600',
  (select id from public.categories where slug = 'apparel'), 25
where not exists (select 1 from public.products where slug = 'classic-canvas-jacket');

insert into public.products (name, slug, description, price, image_url, category_id, stock)
select
  'Trail Runner Sneakers', 'trail-runner-sneakers',
  'Lightweight sneakers with responsive cushioning for city streets and light trails.',
  64.50, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600',
  (select id from public.categories where slug = 'footwear'), 40
where not exists (select 1 from public.products where slug = 'trail-runner-sneakers');

insert into public.products (name, slug, description, price, image_url, category_id, stock)
select
  'Leather Card Wallet', 'leather-card-wallet',
  'Slim full-grain leather wallet with room for six cards and folded bills.',
  32.00, 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=600',
  (select id from public.categories where slug = 'accessories'), 60
where not exists (select 1 from public.products where slug = 'leather-card-wallet');

-- ============================================================
-- Make yourself an admin (run manually after creating your account):
--
-- update public.profiles set role = 'admin' where id =
--   (select id from auth.users where email = 'you@example.com');
-- ============================================================
