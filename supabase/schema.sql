-- Run in Supabase SQL editor.
create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'user' check (role in ('admin', 'user')),
  is_blocked boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null,
  description text,
  slug text,
  meta_title text,
  meta_description text,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  slug text,
  meta_title text,
  meta_description text,
  price numeric(12,2) not null check (price >= 0),
  image_url text,
  stock integer not null default 0 check (stock >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  customer_email text not null,
  customer_phone text,
  shipping_address jsonb not null,
  subtotal numeric(12,2) not null check (subtotal >= 0),
  shipping numeric(12,2) not null default 0 check (shipping >= 0),
  tax numeric(12,2) not null default 0 check (tax >= 0),
  total numeric(12,2) not null check (total >= 0),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  shipping_status text not null default 'pending' check (shipping_status in ('pending', 'packed', 'shipped', 'delivered')),
  courier_name text,
  tracking_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  price numeric(12,2) not null check (price >= 0),
  quantity integer not null check (quantity > 0),
  line_total numeric(12,2) not null check (line_total >= 0)
);

-- Migration support from old *_cents columns
alter table public.stores add column if not exists slug text;
alter table public.stores add column if not exists meta_title text;
alter table public.stores add column if not exists meta_description text;

alter table public.products add column if not exists price numeric(12,2);
alter table public.products add column if not exists slug text;
alter table public.products add column if not exists meta_title text;
alter table public.products add column if not exists meta_description text;
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public' and table_name = 'products' and column_name = 'price_cents'
  ) then
    execute 'update public.products set price = round((price_cents::numeric / 100.0), 2) where price is null and price_cents is not null';
    execute 'alter table public.products alter column price_cents drop not null';
  end if;
end
$$;
alter table public.products alter column price set default 0;
update public.products set price = 0 where price is null;
alter table public.products alter column price set not null;
alter table public.products drop constraint if exists products_price_check;
alter table public.products add constraint products_price_check check (price >= 0);

alter table public.orders add column if not exists subtotal numeric(12,2);
alter table public.orders add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.orders add column if not exists shipping numeric(12,2);
alter table public.orders add column if not exists tax numeric(12,2);
alter table public.orders add column if not exists total numeric(12,2);
alter table public.orders add column if not exists shipping_status text;
alter table public.orders add column if not exists courier_name text;
alter table public.orders add column if not exists tracking_id text;
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public' and table_name = 'orders' and column_name = 'subtotal_cents'
  ) then
    execute 'update public.orders set
      subtotal = round((subtotal_cents::numeric / 100.0), 2),
      shipping = round((shipping_cents::numeric / 100.0), 2),
      tax = round((tax_cents::numeric / 100.0), 2),
      total = round((total_cents::numeric / 100.0), 2)
      where subtotal is null and subtotal_cents is not null';
    execute 'alter table public.orders alter column subtotal_cents drop not null';
    execute 'alter table public.orders alter column shipping_cents drop not null';
    execute 'alter table public.orders alter column tax_cents drop not null';
    execute 'alter table public.orders alter column total_cents drop not null';
  end if;
end
$$;
update public.orders set shipping_status = 'pending' where shipping_status is null;
alter table public.orders alter column subtotal set default 0;
alter table public.orders alter column shipping set default 0;
alter table public.orders alter column tax set default 0;
alter table public.orders alter column total set default 0;
update public.orders set subtotal = 0 where subtotal is null;
update public.orders set shipping = 0 where shipping is null;
update public.orders set tax = 0 where tax is null;
update public.orders set total = 0 where total is null;
alter table public.orders alter column subtotal set not null;
alter table public.orders alter column shipping set not null;
alter table public.orders alter column tax set not null;
alter table public.orders alter column total set not null;
alter table public.orders alter column payment_status set default 'pending';
update public.orders set payment_status = 'pending' where payment_status is null or payment_status = 'mock_paid';
alter table public.orders alter column payment_status set not null;
alter table public.orders alter column shipping_status set default 'pending';
alter table public.orders alter column shipping_status set not null;
alter table public.orders drop constraint if exists orders_subtotal_check;
alter table public.orders add constraint orders_subtotal_check check (subtotal >= 0);
alter table public.orders drop constraint if exists orders_shipping_check;
alter table public.orders add constraint orders_shipping_check check (shipping >= 0);
alter table public.orders drop constraint if exists orders_tax_check;
alter table public.orders add constraint orders_tax_check check (tax >= 0);
alter table public.orders drop constraint if exists orders_total_check;
alter table public.orders add constraint orders_total_check check (total >= 0);
alter table public.orders drop constraint if exists orders_payment_status_check;
alter table public.orders add constraint orders_payment_status_check check (payment_status in ('pending', 'paid', 'failed', 'refunded'));
alter table public.orders drop constraint if exists orders_shipping_status_check;
alter table public.orders add constraint orders_shipping_status_check check (shipping_status in ('pending', 'packed', 'shipped', 'delivered'));

alter table public.order_items add column if not exists price numeric(12,2);
alter table public.order_items add column if not exists line_total numeric(12,2);
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public' and table_name = 'order_items' and column_name = 'price_cents'
  ) then
    execute 'update public.order_items set
      price = round((price_cents::numeric / 100.0), 2),
      line_total = round((line_total_cents::numeric / 100.0), 2)
      where price is null and price_cents is not null';
    execute 'alter table public.order_items alter column price_cents drop not null';
    execute 'alter table public.order_items alter column line_total_cents drop not null';
  end if;
