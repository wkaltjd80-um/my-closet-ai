import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  DEFAULT_SETTINGS,
  type ClothingItem,
  type SavedOutfit,
  type UserSettings,
} from "./types";

interface LocalDB {
  clothes: ClothingItem[];
  settings: UserSettings;
  saved_outfits: SavedOutfit[];
}

const LOCAL_DATA_DIR = path.join(process.cwd(), ".local-data");
const LOCAL_DB_FILE = path.join(LOCAL_DATA_DIR, "db.json");
const LOCAL_UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

let supabaseClient: SupabaseClient | null = null;

export function getStorageMode(): "supabase" | "local" {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return url && key ? "supabase" : "local";
}

function getSupabase(): SupabaseClient {
  if (!supabaseClient) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!.trim();
    const key = (
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!.trim()
    );
    supabaseClient = createClient(url, key, {
      auth: { persistSession: false },
    });
  }
  return supabaseClient;
}

async function readLocalDB(): Promise<LocalDB> {
  try {
    const raw = await fs.readFile(LOCAL_DB_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<LocalDB>;
    return {
      clothes: Array.isArray(parsed.clothes) ? parsed.clothes : [],
      settings: parsed.settings
        ? { ...DEFAULT_SETTINGS, ...parsed.settings }
        : { ...DEFAULT_SETTINGS },
      saved_outfits: Array.isArray(parsed.saved_outfits)
        ? parsed.saved_outfits
        : [],
    };
  } catch {
    return {
      clothes: [],
      settings: { ...DEFAULT_SETTINGS },
      saved_outfits: [],
    };
  }
}

async function writeLocalDB(db: LocalDB): Promise<void> {
  await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
  await fs.writeFile(LOCAL_DB_FILE, JSON.stringify(db, null, 2), "utf-8");
}

export async function uploadClothingImage(
  buffer: Buffer,
  mimeType: string
): Promise<string> {
  const ext =
    mimeType === "image/png"
      ? "png"
      : mimeType === "image/jpeg" || mimeType === "image/jpg"
      ? "jpg"
      : "webp";
  const fileName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

  if (getStorageMode() === "supabase") {
    const sb = getSupabase();
    const { error } = await sb.storage.from("clothes").upload(fileName, buffer, {
      contentType: mimeType || "image/webp",
      upsert: false,
    });
    if (error) {
      throw new Error(`Supabase 이미지 업로드 실패: ${error.message}`);
    }
    const { data } = sb.storage.from("clothes").getPublicUrl(fileName);
    return data.publicUrl;
  }

  await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(LOCAL_UPLOAD_DIR, fileName), buffer);
  return `/uploads/${fileName}`;
}

