import { GoogleGenAI, Type } from "@google/genai";
import type {
  ClothingCategory,
  ClothingItem,
  OutfitOption,
  RecommendResponse,
  Season,
  UserSettings,
  WeatherData,
} from "./types";

export function isGeminiConnected(): boolean {
  return Boolean(
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0
  );
}

function getGenAI(): GoogleGenAI {
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });
}

export interface AnalyzedClothing {
  name: string;
  category: ClothingCategory;
  sub_category: string;
  color: string;
  warmth: number;
  formality: number;
  rain_ok: boolean;
  seasons: Season[];
  style_note: string;
  usedAI: boolean;
}

const VALID_CATEGORIES: ClothingCategory[] = [
  "top",
  "bottom",
  "outer",
  "onepiece",
  "shoes",
  "bag",
  "accessory",
];

const VALID_SEASONS: Season[] = ["spring", "summer", "fall", "winter"];

export async function analyzeClothingImage(
  base64Data: string,
  mimeType: string
): Promise<AnalyzedClothing> {
  if (!isGeminiConnected()) {
    return {
      name: "새 의류 아이템",
      category: "top",
      sub_category: "티셔츠/니트",
      color: "무채색",
      warmth: 3,
      formality: 2,
      rain_ok: true,
      seasons: ["spring", "fall"],
      style_note:
        "Gemini API 키가 아직 연결되지 않아 기본값이 입력되었습니다. 정보를 직접 수정해 저장하세요.",
      usedAI: false,
    };
  }

  const ai = getGenAI();
  const prompt = `당신은 전문 패션 스타일리스트이자 의류 분류 AI입니다.
첨부된 의류(또는 신발/가방/악세서리) 이미지를 보고 한국어로 정확하게 분석해 JSON으로 반환하세요.
규칙:
- name: 색상과 종류가 드러나는 자연스러운 한국어 별칭 (예: "크림 케이블 니트", "네이비 울 맥코트", "블랙 와이드 슬랙스")
- category: 반드시 top, bottom, outer, onepiece, shoes, bag, accessory 중 하나
- sub_category: 구체적 품목명 (예: 맨투맨, 데님 팬츠, 트렌치코트, 로퍼, 크로스백)
- color: 눈에 띄는 메인 색상 (예: 네이비, 베이지, 차콜, 화이트)
- warmth: 보온성 1~5 정수 (1: 한여름 얇은 민소매/반팔/반바지/샌들, 2: 봄/초여름 얇은 셔츠/면티/얇은 바지, 3: 봄·가을 일반 니트/맨투맨/청바지/자켓, 4: 늦가을·초겨울 두꺼운 니트/울코트/기모, 5: 한겨울 패딩/두꺼운 롱코트/방한화)
- formality: 격식도 1~5 정수 (1: 트레이닝/홈웨어, 2: 편한 캐주얼, 3: 깔끔한 데일리/오피스 캐주얼, 4: 세미포멀/데이트/하객, 5: 정장/격식)
- rain_ok: 비 오는 날 입기 괜찮으면 true, 스웨이드/밝고 긴 바지/물에 약한 소재면 false
- seasons: 어울리는 계절 배열 (spring, summer, fall, winter 중 복수 선택)
- style_note: 핏, 소재 느낌, 어떤 옷과 잘 어울리는지 1~2문장 한국어 메모`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      {
        inlineData: {
          data: base64Data,
          mimeType: mimeType || "image/webp",
        },
      },
      prompt,
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          category: { type: Type.STRING },
          sub_category: { type: Type.STRING },
          color: { type: Type.STRING },
          warmth: { type: Type.INTEGER },
          formality: { type: Type.INTEGER },
          rain_ok: { type: Type.BOOLEAN },
          seasons: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          style_note: { type: Type.STRING },
        },
        required: [
          "name",
          "category",
          "sub_category",
          "color",
          "warmth",
          "formality",
          "rain_ok",
          "seasons",
          "style_note",
        ],
      },
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("AI 분석 응답이 비어 있습니다.");
  }

  const parsed = JSON.parse(text) as Partial<AnalyzedClothing>;
  const category = VALID_CATEGORIES.includes(
    parsed.category as ClothingCategory
  )
    ? (parsed.category as ClothingCategory)
    : "top";
  const seasons = (
    Array.isArray(parsed.seasons)
      ? parsed.seasons.filter((s): s is Season =>
          VALID_SEASONS.includes(s as Season)
        )
      : ["spring", "fall"]
  ) as Season[];

  return {
    name: parsed.name?.trim() || "새 의류",
    category,
    sub_category: parsed.sub_category?.trim() || "",
    color: parsed.color?.trim() || "",
    warmth: Math.min(5, Math.max(1, Math.round(Number(parsed.warmth) || 3))),
    formality: Math.min(
      5,
      Math.max(1, Math.round(Number(parsed.formality) || 3))
    ),
    rain_ok: typeof parsed.rain_ok === "boolean" ? parsed.rain_ok : true,
    seasons: seasons.length > 0 ? seasons : ["spring", "fall"],
    style_note: parsed.style_note?.trim() || "",
    usedAI: true,
  };
}

