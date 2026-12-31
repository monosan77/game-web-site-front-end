import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import {
  addPopup,
  addRing,
  burst,
  createCanvasEffects,
  shake,
  updateCanvasEffects,
} from "@/app/play/[slug]/_games/canvasEffects";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import { COLS, ROWS, SPEEDS, STEP, type DifficultyKey } from "@/app/play/[slug]/_games/toride/constants";
import { drawScene, renderField, type Beam } from "@/app/play/[slug]/_games/toride/drawBattle";
import { fieldSize, toField, UNIT } from "@/app/play/[slug]/_games/toride/drawField";
import { ENEMIES } from "@/app/play/[slug]/_games/toride/enemies";
import {
  build,
  callWave,
  canBuildAt,
  canCallWave,
  createBattle,
  earlyGold,
  nextCost,
  sell,
  sellPrice,
  starsOf,
  step,
  towerAt,
  upgrade,
  type Aim,
  type Battle,
  type BattleEvent,
  type Snapshot,
} from "@/app/play/[slug]/_games/toride/logic";
import {
  playBlast,
  playBuild,
  playDie,
  playFire,
  playLeak,
  playLost,
  playRefuse,
  playSell,
  playUpgrade,
  playWave,
  playWon,
} from "@/app/play/[slug]/_games/toride/sounds";
import type { Stage } from "@/app/play/[slug]/_games/toride/stages";
import type { Branch, TowerKind } from "@/app/play/[slug]/_games/toride/towers";
import type { UpgradeLevels } from "@/app/play/[slug]/_games/toride/upgrades";

export type TowerView = {
  kind: TowerKind;
  level: number;
  branch: Branch | null;
  aim: Aim;
  // 次に強くするお金（もう強くできないときは null）
  cost: number | null;
  price: number;
};

// 画面（React）に出すもの。変わったときだけ更新する
export type BattleView = {
  gold: number;
  lives: number;
  wave: number;
  canCall: boolean;
  nextIn: number | null;
  early: number;
  result: "won" | "lost" | null;
  stars: number;
  lost: number;
  hold: boolean;
  speed: number;
  selected: { x: number; y: number } | null;
  choice: TowerKind | null;
  tower: TowerView | null;
  // 置いた砦の数
  towers: number;
};

type Options = {
  stage: Stage;
  difficulty: DifficultyKey;
  upgrades: UpgradeLevels;
  snapshot: Snapshot | null;
  paused: boolean;
  swap: boolean;
  // 途中の状態を保存する（終わったら null）
  onSave: (snapshot: Snapshot | null) => void;
  onWon: (stars: number) => void;
};

// 画面と演出のためだけの状態
type Extras = {
  selected: { x: number; y: number } | null;
  choice: TowerKind | null;
  hold: boolean;
  speed: number;
};

const MAX_FRAME_DELTA = 0.1;

function toView(battle: Battle, { selected, choice, hold, speed }: Extras): BattleView {
  const tower = selected && towerAt(battle, selected.x, selected.y);
  return {
    gold: battle.gold,
    lives: battle.lives,
    wave: battle.wave,
    canCall: canCallWave(battle),
    nextIn: battle.nextIn === null ? null : Math.ceil(battle.nextIn),
    early: earlyGold(battle),
    result: battle.result,
    stars: starsOf(battle),
    lost: battle.maxLives - battle.lives,
    hold,
    speed,
    selected,
    choice,
    towers: battle.towers.length,
    tower: tower
      ? {
          kind: tower.kind,
          level: tower.level,
          branch: tower.branch,
          aim: tower.aim,
          cost: nextCost(tower),
          price: sellPrice(tower),
        }
      : null,
  };
}

const BEAM_COLORS: Record<Branch | "none", string> = { none: "#a855f7", a: "#f59e0b", b: "#22c55e" };

