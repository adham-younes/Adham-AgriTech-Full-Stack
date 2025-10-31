-- Ensure reports table contains metadata fields used by the dashboard UI
alter table if exists public.reports
  add column if not exists title_ar text,
  add column if not exists start_date date,
  add column if not exists end_date date,
  add column if not exists data jsonb,
  add column if not exists file_url text;

-- Seed featured knowledge assets so they surface in /dashboard/reports
with existing_user as (
  select id
  from public.profiles
  order by created_at
  limit 1
)
insert into public.reports (id, user_id, title, title_ar, report_type, start_date, end_date, data, file_url, created_at)
select
  'b73d1b66-4f9b-4f5e-8a9c-8746bbde1f01'::uuid,
  existing_user.id,
  'Precision Irrigation Benchmark 2025',
  'المعيار المرجعي للري الدقيق 2025',
  'irrigation',
  date '2024-10-01',
  date '2024-12-31',
  jsonb_build_object(
    'summary', 'Water savings achieved via sensor-guided drip pilots delivered with ICBA and CGIAR partners.',
    'source', 'ICBA & CGIAR (2024) Precision irrigation trials',
    'language', 'bilingual',
    'download_url', 'https://www.biosaline.org/sites/default/files/2024-02/precision-irrigation-trials.pdf'
  ),
  'https://www.biosaline.org/sites/default/files/2024-02/precision-irrigation-trials.pdf',
  timezone('utc'::text, now())
from existing_user
where not exists (
  select 1 from public.reports where id = 'b73d1b66-4f9b-4f5e-8a9c-8746bbde1f01'
);

with existing_user as (
  select id
  from public.profiles
  order by created_at
  limit 1
)
insert into public.reports (id, user_id, title, title_ar, report_type, start_date, end_date, data, file_url, created_at)
select
  '3f4be2f5-9a03-4f11-b87e-325a1c9bbbc7'::uuid,
  existing_user.id,
  'Sentinel Seasonal Crop Monitor Q1 2025',
  'مراقب محاصيل Sentinel الموسمي - الربع الأول 2025',
  'crop_monitoring',
  date '2024-12-01',
  date '2025-03-31',
  jsonb_build_object(
    'summary', 'Joint JRC and GEOGLAM bulletin integrating NDVI anomalies, soil moisture deficits, and rainfall departures.',
    'source', 'JRC & GEOGLAM (2025) Global Crop Monitor',
    'language', 'bilingual',
    'download_url', 'https://mars.jrc.ec.europa.eu/asap/documents/CropMonitor_Global_2025_01.pdf'
  ),
  'https://mars.jrc.ec.europa.eu/asap/documents/CropMonitor_Global_2025_01.pdf',
  timezone('utc'::text, now())
from existing_user
where not exists (
  select 1 from public.reports where id = '3f4be2f5-9a03-4f11-b87e-325a1c9bbbc7'
);