function getEffectiveTemp(weather: WeatherData, settings: UserSettings): number {
  const base = (weather.minTemp + weather.maxTemp) / 2;
  if (settings.temp_sensitivity === "cold_sensitive") return base - 3;
  if (settings.temp_sensitivity === "heat_sensitive") return base + 3;
  return base;
}

function filterClothesByWeather(
  available: ClothingItem[],
  weather: WeatherData,
  settings: UserSettings,
  pinnedSet: Set<string>
): ClothingItem[] {
  const effTemp = getEffectiveTemp(weather, settings);

  const filtered = available.filter((item) => {
    if (pinnedSet.has(item.id)) return true;

    // Accessories and bags are weather-flexible
    if (item.category === "bag" || item.category === "accessory") return true;

    // Very hot summer: exclude heavy winter pieces
    if (effTemp >= 25 && item.warmth >= 4) return false;
    if (effTemp >= 28 && item.category === "outer" && item.warmth >= 3)
      return false;

    // Freezing winter: exclude summer-only sleeveless/very thin outer/shoes
    if (effTemp <= 5 && item.warmth === 1 && item.category !== "top") {
      return false;
    }

    return true;
  });

  // Safety net: if filtering leaves too few items, return all available items
  return filtered.length >= 3 ? filtered : available;
}

