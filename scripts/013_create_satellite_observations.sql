-- Satellite observations storage for Sentinel-2 processing
create table if not exists public.satellite_observations (
  id uuid primary key default gen_random_uuid(),
  field_id uuid not null references public.fields(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  scene_id text not null,
  product_id text,
  observed_at timestamp with time zone not null,
  ndvi numeric,
  evi numeric,
  ndwi numeric,
  savi numeric,
  cloud_cover numeric,
  quicklook_url text,
  mask_url text,
  stats jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(field_id, scene_id)
);

create table if not exists public.satellite_error_logs (
  id bigserial primary key,
  user_id uuid references public.profiles(id) on delete set null,
  field_id uuid references public.fields(id) on delete set null,
  context text,
  error_message text not null,
  metadata jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.satellite_observations enable row level security;
alter table public.satellite_error_logs enable row level security;

create policy "Users can manage their satellite observations"
  on public.satellite_observations
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Managers can view satellite observations"
  on public.satellite_observations
  for select
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role in ('manager', 'engineer')
    )
  );

create policy "Users can insert satellite error logs"
  on public.satellite_error_logs
  for insert
  with check (auth.uid() is not null);

create policy "Admins can view satellite error logs"
  on public.satellite_error_logs
  for select
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role in ('admin', 'manager')
    )
  );
