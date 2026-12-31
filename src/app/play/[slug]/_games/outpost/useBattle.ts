import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import { COLS, ROWS, SPEEDS, STEP, type DifficultyKey } from "@/app/play/[slug]/_games/outpost/constants";
import { ENEMIES } from "@/app/play/[slug]/_games/outpost/enemies";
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
  type Point,
  type Snapshot,
} from "@/app/play/[slug]/_games/outpost/logic";
import { createBattleScene, type BattleScene } from "@/app/play/[slug]/_games/outpost/scene/battleScene";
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
} from "@/app/play/[slug]/_games/outpost/sounds";
import type { Stage } from "@/app/play/[slug]/_games/outpost/stages";
import type { Branch, TowerKind } from "@/app/play/[slug]/_games/outpost/towers";
import type { UpgradeLevels } from "@/app/play/[slug]/_games/outpost/upgrades";

export type TowerView = {
  kind: TowerKind;
  level: number;
  branch: Branch | null;
  aim: Aim;
  // 次に強くする資材（もう強くできないときは null）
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
  // 置いた砲台の数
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

export function useBattle(boardRef: RefObject<HTMLElement | null>, options: Options) {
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
  const sceneRef = useRef<BattleScene | null>(null);
  // 3D を描けないブラウザ
  const [unsupported, setUnsupported] = useState(false);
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
    const board = boardRef.current;
    if (!board) return;
    let rest = 0;
    let last = performance.now();
    let frame = 0;
    let lost = false;

    const open = () => {
      lost = false;
      sceneRef.current = createBattleScene(board, {
        stage,
        swap,
        // マスの画面の上の場所。3D では計算でしか分からないので、自動テストのために書いておく
        onLayout: (positions: Point[][]) => {
          board.dataset.cells = positions
            .map((row) => row.map(({ x, y }) => `${Math.round(x)},${Math.round(y)}`).join(" "))
            .join(";");
        },
        onLost: () => {
          lost = true;
        },
      });
      if (!sceneRef.current) setUnsupported(true);
    };
    open();

    const sound = (event: BattleEvent) => {
      if (event.type === "fire") playFire(event.kind);
      else if (event.type === "blast") playBlast();
      else if (event.type === "die") playDie(Boolean(ENEMIES[event.kind].boss));
      else if (event.type === "leak") playLeak();
      else if (event.type === "wave") {
        playWave(stage.waves[event.index - 1].some(({ kind }) => ENEMIES[kind].boss));
        propsRef.current.onSave(battleRef.current.saved);
      } else if (event.type === "won" || event.type === "lost") {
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
      if (lost) {
        // 描く場所を失ったら（ほかのアプリに切り替えたときなど）、作り直して続ける
        sceneRef.current?.dispose();
        open();
      }
      const paused = propsRef.current.paused;
      const moved = paused || hold ? 0 : delta * speed;
      rest += moved;
      while (rest >= STEP) {
        rest -= STEP;
        step(battle, STEP);
      }
      const events = battle.events;
      battle.events = [];
      for (const event of events) {
        sound(event);
        sceneRef.current?.show(event);
      }
      sync();
      const { selected, choice } = extrasRef.current;
      sceneRef.current?.render({ battle, selected, choice, delta, moved });
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [boardRef, stage, swap, sync]);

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

  // 盤を押した場所（盤の左上からの px）のマスを選ぶ
  const press = useCallback(
    (left: number, top: number) => {
      const cell = sceneRef.current?.pick(left, top, battleRef.current);
      if (cell) select(cell.x, cell.y);
      else change({ selected: null, choice: null });
    },
    [select, change],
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

  // 1回目で射程を見せ、同じ砲台をもう一度押したら置く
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
        // 道や岩は飛ばして、次に使えるマスへ動く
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
    unsupported,
    press,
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