export async function getClothes(): Promise<ClothingItem[]> {
  if (getStorageMode() === "supabase") {
    const sb = getSupabase();
    const { data, error } = await sb
      .from("clothes")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as ClothingItem[];
  }

  const db = await readLocalDB();
  return db.clothes.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export async function addClothing(
  input: Omit<ClothingItem, "id" | "created_at">
): Promise<ClothingItem> {
  if (getStorageMode() === "supabase") {
    const sb = getSupabase();
    const { data, error } = await sb
      .from("clothes")
      .insert(input)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as ClothingItem;
  }

  const db = await readLocalDB();
  const item: ClothingItem = {
    ...input,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  db.clothes.unshift(item);
  await writeLocalDB(db);
  return item;
}

export async function updateClothing(
  id: string,
  patch: Partial<Omit<ClothingItem, "id" | "created_at">>
): Promise<ClothingItem | null> {
  if (getStorageMode() === "supabase") {
    const sb = getSupabase();
    const { data, error } = await sb
      .from("clothes")
      .update(patch)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as ClothingItem;
  }

  const db = await readLocalDB();
  const idx = db.clothes.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  db.clothes[idx] = { ...db.clothes[idx], ...patch };
  await writeLocalDB(db);
  return db.clothes[idx];
}

export async function deleteClothing(id: string): Promise<boolean> {
  if (getStorageMode() === "supabase") {
    const sb = getSupabase();
    const { data: existing } = await sb
      .from("clothes")
      .select("image_url")
      .eq("id", id)
      .single();

    const { error } = await sb.from("clothes").delete().eq("id", id);
    if (error) throw new Error(error.message);

    if (existing?.image_url) {
      const parts = existing.image_url.split("/clothes/");
      if (parts[1]) {
        await sb.storage.from("clothes").remove([parts[1]]).catch(() => {});
      }
    }
    return true;
  }

  const db = await readLocalDB();
  const target = db.clothes.find((c) => c.id === id);
  if (!target) return false;
  db.clothes = db.clothes.filter((c) => c.id !== id);
  await writeLocalDB(db);

  if (target.image_url.startsWith("/uploads/")) {
    const filePath = path.join(process.cwd(), "public", target.image_url);
    await fs.unlink(filePath).catch(() => {});
  }
  return true;
}

export async function restoreAllLaundry(): Promise<number> {
  if (getStorageMode() === "supabase") {
    const sb = getSupabase();
    const { data, error } = await sb
      .from("clothes")
      .update({ status: "available" })
      .eq("status", "laundry")
      .select("id");
    if (error) throw new Error(error.message);
    return data?.length ?? 0;
  }

  const db = await readLocalDB();
  let count = 0;
  db.clothes = db.clothes.map((c) => {
    if (c.status === "laundry") {
      count += 1;
      return { ...c, status: "available" };
    }
    return c;
  });
  await writeLocalDB(db);
  return count;
}

export async function getSettings(): Promise<UserSettings> {
  if (getStorageMode() === "supabase") {
    const sb = getSupabase();
    const { data, error } = await sb
      .from("user_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return { ...DEFAULT_SETTINGS };
    return {
      ...DEFAULT_SETTINGS,
      ...data,
    } as UserSettings;
  }

  const db = await readLocalDB();
  return db.settings;
}

export async function updateSettings(
  patch: Partial<Omit<UserSettings, "id">>
): Promise<UserSettings> {
  const current = await getSettings();
  const next: UserSettings = {
    ...current,
    ...patch,
    id: 1,
  };

  if (getStorageMode() === "supabase") {
    const sb = getSupabase();
    const { data, error } = await sb
      .from("user_settings")
      .upsert({ ...next, updated_at: new Date().toISOString() })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as UserSettings;
  }

  const db = await readLocalDB();
  db.settings = next;
  await writeLocalDB(db);
  return next;
}

export async function getSavedOutfits(): Promise<SavedOutfit[]> {
  if (getStorageMode() === "supabase") {
    const sb = getSupabase();
    const { data, error } = await sb
      .from("saved_outfits")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) throw new Error(error.message);
    return (data ?? []) as SavedOutfit[];
  }

  const db = await readLocalDB();
  return db.saved_outfits.slice(0, 30);
}

export async function saveOutfit(
  input: Omit<SavedOutfit, "id" | "created_at">
): Promise<SavedOutfit> {
  if (getStorageMode() === "supabase") {
    const sb = getSupabase();
    const { data, error } = await sb
      .from("saved_outfits")
      .insert(input)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as SavedOutfit;
  }

  const db = await readLocalDB();
  const saved: SavedOutfit = {
    ...input,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  db.saved_outfits.unshift(saved);
  await writeLocalDB(db);
  return saved;
}

export async function deleteSavedOutfit(id: string): Promise<boolean> {
  if (getStorageMode() === "supabase") {
    const sb = getSupabase();
    const { error } = await sb.from("saved_outfits").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return true;
  }

  const db = await readLocalDB();
  db.saved_outfits = db.saved_outfits.filter((o) => o.id !== id);
  await writeLocalDB(db);
  return true;
}
