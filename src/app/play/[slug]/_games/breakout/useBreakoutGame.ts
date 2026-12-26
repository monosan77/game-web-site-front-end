import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { usePointerControls } from "@/app/play/[slug]/_games/usePointerControls";
import {
  ITEM_STYLES,
  KEYBOARD_PADDLE_SPEED,
  LIFE_FLASH_DURATION,
  MAX_FRAME_DELTA,
  PADDLE_FLASH_DURATION,
  PARTICLES_PER_BLOCK,
} from "@/app/play/[slug]/_games/breakout/constants";
import {
  blockColor,
  createEffects,
  drawFrame,
  shake,
  updateEffects,
  type Effects,
} from "@/app/play/[slug]/_games/breakout/draw";
import {
  playBreak,
  playExplosion,
  playGameOver,
  playHardHit,
  playItem,
  playLaunch,
  playLifeLost,
  playPaddle,
  playStageClear,
} from "@/app/play/[slug]/_games/breakout/sounds";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  FIELD_HEIGHT,
  FIELD_WIDTH,
  PADDLE_Y,
  comboMultiplier,
  createInitialState,
  launch,
  movePaddle,
  timeBonus,
  update,
  type BreakoutEvent,
  type BreakoutState,
} from "@/app/play/[slug]/_games/breakout/logic";

// 盤面の上に表示する情報
export type BreakoutHud = {
  stage: number;
  lives: number;
  combo: number;
  balls: number;
  // アイテムの効果の残り秒数（切り上げ。0 なら効果なし）
  wideSeconds: number;
  pierceSeconds: number;
  // 今クリアしたら入るタイムボーナス
  timeBonus: number;
};

function hudOf(state: BreakoutState): BreakoutHud {
  return {
    stage: state.stage,
    lives: state.lives,
    combo: state.combo,
    balls: state.balls.length,
    wideSeconds: Math.ceil(state.wideTime),
    pierceSeconds: Math.ceil(state.pierceTime),
    // 毎フレーム値が変わると再描画が多すぎるので、表示は10点単位に切り上げる
    timeBonus: Math.ceil(timeBonus(state.stageTime, state.stageBlocks) / 10) * 10,
  };
}

function sameHud(a: BreakoutHud, b: BreakoutHud): boolean {
  return (Object.keys(a) as (keyof BreakoutHud)[]).every((key) => a[key] === b[key]);
}

// 爆発でまとめて壊れたときの小さな揺れ
const EXPLOSION_SHAKE = 4;

const LEFT_KEYS = ["ArrowLeft", "a"];
const RIGHT_KEYS = ["ArrowRight", "d"];
const LAUNCH_KEYS = ["ArrowUp", "w", "Enter"];
const TRAIL_LENGTH = 6;

// 起きたことに合わせて演出を足す（破片・得点表示・爆発・揺れ）
function addEffects(effects: Effects, events: BreakoutEvent[], state: BreakoutState) {
  for (const event of events) {
    if (event.type === "blockHit" && event.destroyed) {
      const { block } = event;
      const cx = block.x + block.width / 2;
      const cy = block.y + block.height / 2;
      effects.flashes.push({ x: block.x, y: block.y, width: block.width, height: block.height, age: 0 });
      for (let i = 0; i < PARTICLES_PER_BLOCK; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 80 + Math.random() * 160;
        effects.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 120,
          size: 3 + Math.random() * 4,
          color: blockColor(block),
          age: 0,
        });
      }
      const multiplier = comboMultiplier(event.combo);
      effects.popups.push({
        x: cx,
        y: cy,
        text: multiplier > 1 ? `+${event.points} ×${multiplier}` : `+${event.points}`,
        combo: multiplier > 1,
        age: 0,
      });
    } else if (event.type === "explosion") {
      effects.explosions.push({ x: event.x, y: event.y, age: 0 });
      shake(effects, EXPLOSION_SHAKE);
    } else if (event.type === "itemCaught") {
      effects.popups.push({
        x: state.paddleX,
        y: PADDLE_Y - 24,
        text: ITEM_STYLES[event.kind].label,
        combo: true,
        age: 0,
      });
    } else if (event.type === "paddleHit") {
      effects.paddleFlash = PADDLE_FLASH_DURATION;
    } else if (event.type === "lifeLost") {
      shake(effects);
      effects.lifeFlash = LIFE_FLASH_DURATION;
      effects.trail = [];
    } else if (event.type === "stageClear") {
      effects.popups.push({
        x: FIELD_WIDTH / 2,
        y: FIELD_HEIGHT / 2,
        text: `CLEAR +${event.bonus}`,
        combo: true,
        age: 0,
      });
      if (event.timeBonus > 0) {
        effects.popups.push({
          x: FIELD_WIDTH / 2,
          y: FIELD_HEIGHT / 2 + 28,
          text: `タイム +${event.timeBonus}`,
          combo: true,
          age: 0,
        });
      }
      effects.trail = [];
    }
  }
}

// 盤面の横の位置を、音の左右の位置に直す。端でも片方の耳だけに寄りすぎないよう、幅は控えめにする
function panAt(x: number): number {
  return (x / FIELD_WIDTH - 0.5) * 1.1;
}

