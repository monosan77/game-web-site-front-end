import { useCallback, useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import {
  addPopup,
  addRing,
  burst,
  createCanvasEffects,
  shake,
  updateCanvasEffects,
  type CanvasEffects,
} from "@/app/play/[slug]/_games/canvasEffects";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  COLORS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  GAME_OVER_DELAY_MS,
  MAX_FRAME_DELTA,
  TOUCH_SENSITIVITY,
} from "@/app/play/[slug]/_games/starShooter/constants";
import { drawFrame } from "@/app/play/[slug]/_games/starShooter/draw";
import { ENEMY_TYPES } from "@/app/play/[slug]/_games/starShooter/enemies";
import {
  boss,
  clampToPlayerArea,
  createInitialState,
  start,
  update,
  type Phase,
  type ShooterEvent,
  type ShooterState,
} from "@/app/play/[slug]/_games/starShooter/logic";
import {
  playExplosion,
  playBarrierBroken,
  playBossDestroyed,
  playBossPhase,
  playHit,
  playItem,
  playLaser,
  playPlayerHit,
  playShot,
  playWarning,
} from "@/app/play/[slug]/_games/starShooter/sounds";
import { BOSS_NAMES } from "@/app/play/[slug]/_games/starShooter/bosses";
import { ITEM_TYPES } from "@/app/play/[slug]/_games/starShooter/items";
import type { WeaponId } from "@/app/play/[slug]/_games/starShooter/weapons";

// 盤面の上に表示する情報
export type ShooterHud = {
  stage: number;
  lives: number;
  weapon: WeaponId;
  barrier: boolean;
  phase: Phase;
  // 出ているボスの名前（WARNING の表示に使う）。いなければ null
  bossName: string | null;
};

function hudOf(state: ShooterState): ShooterHud {
  return {
    stage: state.stage,
    lives: state.lives,
    weapon: state.weapon,
    barrier: state.barrier,
    phase: state.phase,
    bossName: bossName(state),
  };
}

function bossName(state: ShooterState): string | null {
  const type = boss(state)?.boss?.type;
  return type ? BOSS_NAMES[type] : null;
}

function sameHud(a: ShooterHud, b: ShooterHud): boolean {
  return (Object.keys(a) as (keyof ShooterHud)[]).every((key) => a[key] === b[key]);
}

const KEY_DIRECTIONS: Record<string, { dx: number; dy: number }> = {
  ArrowLeft: { dx: -1, dy: 0 },
  a: { dx: -1, dy: 0 },
  ArrowRight: { dx: 1, dy: 0 },
  d: { dx: 1, dy: 0 },
  ArrowUp: { dx: 0, dy: -1 },
  w: { dx: 0, dy: -1 },
  ArrowDown: { dx: 0, dy: 1 },
  s: { dx: 0, dy: 1 },
};

// 同じ音が1フレームに何度も重なってうるさくならないよう、間を空ける（秒）
const SOUND_GAP = 0.05;
// 敵の弾が消えるときの破片を出す数の上限
const MAX_CLEARED_SPARKS = 60;