export function useBattle(canvasRef: RefObject<HTMLCanvasElement | null>, options: Options) {
  const { stage, difficulty, upgrades, snapshot, paused, swap, onSave, onWon } = options;
  const [initial] = useState(() => {
    const battle = createBattle(stage, difficulty, upgrades, snapshot);
    const extras: Extras = { selected: null, choice: null, hold: false, speed: 1 };
    return { battle, extras, view: toView(battle, extras) };
  });
  const battleRef = useRef(initial.battle);
  const extrasRef = useRef(initial.extras);
  const [view, setView] = useState(initial.view);
  const viewKeyRef = useRef("");
  const propsRef = useRef({ paused, onSave, onWon });
  useEffect(() => {
    propsRef.current = { paused, onSave, onWon };
  }, [paused, onSave, onWon]);

  const sync = useCallback(() => {
    const next = toView(battleRef.current, extrasRef.current);
    const key = JSON.stringify(next);
    if (key === viewKeyRef.current) return;
    viewKeyRef.current = key;
    setView(next);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const effects = createCanvasEffects();
    let beams: Beam[] = [];
    let field: HTMLCanvasElement | null = null;
    let scale = 1;
    let hurt = 9;
    let time = 0;
    let rest = 0;
    let last = performance.now();
    let frame = 0;

    const resize = () => {
      const { width, height } = fieldSize(swap);
      const ratio = Math.min(window.devicePixelRatio || 1, 3);
      const next = (canvas.clientWidth / width) * ratio;
      if (next <= 0 || (field && next === scale)) return;
      scale = next;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      field = renderField(stage, swap, scale);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    const show = (event: BattleEvent) => {
      if (event.type === "fire") {
        playFire(event.kind);
        if (event.kind === "magic") {
          const from = toField(event.from, swap);
          const to = toField(event.to, swap);
          beams.push({
            from: { x: from.x, y: from.y - 26 },
            to,
            color: BEAM_COLORS[event.branch ?? "none"],
            width: event.branch ? 6 : 4.5,
            age: 0,
            life: 0.2,
          });
        }
      } else if (event.type === "blast") {
        playBlast();
        const { x, y } = toField(event.at, swap);
        addRing(effects, x, y, { color: event.stun ? "#93c5fd" : "#fdba74", radius: event.radius * UNIT, width: 5 });
        burst(effects, x, y, { color: "#f97316", count: 10, speed: 130, size: 5, life: 0.4 });
        burst(effects, x, y, { color: "#fde047", count: 6, speed: 90, size: 4, life: 0.35 });
      } else if (event.type === "frost" || event.type === "aura") {
        const { x, y } = toField(event.at, swap);
        const aura = event.type === "aura";
        addRing(effects, x, y, { color: "#bae6fd", radius: event.radius * UNIT, width: aura ? 2.5 : 4 });
        if (!aura) burst(effects, x, y, { color: "#e0f2fe", count: 6, speed: 70, size: 3.5, life: 0.4 });
      } else if (event.type === "hit") {
        const { x, y } = toField(event.at, swap);
        const magic = event.kind === "magic";
        burst(effects, x, y, {
          color: magic ? "#e9d5ff" : "#ffffff",
          count: magic ? 6 : 3,
          speed: 80,
          size: 3,
          life: 0.25,
        });
      } else if (event.type === "die") {
        const { x, y } = toField(event.at, swap);
        const { boss } = ENEMIES[event.kind];
        playDie(Boolean(boss));
        burst(effects, x, y, {
          color: "#ffffff",
          count: boss ? 50 : 8,
          speed: boss ? 260 : 100,
          size: 5,
          life: boss ? 1 : 0.4,
        });
        burst(effects, x, y, { color: "#fde047", count: boss ? 40 : 4, speed: boss ? 200 : 70, size: 4, life: 0.5 });
        addPopup(effects, x, y - 14, `+${event.gold}`, { color: "#fde047", size: boss ? 26 : 13 });
        if (boss) shake(effects, 8, 0.5);
      } else if (event.type === "heal") {
        const { x, y } = toField(event.at, swap);
        addRing(effects, x, y, { color: "#f9a8d4", radius: event.radius * UNIT, width: 3, life: 0.6 });
      } else if (event.type === "summon") {
        const { x, y } = toField(event.at, swap);
        addRing(effects, x, y, { color: "#c084fc", radius: 44, width: 5, life: 0.5 });
      } else if (event.type === "leak") {
        const { x, y } = toField(event.at, swap);
        playLeak();
        hurt = 0;
        shake(effects, 5, 0.25);
        addPopup(effects, x, y - 26, `-${event.damage}`, { color: "#fda4af", size: 20 });
      } else if (event.type === "wave") {
        playWave(stage.waves[event.index - 1].some(({ kind }) => ENEMIES[kind].boss));
        propsRef.current.onSave(battleRef.current.saved);
      } else {
        propsRef.current.onSave(null);
        extrasRef.current = { ...extrasRef.current, selected: null, choice: null };
        if (event.type === "won") {
          playWon();
          propsRef.current.onWon(starsOf(battleRef.current));
        } else playLost();
      }
    };

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const delta = Math.min((now - last) / 1000, MAX_FRAME_DELTA);
      last = now;
      const battle = battleRef.current;
      const { hold, speed } = extrasRef.current;
      if (!propsRef.current.paused) {
        const moving = hold ? 0 : delta * speed;
        rest += moving;
        while (rest >= STEP) {
          rest -= STEP;
          step(battle, STEP);
        }
        time += moving;
        hurt += delta;
        beams = beams.filter((beam) => (beam.age += moving) < beam.life);
        updateCanvasEffects(effects, hold ? 0 : delta * Math.min(speed, 2));
        const events = battle.events;
        battle.events = [];
        events.forEach(show);
        sync();
      }
      if (field) {
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        const { selected, choice } = extrasRef.current;
        drawScene(ctx, field, { battle, swap, selected, choice, effects, beams, hurt, time });
      }
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [canvasRef, stage, swap, sync]);

  const change = useCallback(
    (next: Partial<Extras>) => {
      extrasRef.current = { ...extrasRef.current, ...next };
      sync();
    },
    [sync],
  );

  // マスを選ぶ。置けないところ・同じマスをもう一度押したら、選ぶのをやめる
  const select = useCallback(
    (x: number, y: number) => {
      primeAudio();
      const battle = battleRef.current;
      const { selected } = extrasRef.current;
      const same = selected?.x === x && selected?.y === y;
      const usable = Boolean(towerAt(battle, x, y)) || canBuildAt(battle, x, y);
      if (battle.result || same || !usable) change({ selected: null, choice: null });
      // 種類を選んだまま別のマスを押したときは、種類を残す（続けて場所を選び直せる）
      else change({ selected: { x, y } });
    },
    [change],
  );

  const buildChosen = useCallback(
    (kind: TowerKind) => {
      const { selected } = extrasRef.current;
      if (!selected) return;
      if (build(battleRef.current, kind, selected.x, selected.y)) {
        playBuild();
        change({ selected: null, choice: null });
      } else playRefuse();
    },
    [change],
  );

  // 1回目で射程を見せ、同じ砦をもう一度押したら置く
  const choose = useCallback(
    (kind: TowerKind) => {
      primeAudio();
      if (!stage.towers.includes(kind) || !extrasRef.current.selected) return;
      if (extrasRef.current.choice === kind) buildChosen(kind);
      else change({ choice: kind });
    },
    [stage, change, buildChosen],
  );

  const withTower = useCallback(
    (action: (tower: NonNullable<ReturnType<typeof towerAt>>) => void) => {
      const { selected } = extrasRef.current;
      const tower = selected && towerAt(battleRef.current, selected.x, selected.y);
      if (tower) action(tower);
      sync();
    },
    [sync],
  );
  const strengthen = useCallback(
    (branch: Branch | null) =>
      withTower((tower) => {
        if (upgrade(battleRef.current, tower, branch)) playUpgrade(branch !== null);
        else playRefuse();
      }),
    [withTower],
  );
  const sellTower = useCallback(() => {
    withTower((tower) => {
      sell(battleRef.current, tower);
      playSell();
    });
    change({ selected: null, choice: null });
  }, [withTower, change]);
  const switchAim = useCallback(
    () => withTower((tower) => (tower.aim = tower.aim === "first" ? "strong" : "first")),
    [withTower],
  );

  const nextWave = useCallback(() => {
    primeAudio();
    callWave(battleRef.current);
    change({ hold: false });
  }, [change]);
  const toggleHold = useCallback(() => change({ hold: !extrasRef.current.hold }), [change]);
  const cycleSpeed = useCallback(() => {
    const i = SPEEDS.findIndex((speed) => speed === extrasRef.current.speed);
    change({ speed: SPEEDS[(i + 1) % SPEEDS.length], hold: false });
  }, [change]);
  const cancel = useCallback(() => change({ selected: null, choice: null }), [change]);

  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (propsRef.current.paused || battleRef.current.result || event.metaKey || event.ctrlKey || event.altKey) return;
      const { selected, choice } = extrasRef.current;
      const move = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[event.key];
      if (move) {
        event.preventDefault();
        const [dx, dy] = swap ? [move[1], move[0]] : move;
        const from = selected ?? { x: Math.floor(COLS / 2), y: Math.floor(ROWS / 2) };
        // 道や木は飛ばして、次に使えるマスへ動く
        for (let x = from.x + dx, y = from.y + dy; x >= 0 && y >= 0 && x < COLS && y < ROWS; x += dx, y += dy) {
          if (towerAt(battleRef.current, x, y) || canBuildAt(battleRef.current, x, y)) {
            change({ selected: { x, y } });
            break;
          }
        }
        return;
      }
      if (event.repeat) return;
      const onButton = event.target instanceof HTMLButtonElement;
      const kind = stage.towers[Number(event.key) - 1];
      if (kind) choose(kind);
      else if (event.key === "Enter" && !onButton && choice) buildChosen(choice);
      else if (event.key === "n" || event.key === "N") nextWave();
      else if (event.key === " " && !onButton) {
        event.preventDefault();
        toggleHold();
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [swap, stage, change, choose, buildChosen, nextWave, toggleHold]);

  return {
    view,
    select,
    choose,
    buildChosen,
    strengthen,
    sellTower,
    switchAim,
    nextWave,
    toggleHold,
    cycleSpeed,
    cancel,
  };
}