// 起きたことに合わせて効果音を鳴らす。同じフレームに同じ音が重なってうるさくならないよう、種類ごとに1回だけ鳴らす
function playEventSounds(events: BreakoutEvent[], state: BreakoutState) {
  const types = new Set(events.map((event) => event.type));
  if (types.has("gameOver")) {
    playGameOver();
  } else if (types.has("lifeLost")) {
    playLifeLost();
  }
  if (types.has("stageClear")) {
    playStageClear();
  } else {
    const hits = events.filter((event) => event.type === "blockHit");
    // コンボは壊すたびに増えるので、最後に壊したものが一番大きい
    const lastDestroyed = hits.findLast((event) => event.destroyed);
    if (lastDestroyed) {
      playBreak(lastDestroyed.combo, panAt(lastDestroyed.block.x + lastDestroyed.block.width / 2));
    } else if (hits.length > 0) {
      playHardHit(panAt(hits[0].block.x + hits[0].block.width / 2));
    }
  }
  if (types.has("explosion")) playExplosion();
  if (types.has("itemCaught")) playItem();
  if (types.has("paddleHit")) playPaddle(panAt(state.paddleX));
}

// Canvas を親要素の幅に合わせ（高さは盤面の比率から決める）、devicePixelRatio 倍で描く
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

export function useBreakoutGame(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  { onScoreChange, onGameOver, paused }: GameProps,
) {
  const gameRef = useRef<BreakoutState | null>(null);
  if (gameRef.current === null) {
    gameRef.current = createInitialState();
  }
  const effectsRef = useRef<Effects | null>(null);
  if (effectsRef.current === null) {
    effectsRef.current = createEffects();
  }
  const [hud, setHud] = useState<BreakoutHud>(() => hudOf(createInitialState()));
  const [serving, setServing] = useState(true);
  const [over, setOver] = useState(false);
  const widthRef = useCanvasWidth(canvasRef);

  // 押されている左右キーと、ポインターが指しているパドルの位置（論理座標）
  const heldKeysRef = useRef(new Set<string>());
  const pointerTargetRef = useRef<number | null>(null);

  // ゲームループの effect を作り直さずに最新の値を参照する
  const pausedRef = useRef(paused);
  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    pausedRef.current = paused;
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [paused, onScoreChange, onGameOver]);

  const handleLaunch = useCallback(() => {
    const state = gameRef.current!;
    if (pausedRef.current || !state.serving || state.over) {
      return;
    }
    gameRef.current = launch(state);
    setServing(false);
    playLaunch();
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

    function frame(now: number) {
      const dt = Math.min((now - lastTime) / 1000, MAX_FRAME_DELTA);
      lastTime = now;
      const effects = effectsRef.current!;
      let state = gameRef.current!;

      if (!pausedRef.current && !state.over) {
        const keys = heldKeysRef.current;
        const direction = (RIGHT_KEYS.some((k) => keys.has(k)) ? 1 : 0) - (LEFT_KEYS.some((k) => keys.has(k)) ? 1 : 0);
        if (direction !== 0) {
          state = movePaddle(state, state.paddleX + direction * KEYBOARD_PADDLE_SPEED * dt);
        } else if (pointerTargetRef.current !== null) {
          state = movePaddle(state, pointerTargetRef.current);
        }

        const previous = state;
        const result = update(state, dt);
        state = result.state;
        addEffects(effects, result.events, state);
        playEventSounds(result.events, state);
        updateEffects(effects, dt);
        const leadBall = state.balls[0];
        if (!state.serving && leadBall) {
          effects.trail = [...effects.trail, { x: leadBall.x, y: leadBall.y }].slice(-TRAIL_LENGTH);
        }

        if (state.score !== previous.score) {
          callbacksRef.current.onScoreChange(state.score);
        }
        if (state.serving !== previous.serving) {
          setServing(state.serving);
        }
        const nextHud = hudOf(state);
        if (!sameHud(nextHud, lastHud)) {
          lastHud = nextHud;
          setHud(nextHud);
        }
        if (state.over) {
          setOver(true);
          callbacksRef.current.onGameOver(state.score);
        }
      } else if (state.over) {
        // ゲームオーバー後も破片が落ちきるまでは動かす
        updateEffects(effects, dt);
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

  // キーボード: ← → / A D でパドルを動かし、↑ / W / Enter で発射する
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
      if ([...LEFT_KEYS, ...RIGHT_KEYS, ...LAUNCH_KEYS].includes(key)) {
        primeAudio();
      }
      if (LEFT_KEYS.includes(key) || RIGHT_KEYS.includes(key)) {
        event.preventDefault();
        heldKeysRef.current.add(key);
        // キーボードで動かしている間は、マウスの位置に引き戻さない
        pointerTargetRef.current = null;
      } else if (LAUNCH_KEYS.includes(key)) {
        event.preventDefault();
        handleLaunch();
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
  }, [handleLaunch]);

  // 指・マウス: 位置にパドルを合わせ、タップ・クリックで発射する
  const pointerHandlers = usePointerControls({
    targetRef: canvasRef,
    onMove: (x) => {
      pointerTargetRef.current = x * FIELD_WIDTH;
    },
    onTap: handleLaunch,
  });

  return { hud, serving, over, pointerHandlers };
}