// 起きたことに合わせて演出を足し、効果音を鳴らす
function playEvents(effects: CanvasEffects, events: ShooterEvent[], now: number, lastSound: Record<string, number>) {
  const throttled = (key: string, play: () => void) => {
    if (now - (lastSound[key] ?? -1) >= SOUND_GAP) {
      lastSound[key] = now;
      play();
    }
  };
  for (const event of events) {
    switch (event.type) {
      case "shot":
        // 2回に1回だけ鳴らす
        if (event.count % 2 === 0) playShot();
        break;
      case "enemyHit":
        burst(effects, event.x, event.y, { color: "#ffffff", count: 3, speed: 90, size: 2, life: 0.2 });
        throttled("hit", playHit);
        break;
      case "enemyDestroyed": {
        const type = ENEMY_TYPES[event.kind];
        const big = event.kind === "tank";
        burst(effects, event.x, event.y, {
          color: type.color,
          count: big ? 28 : 14,
          speed: big ? 220 : 170,
          size: big ? 5 : 4,
        });
        addRing(effects, event.x, event.y, { color: type.color, radius: type.radius * 2.4 });
        if (event.points > 0) addPopup(effects, event.x, event.y, `${event.points}`, { size: big ? 15 : 12 });
        if (big) shake(effects, 3);
        throttled("explosion", () => playExplosion(big));
        break;
      }
      case "itemPicked": {
        const type = ITEM_TYPES[event.kind];
        addRing(effects, event.x, event.y, { color: type.color, radius: type.rare ? 56 : 34, width: 4 });
        addPopup(effects, event.x, event.y - 10, event.changed ? type.label : `+${event.points}`, {
          color: event.changed ? type.color : COLORS.popupBig,
          size: type.rare ? 18 : 15,
        });
        playItem();
        break;
      }
      case "barrierBroken":
        addRing(effects, event.x, event.y, { color: ITEM_TYPES.barrier.color, radius: 70, width: 5, life: 0.5 });
        burst(effects, event.x, event.y, { color: ITEM_TYPES.barrier.color, count: 20, speed: 200, size: 3 });
        shake(effects, 4);
        playBarrierBroken();
        break;
      case "playerHit":
        burst(effects, event.x, event.y, { color: COLORS.player, count: 30, speed: 240, size: 4, life: 0.8 });
        addRing(effects, event.x, event.y, { color: COLORS.player, radius: 60, width: 4, life: 0.5 });
        shake(effects, 8, 0.4);
        playPlayerHit();
        break;
      case "bulletsCleared":
        for (const { x, y } of event.positions.slice(0, MAX_CLEARED_SPARKS)) {
          burst(effects, x, y, { color: COLORS.enemyBullet, count: 2, speed: 60, size: 3, life: 0.35 });
        }
        break;
      case "bossAppear":
        playWarning();
        break;
      case "bossPartDestroyed":
        burst(effects, event.x, event.y, { color: "#ffffff", count: 30, speed: 260, size: 5, life: 0.8 });
        addRing(effects, event.x, event.y, { color: "#ffffff", radius: 80, width: 5, life: 0.5 });
        addPopup(effects, event.x, event.y, `+${event.points}`, { color: COLORS.popupBig, size: 16 });
        shake(effects, 6, 0.35);
        playExplosion(true);
        break;
      case "bossPhase":
        addRing(effects, event.x, event.y, { color: COLORS.bossBar, radius: 110, width: 5, life: 0.6 });
        shake(effects, 4, 0.3);
        playBossPhase();
        break;
      case "laserFire":
        shake(effects, 3, 0.4);
        playLaser();
        break;
      case "bossDestroyed":
        for (const color of [COLORS.bossBar, COLORS.popupBig, "#ffffff"]) {
          burst(effects, event.x, event.y, { color, count: 36, speed: 320, size: 5, life: 1 });
        }
        addRing(effects, event.x, event.y, { color: "#ffffff", radius: 140, width: 6, life: 0.7 });
        addPopup(effects, event.x, event.y, `+${event.points}`, { color: COLORS.popupBig, size: 22, life: 1.2 });
        shake(effects, 10, 0.6);
        playBossDestroyed();
        break;
      case "stageClear":
        addPopup(effects, FIELD_WIDTH / 2, FIELD_HEIGHT / 2, `STAGE CLEAR +${event.bonus}`, {
          color: COLORS.popupBig,
          size: 20,
          life: 2.2,
        });
        addPopup(
          effects,
          FIELD_WIDTH / 2,
          FIELD_HEIGHT / 2 + 30,
          event.recovered ? "LIFE +1" : `LIFE MAX +${event.lifeBonus}`,
          {
            color: COLORS.life,
            size: 16,
            life: 2.2,
          },
        );
        if (event.noMiss) {
          addPopup(effects, FIELD_WIDTH / 2, FIELD_HEIGHT / 2 + 56, "NO MISS!", { size: 16, life: 2.2 });
        }
        break;
      case "gameOver":
        burst(effects, event.x, event.y, { color: "#ffffff", count: 30, speed: 300, size: 4, life: 1 });
        break;
      case "stageStart":
        break;
    }
  }
}

// Canvas を親要素の幅に合わせ（高さは画面の比率から決める）、devicePixelRatio 倍で描く
function useCanvasWidth(canvasRef: RefObject<HTMLCanvasElement | null>) {
  const widthRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(width * (FIELD_HEIGHT / FIELD_WIDTH) * ratio);
      widthRef.current = width;
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [canvasRef]);

  return widthRef;
}

