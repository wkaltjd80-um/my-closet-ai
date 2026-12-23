-- ============================================================
-- 내 옷장 AI (MyCloset AI) - Supabase 초기 테이블 & 스토리지 설정
-- Supabase 대시보드 > SQL Editor 에 전체 붙여넣고 Run 을 누르세요.
-- ============================================================

-- 1. 내 옷장 테이블
create table if not exists public.clothes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  image_url text not null,
  category text not null check (category in ('top', 'bottom', 'outer', 'onepiece', 'shoes', 'bag', 'accessory')),
  sub_category text not null default '',
  color text not null default '',
  warmth smallint not null default 3 check (warmth between 1 and 5),
  formality smallint not null default 3 check (formality between 1 and 5),
  rain_ok boolean not null default true,
  seasons text[] not null default array['spring', 'fall'],
  style_note text not null default '',
  status text not null default 'available' check (status in ('available', 'laundry', 'stored')),
  created_at timestamptz not null default now()
);

-- 2. 개인 프로필 설정 테이블 (1인 전용 단일 행 id=1)
create table if not exists public.user_settings (
  id integer primary key default 1 check (id = 1),
  gender text not null default '무관',
  temp_sensitivity text not null default 'normal' check (temp_sensitivity in ('cold_sensitive', 'normal', 'heat_sensitive')),
  preferred_style text not null default '깔끔하고 자연스러운 데일리 캐주얼',
  default_location jsonb not null default '{"name": "서울", "lat": 37.5665, "lon": 126.978}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.user_settings (id)
values (1)
on conflict (id) do nothing;

-- 3. 저장된 코디 즐겨찾기 테이블
create table if not exists public.saved_outfits (
  id uuid primary key default gen_random_uuid(),
  date date not null default current_date,
  title text not null,
  tpo text not null,
  weather_summary text not null default '',
  item_ids uuid[] not null default '{}',
  ai_reason text not null default '',
  weather_tip text not null default '',
  created_at timestamptz not null default now()
);

-- 4. 옷 이미지 저장용 공개 Storage 버킷 생성
insert into storage.buckets (id, name, public)
values ('clothes', 'clothes', true)
on conflict (id) do nothing;

-- (참고) 이 앱은 서버 API에서 SUPABASE_SERVICE_ROLE_KEY를 사용하므로
-- RLS를 켜두어도 서버에서만 안전하게 접근할 수 있습니다.
alter table public.clothes enable row level security;
alter table public.user_settings enable row level security;
alter table public.saved_outfits enable row level security;
