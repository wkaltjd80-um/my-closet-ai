export type ClothingCategory =
  | "top"
  | "bottom"
  | "outer"
  | "onepiece"
  | "shoes"
  | "bag"
  | "accessory";

export type ClothingStatus = "available" | "laundry" | "stored";

export type Season = "spring" | "summer" | "fall" | "winter";

export type TempSensitivity = "cold_sensitive" | "normal" | "heat_sensitive";

export interface LocationInfo {
  name: string;
  lat: number;
  lon: number;
}

export interface ClothingItem {
  id: string;
  name: string;
  image_url: string;
  category: ClothingCategory;
  sub_category: string;
  color: string;
  warmth: number; // 1 (매우 얇음) ~ 5 (한겨울 방한)
  formality: number; // 1 (홈웨어/편함) ~ 5 (포멀/정장)
  rain_ok: boolean;
  seasons: Season[];
  style_note: string;
  status: ClothingStatus;
  created_at: string;
}

export interface UserSettings {
  id: number;
  gender: string;
  temp_sensitivity: TempSensitivity;
  preferred_style: string;
  default_location: LocationInfo;
}

export interface SavedOutfit {
  id: string;
  date: string;
  title: string;
  tpo: string;
  weather_summary: string;
  item_ids: string[];
  ai_reason: string;
  weather_tip: string;
  created_at: string;
}

export interface WeatherData {
  locationName: string;
  lat: number;
  lon: number;
  currentTemp: number;
  feelsLike: number;
  minTemp: number;
  maxTemp: number;
  tempDiff: number;
  rainProb: number;
  weatherCode: number;
  conditionText: string;
  isRainy: boolean;
  isSnowy: boolean;
  windSpeed: number;
  updatedAt: string;
}

export interface OutfitOption {
  title: string;
  style_tag: string;
  item_ids: string[];
  reason: string;
  weather_tip: string;
}

export interface RecommendResponse {
  outfits: OutfitOption[];
  usedAI: boolean;
  filteredCount: number;
  totalAvailableCount: number;
  notice?: string;
}

export interface SystemStatus {
  storageMode: "supabase" | "local";
  geminiConnected: boolean;
  pinEnabled: boolean;
}

export const CATEGORY_LABELS: Record<ClothingCategory, string> = {
  outer: "아우터",
  top: "상의",
  bottom: "하의",
  onepiece: "원피스/세트",
  shoes: "신발",
  bag: "가방",
  accessory: "악세서리",
};

export const CATEGORY_ORDER: ClothingCategory[] = [
  "outer",
  "top",
  "bottom",
  "onepiece",
  "shoes",
  "bag",
  "accessory",
];

export const STATUS_LABELS: Record<ClothingStatus, string> = {
  available: "착용 가능",
  laundry: "세탁 중",
  stored: "시즌 오프",
};

export const SEASON_LABELS: Record<Season, string> = {
  spring: "봄",
  summer: "여름",
  fall: "가을",
  winter: "겨울",
};

export const WARMTH_LABELS: Record<number, string> = {
  1: "1 · 한여름/초경량",
  2: "2 · 얇음/간절기",
  3: "3 · 보통/봄가을",
  4: "4 · 도톰/초겨울",
  5: "5 · 한겨울 방한",
};

export const FORMALITY_LABELS: Record<number, string> = {
  1: "1 · 편한 일상",
  2: "2 · 캐주얼",
  3: "3 · 스마트 캐주얼",
  4: "4 · 세미 포멀",
  5: "5 · 포멀/격식",
};

export const TPO_PRESETS = [
  { id: "work", label: "출근 / 오피스", formality: 3.5 },
  { id: "friends", label: "친구 모임", formality: 2 },
  { id: "date", label: "데이트", formality: 3 },
  { id: "wedding", label: "결혼식 / 하객", formality: 4.5 },
  { id: "formal", label: "격식 있는 자리", formality: 4.5 },
  { id: "cafe", label: "카페 / 가벼운 외출", formality: 2 },
  { id: "outdoor", label: "야외 활동 / 여행", formality: 1.5 },
] as const;

export const DEFAULT_LOCATION: LocationInfo = {
  name: "서울",
  lat: 37.5665,
  lon: 126.978,
};

export const KOREA_MAJOR_CITIES: LocationInfo[] = [
  { name: "서울", lat: 37.5665, lon: 126.978 },
  { name: "강남 / 서초", lat: 37.4979, lon: 127.0276 },
  { name: "성수 / 건대", lat: 37.5446, lon: 127.056 },
  { name: "홍대 / 마포", lat: 37.5563, lon: 126.922 },
  { name: "판교 / 분당", lat: 37.3948, lon: 127.1112 },
  { name: "인천", lat: 37.4563, lon: 126.7052 },
  { name: "수원", lat: 37.2636, lon: 127.0286 },
  { name: "대전", lat: 36.3504, lon: 127.3845 },
  { name: "대구", lat: 35.8714, lon: 128.6014 },
  { name: "부산", lat: 35.1796, lon: 129.0756 },
  { name: "광주", lat: 35.1595, lon: 126.8526 },
  { name: "제주", lat: 33.4996, lon: 126.5312 },
];

export const DEFAULT_SETTINGS: UserSettings = {
  id: 1,
  gender: "무관",
  temp_sensitivity: "normal",
  preferred_style: "깔끔하고 자연스러운 데일리 캐주얼",
  default_location: DEFAULT_LOCATION,
};