export function useStarShooter(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  { onScoreChange, onGameOver, paused }: GameProps,
) {
  const gameRef = useRef<ShooterState | null>(null);
  if (gameRef.current === null) {
    gameRef.current = createInitialState();
  }
  const effectsRef = useRef<CanvasEffects | null>(null);
  if (effectsRef.current === null) {
    effectsRef.current = createCanvasEffects();
  }
  const [hud, setHud] = useState<ShooterHud>(() => hudOf(createInitialState()));
  const widthRef = useCanvasWidth(canvasRef);

  // 押されている方向キーと、指・マウスで自機を寄せたい位置（論理座標）
  const heldKeysRef = useRef(new Set<string>());
  const targetRef = useRef<{ x: number; y: number } | null>(null);
  // 指で動かしているときの、触れ始めた指の位置と、そのときの自機の位置
  const touchRef = useRef<{
    pointerId: number;
    finger: { x: number; y: number };
    ship: { x: number; y: number };
  } | null>(null);

  // ゲームループの effect を作り直さずに最新の値を参照する
  const pausedRef = useRef(paused);
  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    pausedRef.current = paused;
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [paused, onScoreChange, onGameOver]);

  // リスタートでコンポーネントが作り直されたら、遅らせた処理を止める
  const aliveRef = useRef(true);
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const begin = useCallback(() => {
    const state = gameRef.current!;
    if (pausedRef.current || state.phase !== "ready") {
      return;
    }
    gameRef.current = start(state);
    setHud(hudOf(gameRef.current));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      return;
    }

    let frameId = 0;
    let lastTime = performance.now();
    let lastHud = hudOf(gameRef.current!);
    const lastSound: Record<string, number> = {};

    function frame(now: number) {
      const dt = Math.min((now - lastTime) / 1000, MAX_FRAME_DELTA);
      lastTime = now;
      const effects = effectsRef.current!;
      let state = gameRef.current!;

      if (!pausedRef.current) {
        let dx = 0;
        let dy = 0;
        for (const key of heldKeysRef.current) {
          dx += KEY_DIRECTIONS[key]?.dx ?? 0;
          dy += KEY_DIRECTIONS[key]?.dy ?? 0;
        }
        const previous = state;
        const result = update(state, dt, { target: targetRef.current, dx, dy });
        state = result.state;
        playEvents(effects, result.events, now / 1000, lastSound);
        updateCanvasEffects(effects, dt);

        if (state.score !== previous.score) {
          callbacksRef.current.onScoreChange(state.score);
        }
        const nextHud = hudOf(state);
        if (!sameHud(nextHud, lastHud)) {
          lastHud = nextHud;
          setHud(nextHud);
        }
        if (result.events.some((event) => event.type === "gameOver")) {
          // 爆発を少し見せてから終える
          const finalScore = state.score;
          window.setTimeout(() => {
            if (aliveRef.current) callbacksRef.current.onGameOver(finalScore);
          }, GAME_OVER_DELAY_MS);
        }
      }
      gameRef.current = state;

      const width = widthRef.current;
      if (width > 0) {
        const ratio = canvas!.width / width;
        ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
        drawFrame(ctx!, width, state, effects, now);
      }
      frameId = requestAnimationFrame(frame);
    }

    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [canvasRef, widthRef]);

  // キーボード: 矢印キー / WASD で動かす（押している間）。最初の入力でスタートする
  useEffect(() => {
    function normalize(event: KeyboardEvent) {
      return event.key.length === 1 ? event.key.toLowerCase() : event.key;
    }
    function handleKeyDown(event: KeyboardEvent) {
      const isTyping = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;
      if (isTyping || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      const key = normalize(event);
      if (KEY_DIRECTIONS[key]) {
        event.preventDefault();
        heldKeysRef.current.add(key);
        // キーボードで動かしている間は、マウスの位置に引き戻さない
        targetRef.current = null;
        primeAudio();
        begin();
      }
    }
    function handleKeyUp(event: KeyboardEvent) {
      heldKeysRef.current.delete(normalize(event));
    }
    // ウィンドウを離れたときにキーが押しっぱなしの扱いにならないようにする
    function handleBlur() {
      heldKeysRef.current.clear();
    }
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
    };
  }, [begin]);

  // 指・マウスの位置を論理座標にする
  function toField(event: PointerEvent<HTMLElement>): { x: number; y: number } | null {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) {
      return null;
    }
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * FIELD_HEIGHT,
    };
  }

  // マウス: 自機をカーソルの位置へ寄せる（押さずに動かすだけでよい）。
  // 指: 触れた場所に関係なく、指が動いた分だけ自機を動かす（指で自機が隠れないように）
  const pointerHandlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.button !== 0 || (event.target instanceof Element && event.target.closest("button"))) {
        return;
      }
      event.currentTarget.setPointerCapture(event.pointerId);
      primeAudio();
      begin();
      const point = toField(event);
      if (!point) return;
      if (event.pointerType === "mouse") {
        targetRef.current = point;
      } else {
        const ship = { ...gameRef.current!.player };
        touchRef.current = { pointerId: event.pointerId, finger: point, ship };
        targetRef.current = ship;
      }
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const point = toField(event);
      if (!point) return;
      if (event.pointerType === "mouse") {
        targetRef.current = point;
        return;
      }
      const touch = touchRef.current;
      if (!touch || touch.pointerId !== event.pointerId) return;
      const wanted = {
        x: touch.ship.x + (point.x - touch.finger.x) * TOUCH_SENSITIVITY,
        y: touch.ship.y + (point.y - touch.finger.y) * TOUCH_SENSITIVITY,
      };
      const target = clampToPlayerArea(wanted);
      // 端で止まった分は、指の基準をずらす（指を戻したらすぐ自機も戻るように）
      if (target.x !== wanted.x || target.y !== wanted.y) {
        touchRef.current = { ...touch, finger: point, ship: target };
      }
      targetRef.current = target;
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      // スマホでは指を離したときでないと音を鳴らせるようにならない
      primeAudio();
      if (touchRef.current?.pointerId === event.pointerId) touchRef.current = null;
    },
    onPointerCancel(event: PointerEvent<HTMLElement>) {
      if (touchRef.current?.pointerId === event.pointerId) touchRef.current = null;
    },
  };

  return { hud, pointerHandlers };
}
