import { apiFetch } from "@/lib/api-client";

// 深淵の墓標（slug abyss）のみんなの墓標と進み具合（doc-repo/03-api/api-design.md「Abyss API」）。
// ゲーム本体（src/app/abyss/_game/engine.ts）からも呼ぶ。武器と進み具合の中身は engine.ts の形のまま扱う

// GET で自分の冒険者の ID を送るヘッダー（URL に入れてログに残さないため）
const PLAYER_HEADER = "X-Abyss-Player";

/** 墓標の遺品（武器は engine.ts の武器の形） */
export type AbyssLoot = { gold: number; weapons: unknown[] };

export type AbyssFloorGrave = {
  id: string;
  name: string;
  message: string;
  style: string;
  x: number;
  y: number;
  own: boolean;
  hasLoot: boolean;
  takenBy: string | null;
};

export type AbyssFloorGraves = { graves: AbyssFloorGrave[]; stones: number };

export type AbyssNewGrave = {
  playerId: string;
  week: number;
  floor: number;
  x: number;
  y: number;
  message: string;
  style: string;
  loot: AbyssLoot;
};

export type AbyssTaken = AbyssLoot & { own: boolean };

export type AbyssMyGrave = {
  id: string;
  week: number;
  floor: number;
  hasLoot: boolean;
  takenBy: string | null;
  takenByOwner: boolean;
  takenAt: string | null;
};

export type AbyssCloudSave = { data: Record<string, unknown>; revision: number; updatedAt: string };

export function setAbyssName(playerId: string, name: string): Promise<{ name: string }> {
  return apiFetch(`/abyss/players/${encodeURIComponent(playerId)}`, { method: "PUT", json: { name } });
}

export function getAbyssGraves(week: number, floor: number, playerId: string): Promise<AbyssFloorGraves> {
  return apiFetch("/abyss/graves", { query: { week, floor }, headers: { [PLAYER_HEADER]: playerId } });
}

export function createAbyssGrave(grave: AbyssNewGrave): Promise<{ id: string; lootAccepted: boolean }> {
  return apiFetch("/abyss/graves", { method: "POST", json: grave });
}

// 先に拾われていたら ApiError（status 409・errorCode GRAVE_TAKEN。message に先に拾った人の名前）
export function takeAbyssGrave(graveId: string, playerId: string): Promise<AbyssTaken> {
  return apiFetch(`/abyss/graves/${encodeURIComponent(graveId)}/take`, { method: "POST", json: { playerId } });
}

export function getMyAbyssGraves(playerId: string): Promise<{ graves: AbyssMyGrave[] }> {
  return apiFetch("/abyss/my-graves", { headers: { [PLAYER_HEADER]: playerId } });
}

// ログインが必要。まだ保存していなければ ApiError（status 404）
export function getAbyssSave(): Promise<AbyssCloudSave> {
  return apiFetch("/abyss/save");
}

// revision はもとにした版（初めては null）。ほかの PC で先に保存されていたら ApiError（status 409・SAVE_CONFLICT）
export function putAbyssSave(data: unknown, revision: number | null): Promise<{ revision: number }> {
  return apiFetch("/abyss/save", { method: "PUT", json: { data, revision } });
}
