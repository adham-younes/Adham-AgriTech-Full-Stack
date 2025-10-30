-- Field collaboration hub artifacts
create table if not exists public.field_collaborations (
  id uuid primary key default gen_random_uuid(),
  field_id uuid not null references public.fields(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  author_name text not null,
  author_role text,
  type text not null default 'note' check (type in ('note', 'image', 'alert')),
  note text,
  image_data text,
  shared_with uuid[] default '{}'::uuid[],
  metadata jsonb default '{}'::jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create trigger handle_field_collaborations_updated_at
  before update on public.field_collaborations
  for each row
  execute function public.handle_updated_at();

alter table public.field_collaborations enable row level security;

create policy "Users can view collaboration entries for their fields"
  on public.field_collaborations for select
  using (
    exists (
      select 1 from public.fields
      join public.farms on farms.id = fields.farm_id
      where fields.id = field_collaborations.field_id
      and farms.owner_id = auth.uid()
    )
    or field_collaborations.shared_with @> array[auth.uid()]
    or field_collaborations.author_id = auth.uid()
  );

create policy "Users can insert collaboration entries for their fields"
  on public.field_collaborations for insert
  with check (
    exists (
      select 1 from public.fields
      join public.farms on farms.id = fields.farm_id
      where fields.id = field_id
      and farms.owner_id = auth.uid()
    )
    or auth.uid() = author_id
  );

create policy "Users can update collaboration entries they created"
  on public.field_collaborations for update
  using (author_id = auth.uid());

create policy "Users can delete collaboration entries they created"
  on public.field_collaborations for delete
  using (author_id = auth.uid());