end
$$;
alter table public.order_items alter column price set default 0;
alter table public.order_items alter column line_total set default 0;
update public.order_items set price = 0 where price is null;
update public.order_items set line_total = 0 where line_total is null;
alter table public.order_items alter column price set not null;
alter table public.order_items alter column line_total set not null;
alter table public.order_items drop constraint if exists order_items_price_check;
alter table public.order_items add constraint order_items_price_check check (price >= 0);
alter table public.order_items drop constraint if exists order_items_line_total_check;
alter table public.order_items add constraint order_items_line_total_check check (line_total >= 0);

create index if not exists products_store_id_idx on public.products(store_id);
create index if not exists orders_store_id_idx on public.orders(store_id);
create index if not exists orders_user_id_idx on public.orders(user_id);
create index if not exists order_items_order_id_idx on public.order_items(order_id);
create unique index if not exists stores_slug_unique_idx on public.stores(slug) where slug is not null;
create unique index if not exists products_store_slug_unique_idx on public.products(store_id, slug) where slug is not null;

alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.profiles enable row level security;

drop function if exists public.handle_new_user_profile() cascade;
create function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id)
  values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute function public.handle_new_user_profile();

insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

-- Store policies
drop policy if exists "profiles self read" on public.profiles;
create policy "profiles self read"
on public.profiles for select
to authenticated
using (id = auth.uid());

drop policy if exists "profiles self insert" on public.profiles;
create policy "profiles self insert"
on public.profiles for insert
to authenticated
with check (id = auth.uid());

drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self update"
on public.profiles for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists "store public read" on public.stores;
create policy "store public read"
on public.stores for select
using (true);

drop policy if exists "store owner insert" on public.stores;
create policy "store owner insert"
on public.stores for insert
to authenticated
with check (
  auth.uid() = owner_id
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.is_blocked = false
  )
);

drop policy if exists "store owner update" on public.stores;
create policy "store owner update"
on public.stores for update
to authenticated
using (auth.uid() = owner_id)
with check (auth.uid() = owner_id);

drop policy if exists "store owner delete" on public.stores;
create policy "store owner delete"
on public.stores for delete
to authenticated
using (auth.uid() = owner_id);

-- Product policies
drop policy if exists "product public read" on public.products;
create policy "product public read"
on public.products for select
using (true);

drop policy if exists "product owner insert" on public.products;
create policy "product owner insert"
on public.products for insert
to authenticated
with check (
  exists (
    select 1 from public.stores s
    where s.id = store_id and s.owner_id = auth.uid()
  )
);

drop policy if exists "product owner update" on public.products;
create policy "product owner update"
on public.products for update
to authenticated
using (
  exists (
    select 1 from public.stores s
    where s.id = products.store_id and s.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.stores s
    where s.id = products.store_id and s.owner_id = auth.uid()
  )
);

drop policy if exists "product owner delete" on public.products;
create policy "product owner delete"
on public.products for delete
to authenticated
using (
  exists (
    select 1 from public.stores s
    where s.id = products.store_id and s.owner_id = auth.uid()
  )
);

-- Order policies
drop policy if exists "order owner read" on public.orders;
create policy "order owner read"
on public.orders for select
to authenticated
using (
  exists (
    select 1 from public.stores s
    where s.id = orders.store_id and s.owner_id = auth.uid()
  )
);

drop policy if exists "order user read own" on public.orders;
create policy "order user read own"
on public.orders for select
to authenticated
using (orders.user_id = auth.uid());

drop policy if exists "order authenticated insert own" on public.orders;
create policy "order authenticated insert own"
on public.orders for insert
to authenticated
with check (
  user_id = auth.uid()
  and exists (select 1 from public.stores s where s.id = store_id)
);

-- Order item policies
drop policy if exists "order item owner read" on public.order_items;
create policy "order item owner read"
on public.order_items for select
to authenticated
using (
  exists (
    select 1
    from public.orders o
    join public.stores s on s.id = o.store_id
    where o.id = order_items.order_id and s.owner_id = auth.uid()
  )
);

drop policy if exists "order item guest insert" on public.order_items;
create policy "order item guest insert"
on public.order_items for insert
to anon, authenticated
with check (
  exists (select 1 from public.orders o where o.id = order_id)
);

-- Storage bucket for product images
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "public can read product images" on storage.objects;
create policy "public can read product images"
on storage.objects for select
using (bucket_id = 'product-images');

drop policy if exists "auth users upload own folder" on storage.objects;
create policy "auth users upload own folder"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'product-images'
  and split_part(name, '/', 1) = auth.uid()::text
);

drop policy if exists "auth users update own folder" on storage.objects;
create policy "auth users update own folder"
on storage.objects for update
to authenticated
using (
  bucket_id = 'product-images'
  and split_part(name, '/', 1) = auth.uid()::text
)
with check (
  bucket_id = 'product-images'
  and split_part(name, '/', 1) = auth.uid()::text
);

drop policy if exists "auth users delete own folder" on storage.objects;
create policy "auth users delete own folder"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'product-images'
  and split_part(name, '/', 1) = auth.uid()::text
);
