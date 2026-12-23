# 내 옷장 AI (MyCloset AI) — 1인 개인용 스마트 옷장 PWA

집에 있는 옷을 사진으로 찍어 저장해 두고, **실시간 날씨 + 모임 장소(TPO)**에 맞춰 AI가 코디를 추천해 주는 **유지비 0원 개인용 모바일 웹앱(PWA)**입니다.

## 주요 기능
- **자동 배경 제거(누끼) + AI 자동 분류**: 사진을 찍거나 올리면 브라우저에서 무료로 배경을 제거하고, Google Gemini AI가 카테고리·색상·보온성·격식도·비 오는 날 착용 여부를 자동 분석합니다.
- **세탁 중 / 시즌 오프 관리**: 빨래 중인 옷이나 계절 지난 옷을 탭 한 번으로 전환하면 코디 추천에서 자동 제외됩니다. (`전체 복구` 지원)
- **특정 옷 1~2벌 고정(Pin) 추천**: 오늘 꼭 입고 싶은 옷을 고정하면 그 옷에 가장 잘 어울리는 나머지 아이템을 조합해 줍니다.
- **실시간 날씨 & 일교차 반영**: Open-Meteo 무료 날씨 API로 현재 기온·최저/최고·일교차·강수확률을 자동 반영합니다. (GPS 및 전국 도시 검색 지원)
- **부분 교체(Swap) & 즐겨찾기**: 추천된 코디 보드에서 마음에 안 드는 아이템 1개만 탭해 다른 옷으로 바로 교체할 수 있습니다.
- **개인 PIN 잠금**: 복잡한 회원가입 없이 환경변수 `APP_PIN` 하나로 나만 접속할 수 있습니다.

---

## 1. 로컬에서 바로 실행하기

> **참고 (Google Drive 폴더 사용 시)**: `H:\내 드라이브` 같은 Google Drive 가상 드라이브에서는 `npm install` 시 파일 잠금 오류가 발생할 수 있습니다. 로컬에서 직접 실행·빌드할 때는 이 폴더를 `C:\projects\my-closet-ai` 등 일반 로컬 디스크로 복사해 실행하거나, GitHub에 올려 Vercel에서 바로 배포하는 것을 권장합니다.

```bash
# 1) 환경변수 파일 생성
cp .env.example .env.local

# 2) 패키지 설치 및 실행
npm install
npm run dev
```

브라우저에서 `http://localhost:3000` 접속!
- `.env.local`을 비워두어도 **로컬 저장 모드 + 기본 규칙 추천**으로 즉시 테스트할 수 있습니다.

---

## 2. 무료 Gemini API 키 연결 (무료 티어)

1. [Google AI Studio](https://aistudio.google.com/apikey) 접속 후 Google 계정으로 로그인
2. **Create API Key** 클릭해 무료 API 키 발급
3. `.env.local` (또는 Vercel 환경변수)에 입력:
   ```env
   GEMINI_API_KEY=발급받은_키
   ```

---

## 3. 무료 Supabase 클라우드 DB & 이미지 저장소 연결

어디서나 스마트폰으로 접속하려면 무료 클라우드 DB(Supabase)를 연결합니다.

1. [Supabase](https://supabase.com)에서 무료 프로젝트 생성
2. 대시보드 왼쪽 **SQL Editor** 메뉴 열기 → 이 프로젝트의 `supabase/schema.sql` 전체 내용을 붙여넣고 **Run** 클릭
3. 대시보드 **Project Settings > API**에서 아래 두 값을 복사해 `.env.local` / Vercel 환경변수에 입력:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...
   ```

---

## 4. Vercel 무료 배포 & 스마트폰에 앱처럼 설치하기 (PWA)

1. 이 프로젝트 폴더를 GitHub 비공개(Private) 저장소에 업로드
2. [Vercel](https://vercel.com)에서 해당 저장소를 연결하고 **Environment Variables**에 아래 4개 입력:
   - `GEMINI_API_KEY`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `APP_PIN` (예: `1234` — 외부 접속 차단용 나만의 잠금 비밀번호)
3. **Deploy** 완료 후 생성된 `https://내주소.vercel.app` 으로 스마트폰 브라우저 접속
4. **스마트폰 홈 화면에 앱처럼 추가**:
   - **아이폰 (Safari)**: 하단 공유 버튼 → **홈 화면에 추가**
   - **안드로이드 (Chrome)**: 우측 상단 메뉴(⋮) → **홈 화면에 추가 / 앱 설치**