function buildRuleBasedFallback(
  candidates: ClothingItem[],
  weather: WeatherData,
  tpo: string,
  pinnedIds: string[],
  settings: UserSettings
): OutfitOption[] {
  const pinnedItems = candidates.filter((c) => pinnedIds.includes(c.id));
  const effTemp = getEffectiveTemp(weather, settings);
  const targetWarmth =
    effTemp >= 25 ? 1 : effTemp >= 19 ? 2 : effTemp >= 12 ? 3 : effTemp >= 5 ? 4 : 5;
  const needOuter = effTemp <= 17 || weather.tempDiff >= 9;

  const targetFormality =
    tpo.includes("결혼") || tpo.includes("격식")
      ? 4.5
      : tpo.includes("출근") || tpo.includes("데이트")
      ? 3
      : 2;

  const scoreItem = (item: ClothingItem, variantOffset: number) => {
    const warmthPenalty = Math.abs(item.warmth - targetWarmth) * 2;
    const formalityPenalty = Math.abs(item.formality - targetFormality) * 1.5;
    const rainPenalty = weather.isRainy && !item.rain_ok ? 5 : 0;
    return warmthPenalty + formalityPenalty + rainPenalty + variantOffset;
  };

  const byCat = (cat: ClothingCategory) =>
    candidates
      .filter((c) => c.category === cat && !pinnedIds.includes(c.id))
      .sort((a, b) => scoreItem(a, 0) - scoreItem(b, 0));

  const tops = byCat("top");
  const bottoms = byCat("bottom");
  const outers = byCat("outer");
  const onepieces = byCat("onepiece");
  const shoes = byCat("shoes");
  const bags = byCat("bag");

  const makeOption = (idx: number): OutfitOption | null => {
    const chosen: ClothingItem[] = [...pinnedItems];
    const hasCat = (cat: ClothingCategory) =>
      chosen.some((c) => c.category === cat);

    if (!hasCat("onepiece")) {
      if (!hasCat("top") && tops.length > 0) {
        chosen.push(tops[idx % tops.length]);
      }
      if (!hasCat("bottom") && bottoms.length > 0) {
        chosen.push(bottoms[idx % bottoms.length]);
      }
      if (!hasCat("top") && !hasCat("bottom") && onepieces.length > 0) {
        chosen.push(onepieces[idx % onepieces.length]);
      }
    }

    if (needOuter && !hasCat("outer") && outers.length > 0) {
      chosen.push(outers[idx % outers.length]);
    }
    if (!hasCat("shoes") && shoes.length > 0) {
      chosen.push(shoes[idx % shoes.length]);
    }
    if (!hasCat("bag") && bags.length > 0) {
      chosen.push(bags[idx % bags.length]);
    }

    if (chosen.length === 0) return null;

    const titles = ["오늘의 베스트 밸런스", "조금 더 편한 대안 코디"];
    const tags = ["날씨 맞춤", "데일리 추천"];
    const weatherTip = weather.isRainy
      ? `강수확률 ${weather.rainProb}% — 비에 강한 아이템을 우선 고려하고 우산을 챙기세요.`
      : weather.tempDiff >= 9
      ? `일교차가 ${weather.tempDiff}℃로 큽니다. 벗기 편한 아우터를 활용하세요.`
      : `최저 ${weather.minTemp}℃ / 최고 ${weather.maxTemp}℃에 맞춘 보온 조합입니다.`;

    return {
      title: titles[idx] || `추천 코디 ${idx + 1}`,
      style_tag: tags[idx] || "추천",
      item_ids: chosen.map((c) => c.id),
      reason: `${tpo} 일정과 오늘 날씨(${weather.conditionText}, ${weather.minTemp}~${weather.maxTemp}℃)를 기준으로 보온성과 격식도를 맞춰 조합했습니다.${
        pinnedItems.length > 0
          ? ` 고정하신 [${pinnedItems.map((p) => p.name).join(", ")}]을(를) 중심으로 매치했습니다.`
          : ""
      }`,
      weather_tip: weatherTip,
    };
  };

  const results: OutfitOption[] = [];
  const opt1 = makeOption(0);
  if (opt1) results.push(opt1);
  if (candidates.length >= 4) {
    const opt2 = makeOption(1);
    if (
      opt2 &&
      JSON.stringify(opt2.item_ids) !== JSON.stringify(opt1?.item_ids)
    ) {
      results.push(opt2);
    }
  }
  return results;
}

