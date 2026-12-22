// つりざんまいのルール（React に依存しない）
import {
  ESCAPE_SPEED,
  FISH,
  NIBBLES_MAX,
  PULL_TENSION,
  REEL_SPEED,
  REEL_TENSION,
  RELAX_SPEED,
  SURGE_POWER,
  TENSION_MAX,
  WAIT_MAX,
  WAIT_MIN,
  type FishKind,
} from "@/app/play/[slug]/_games/tsuriZanmai/constants";

export type Catch = { kind: FishKind; size: number };

// 出やすさの重みで魚を選び、大きさを決める
export function pickFish(random: () => number = Math.random): Catch {
  const total = FISH.reduce((sum, fish) => sum + fish.weight, 0);
  let roll = random() * total;
  let kind = FISH[FISH.length - 1];
  for (const fish of FISH) {
    roll -= fish.weight;
    if (roll < 0) {
      kind = fish;
      break;
    }
  }
  const size = Math.round(kind.minSize + (kind.maxSize - kind.minSize) * random());
  return { kind, size };
}

// 点。大きさが範囲のどこかで 0.8〜1.2 倍、10点きざみ
export function pointsFor({ kind, size }: Catch): number {
  const ratio = kind.maxSize === kind.minSize ? 0.5 : (size - kind.minSize) / (kind.maxSize - kind.minSize);
  return Math.round((kind.points * (0.8 + 0.4 * ratio)) / 10) * 10;
}

// うきが沈むまでの時間と、フェイントの時刻（秒）
export function planWait(random: () => number = Math.random): { bite: number; nibbles: number[] } {
  const bite = WAIT_MIN + (WAIT_MAX - WAIT_MIN) * random();
  const count = Math.floor(random() * (NIBBLES_MAX + 1));
  const nibbles: number[] = [];
  for (let i = 0; i < count; i++) {
    // 沈む 0.35秒前までに、間をあけて
    const at = 0.3 + (bite - 0.65 - 0.3) * random();
    if (at > 0.3 && nibbles.every((other) => Math.abs(other - at) > 0.35)) nibbles.push(at);
  }
  return { bite, nibbles: nibbles.sort((a, b) => a - b) };
}

export type Reel = { tension: number; distance: number };

// 巻いている間の1コマ。surge: あばれているか
export function stepReel(reel: Reel, kind: FishKind, holding: boolean, surge: boolean, dt: number): Reel {
  const pull = kind.strength * (surge ? SURGE_POWER : 1);
  if (holding) {
    return {
      tension: reel.tension + (REEL_TENSION + PULL_TENSION * pull) * dt,
      distance: Math.max(0, reel.distance - REEL_SPEED * dt),
    };
  }
  return {
    tension: Math.max(0, reel.tension - RELAX_SPEED * dt),
    distance: reel.distance + ESCAPE_SPEED * pull * dt,
  };
}

export const isSnapped = (reel: Reel) => reel.tension >= TENSION_MAX;