export async function recommendOutfits(params: {
  clothes: ClothingItem[];
  weather: WeatherData;
  tpo: string;
  customNote: string;
  pinnedIds: string[];
  settings: UserSettings;
}): Promise<RecommendResponse> {
  const { clothes, weather, tpo, customNote, pinnedIds, settings } = params;

  // Step 1: Strictly exclude laundry & stored items
  const available = clothes.filter((c) => c.status === "available");
  if (available.length === 0) {
    return {
      outfits: [],
      usedAI: false,
      filteredCount: 0,
      totalAvailableCount: 0,
      notice:
        "착용 가능한 옷이 없습니다. 옷을 먼저 등록하거나 세탁 중인 옷을 복구해 주세요.",
    };
  }

  const validPinnedIds = pinnedIds.filter((id) =>
    available.some((c) => c.id === id)
  );
  const pinnedSet = new Set(validPinnedIds);
  const candidates = filterClothesByWeather(
    available,
    weather,
    settings,
    pinnedSet
  );

  if (!isGeminiConnected()) {
    const fallbackOutfits = buildRuleBasedFallback(
      candidates,
      weather,
      tpo,
      validPinnedIds,
      settings
    );
    return {
      outfits: fallbackOutfits,
      usedAI: false,
      filteredCount: candidates.length,
      totalAvailableCount: available.length,
      notice:
        "현재 기본 규칙 추천 모드입니다. .env.local에 무료 GEMINI_API_KEY를 설정하면 AI 스타일리스트가 컬러 조화와 TPO를 정교하게 분석해 드립니다.",
    };
  }

  const compactCloset = candidates.map((c) => ({
    id: c.id,
    name: c.name,
    category: c.category,
    sub_category: c.sub_category,
    color: c.color,
    warmth: c.warmth,
    formality: c.formality,
    rain_ok: c.rain_ok,
    style_note: c.style_note,
  }));

  const sensitivityKorean =
    settings.temp_sensitivity === "cold_sensitive"
      ? "추위를 많이 타는 편"
      : settings.temp_sensitivity === "heat_sensitive"
      ? "더위를 많이 타는 편"
      : "보통";

  const prompt = `당신은 사용자의 실제 옷장 속 옷만 사용해 코디를 완성하는 최고급 개인 퍼스널 스타일리스트입니다.

[사용자 프로필]
- 성별: ${settings.gender}
- 체질: ${sensitivityKorean}
- 선호 스타일: ${settings.preferred_style}

[오늘 날씨 (${weather.locationName})]
- 현재 기온: ${weather.currentTemp}℃ (체감 ${weather.feelsLike}℃)
- 최저/최고 기온: ${weather.minTemp}℃ / ${weather.maxTemp}℃ (일교차 ${weather.tempDiff}℃)
- 날씨 상태: ${weather.conditionText} (강수확률 ${weather.rainProb}%, 비 여부: ${weather.isRainy ? "예" : "아니오"}, 눈 여부: ${weather.isSnowy ? "예" : "아니오"})

[모임 장소 및 목적 (TPO)]
- 선택된 상황: ${tpo}
- 추가 요청: ${customNote || "없음"}

[반드시 포함해야 하는 고정(Pin) 아이템 ID]
${validPinnedIds.length > 0 ? JSON.stringify(validPinnedIds) : "없음"}

[사용 가능한 내 옷장 목록 (JSON)]
${JSON.stringify(compactCloset, null, 2)}

[작성 규칙]
1. 반드시 위 옷장 목록에 존재하는 id만 사용하세요. 존재하지 않는 id를 절대 만들지 마세요.
2. 고정(Pin) 아이템 ID가 지정되어 있다면, 추천하는 모든 코디 세트의 item_ids에 해당 고정 아이템 ID를 반드시 포함하고 그 옷에 가장 잘 어울리는 나머지 아이템을 매치하세요.
3. 코디 조합이 가능한 범위에서 서로 다른 분위기의 2~3개 코디 세트를 제안하세요 (옷 수가 적으면 가능한 최선의 1~2개만 제안).
4. 한 코디 세트에는 상의+하의(또는 원피스)를 기본으로, 기온/일교차에 필요하면 아우터, 그리고 보유한 신발/가방/악세서리를 조화롭게 포함하세요.
5. 비/눈 예보가 있으면 rain_ok가 false인 아이템은 가급적 피하고(고정 아이템 제외), 이유에 날씨 대응 팁을 적으세요.
6. reason은 컬러 매칭, TPO 적합성, 날씨 대응 이유를 자연스러운 한국어로 2~3문장 작성하세요.
7. weather_tip은 오늘 기온·일교차·강수 관련 한 줄 실용 조언으로 작성하세요.`;

  const ai = getGenAI();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          outfits: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                style_tag: { type: Type.STRING },
                item_ids: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                reason: { type: Type.STRING },
                weather_tip: { type: Type.STRING },
              },
              required: ["title", "style_tag", "item_ids", "reason", "weather_tip"],
            },
          },
        },
        required: ["outfits"],
      },
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("AI 코디 추천 응답이 비어 있습니다.");
  }

  const parsed = JSON.parse(text) as { outfits?: OutfitOption[] };
  const validIdSet = new Set(candidates.map((c) => c.id));

  const cleanedOutfits: OutfitOption[] = (parsed.outfits || [])
    .map((o) => {
      const uniqueIds = Array.from(
        new Set([
          ...validPinnedIds,
          ...(o.item_ids || []).filter((id) => validIdSet.has(id)),
        ])
      );
      return {
        title: o.title || "오늘의 추천 코디",
        style_tag: o.style_tag || "AI 추천",
        item_ids: uniqueIds,
        reason: o.reason || "",
        weather_tip: o.weather_tip || "",
      };
    })
    .filter((o) => o.item_ids.length > 0);

  return {
    outfits: cleanedOutfits,
    usedAI: true,
    filteredCount: candidates.length,
    totalAvailableCount: available.length,
  };
}
