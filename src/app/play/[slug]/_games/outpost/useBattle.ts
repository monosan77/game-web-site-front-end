import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import { duckBgm } from "@/app/play/[slug]/_sound/bgm";
import { COLS, ROWS, SPEEDS, STEP, type DifficultyKey } from "@/app/play/[slug]/_games/outpost/constants";
import { ENEMIES, type EnemyKind } from "@/app/play/[slug]/_games/outpost/enemies";
import {
  bestSpot,
  build,
  callWave,
  canBuildAt,
  canCallWave,
  createBattle,
  canUseSkill,
  crowdedSpot,
  earlyGold,
  fireSkill,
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
  playJam,
  playPick,
  playLeak,
  playLost,
  playRefuse,
  playSell,
  playShatter,
  playSkill,
  playUpgrade,
  playWave,
  playWon,
} from "@/app/play/[slug]/_games/outpost/sounds";
import { SKILLS, type SkillKey } from "@/app/play/[slug]/_games/outpost/skills";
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
  // 決着の場面を見せ終えて、結果の画面を出してよい
  settled: boolean;
  stars: number;
  lost: number;
  // 戦場にいる、いちばん体力の多いボス・中ボス。rate は残りの体力（%）
  boss: { kind: EnemyKind; rate: number } | null;
  hold: boolean;
  speed: number;
  selected: { x: number; y: number } | null;
  choice: TowerKind | null;
  tower: TowerView | null;
  // 必殺技。left は使えるようになるまでの秒数
  skills: { key: SkillKey; left: number; usable: boolean }[];
  // 落とす場所を選んでいる必殺技
  aiming: SkillKey | null;
  // 置いた砲台の数
  towers: number;
  // カードから砲台を運んでいる
  dragging: boolean;
  // 置く場所を決めて、「置く」を待っている
  ready: boolean;
  // まだ1つも強くしていなくて、強くできる資材がある（はじめての人への案内に使う）
  canGrow: boolean;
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
  settled: boolean;
  selected: { x: number; y: number } | null;
  choice: TowerKind | null;
  aiming: SkillKey | null;
  hold: boolean;
  speed: number;
  dragging: boolean;
  // マウスを乗せているだけ（押せばすぐ置く）
  hover: boolean;
};

// 重ねた部品に隠れる幅（px）。縦長の画面は、上に情報、下に次の波の欄が重なる
const INSETS = {
  tall: { left: 8, right: 8, top: 60, bottom: 84 },
  wide: { left: 10, right: 10, top: 56, bottom: 12 },
};
// 指で運ぶとき、指に隠れないよう、置く場所を指より上にする（px）
const FINGER_LIFT = 52;
// 運んでいるあいだ、画面のふちに近づいたら見る場所を動かす。ふちの幅（px）と速さ（px/秒）
const EDGE = 44;
const EDGE_SPEED = 320;

const MAX_FRAME_DELTA = 0.1;
// ボスを倒した瞬間だけ、ゆっくり見せる。続ける時間（秒。実際の時間）と速さ
const SLOW_MOTION = { elite: 0.45, boss: 1.1 } as const;
const SLOW_RATE = 0.25;
// 決着から結果の画面を出すまで（秒）。最後の敵がボスなら、爆発を見せ終えるまで待つ
const SETTLE = { normal: 0.7, elite: 1.3, boss: 2.3 } as const;

function bossOf(battle: Battle): BattleView["boss"] {
  let top: Battle["enemies"][number] | null = null;
  for (const enemy of battle.enemies) {
    if (ENEMIES[enemy.kind].boss && (!top || enemy.maxHp > top.maxHp)) top = enemy;
  }
  return top && { kind: top.kind, rate: Math.max(1, Math.ceil((top.hp / top.maxHp) * 100)) };
}

function toView(
  battle: Battle,
  { settled, selected, choice, aiming, hold, speed, dragging, hover }: Extras,
): BattleView {
  const tower = selected && towerAt(battle, selected.x, selected.y);
  return {
    gold: battle.gold,
    lives: battle.lives,
    wave: battle.wave,
    canCall: canCallWave(battle),
    nextIn: battle.nextIn === null ? null : Math.ceil(battle.nextIn),
    early: earlyGold(battle),
    result: battle.result,
    settled,
    stars: starsOf(battle),
    lost: battle.maxLives - battle.lives,
    boss: bossOf(battle),
    hold,
    speed,
    selected,
    choice,
    aiming,
    skills: battle.stage.skills.map((key) => ({
      key,
      left: Math.ceil(battle.skills[key]),
      usable: canUseSkill(battle, key),
    })),
    towers: battle.towers.length,
    dragging,
    ready: selected !== null && !tower && choice !== null && !dragging && !hover,
    canGrow:
      battle.towers.every(({ level }) => level === 1) &&
      battle.towers.some((t) => battle.gold >= (nextCost(battle, t) ?? Infinity)),
    tower: tower
      ? {
          kind: tower.kind,
          level: tower.level,
          branch: tower.branch,
          aim: tower.aim,
          cost: nextCost(battle, tower),
          price: sellPrice(battle, tower),
        }
      : null,
  };
}

// 運んでいる砲台。場所は盤の左上からの px
type Carry = { x: number; y: number; lift: number; inside: boolean };

type Refs = {
  board: RefObject<HTMLElement | null>;
  // 選んだマスのそばに出す「置く」ボタン
  confirm: RefObject<HTMLElement | null>;
};

export function useBattle({ board: boardRef, confirm: confirmRef }: Refs, options: Options) {
  const { stage, difficulty, upgrades, snapshot, paused, swap, onSave, onWon } = options;
  const [initial] = useState(() => {
    const battle = createBattle(stage, difficulty, upgrades, snapshot);
    const extras: Extras = {
      settled: false,
      selected: null,
      choice: null,
      aiming: null,
      hold: false,
      speed: 1,
      dragging: false,
      hover: false,
    };
    return { battle, extras, view: toView(battle, extras), spot: bestSpot(battle, stage.towers[0]) };
  });
  const battleRef = useRef(initial.battle);
  const extrasRef = useRef(initial.extras);
  const [view, setView] = useState(initial.view);
  const viewKeyRef = useRef("");
  const sceneRef = useRef<BattleScene | null>(null);
  const carryRef = useRef<Carry | null>(null);
  // 拡大しているか・切りかえるボタンを出すか
  const [zoom, setZoom] = useState({ close: false, canSwitch: false });
  const { spot } = initial;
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
    let slow = 0;
    // 決着のあとで画面の向きが変わって作り直したときも、結果の画面を出す
    let settleLeft: number | null = battleRef.current.result && !extrasRef.current.settled ? SETTLE.normal : null;
    let settleTime: number = SETTLE.normal;

    const open = () => {
      lost = false;
      sceneRef.current = createBattleScene(board, {
        stage,
        swap,
        insets: swap ? INSETS.wide : INSETS.tall,
        focus: spot,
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
      else if (event.type === "jam") playJam();
      else if (event.type === "skill") {
        playSkill(event.key);
        if (event.key === "strike") duckBgm(0.6);
      } else if (event.type === "block") {
        if (event.broken) playShatter();
      } else if (event.type === "die") {
        const { boss } = ENEMIES[event.kind];
        playDie(Boolean(boss));
        if (boss) {
          slow = SLOW_MOTION[boss];
          settleTime = SETTLE[boss];
          duckBgm(boss === "boss" ? 1.6 : 0.7);
        }
      } else if (event.type === "leak") playLeak();
      else if (event.type === "wave") {
        playWave(stage.waves[event.index - 1].some(({ kind }) => ENEMIES[kind].boss));
        propsRef.current.onSave(battleRef.current.saved);
      } else if (event.type === "won" || event.type === "lost") {
        propsRef.current.onSave(null);
        carryRef.current = null;
        extrasRef.current = {
          ...extrasRef.current,
          selected: null,
          choice: null,
          aiming: null,
          dragging: false,
          hover: false,
        };
        if (event.type === "won") {
          propsRef.current.onWon(starsOf(battleRef.current));
          settleLeft = slow > 0 ? settleTime : SETTLE.normal;
        } else {
          playLost();
          settleLeft = SETTLE.normal;
        }
      }
    };

    // 運んでいる砲台の下のマスを選ぶ。画面のふちでは、見る場所を動かす
    const followCarry = (delta: number) => {
      const carry = carryRef.current;
      const scene = sceneRef.current;
      if (!carry || !scene) return;
      const { x, y, lift } = carry;
      const { left, right, top, bottom } = scene.view.safe();
      if (x > left + EDGE && x < right - EDGE && y > top + EDGE && y < bottom - EDGE) carry.inside = true;
      const over = x >= 0 && x <= board.clientWidth && y >= 0 && y <= board.clientHeight;
      if (carry.inside && over) {
        const push = (at: number, low: number, high: number) => (at < low + EDGE ? 1 : at > high - EDGE ? -1 : 0);
        const [dx, dy] = [push(x, left, right), push(y, top, bottom)];
        if (dx || dy) scene.view.panBy(dx * EDGE_SPEED * delta, dy * EDGE_SPEED * delta);
      }
      const cell = over ? scene.cellAt(x, y - lift) : null;
      const usable = cell && canBuildAt(battleRef.current, cell.x, cell.y) ? cell : null;
      extrasRef.current = { ...extrasRef.current, selected: usable };
    };

    // 「置く」ボタンを、選んだマスの下（下に入らなければ上）に付いていかせる
    const placeConfirm = () => {
      const button = confirmRef.current;
      const scene = sceneRef.current;
      const { selected } = extrasRef.current;
      if (!button || !scene || !selected) return;
      const { x, y, unit } = scene.where(selected);
      const safe = scene.view.safe();
      const [w, h] = [button.offsetWidth, button.offsetHeight];
      const below = y + unit * 0.62;
      const top = below + h <= safe.bottom ? below : y - unit * 1.3 - h;
      const left = Math.min(safe.right - w, Math.max(safe.left, x - w / 2));
      button.style.transform = `translate(${Math.round(left)}px, ${Math.round(Math.max(safe.top, top))}px)`;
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
      if (!paused) followCarry(delta);
      if (!paused) slow = Math.max(0, slow - delta);
      const moved = paused || hold ? 0 : delta * (slow > 0 ? SLOW_RATE : speed);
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
      if (settleLeft !== null && !paused && (settleLeft -= delta) <= 0) {
        settleLeft = null;
        extrasRef.current = { ...extrasRef.current, settled: true };
        if (battle.result === "won") playWon(starsOf(battle));
      }
      sync();
      const { selected, choice } = extrasRef.current;
      sceneRef.current?.render({ battle, selected, choice, delta, moved });
      placeConfirm();
      const view = sceneRef.current?.view;
      if (view) {
        const [close, canSwitch] = [view.isClose(), view.canSwitch()];
        setZoom((prev) => (prev.close === close && prev.canSwitch === canSwitch ? prev : { close, canSwitch }));
      }
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [boardRef, confirmRef, stage, swap, spot, sync]);

  const change = useCallback(
    (next: Partial<Extras>) => {
      extrasRef.current = { ...extrasRef.current, ...next };
      sync();
    },
    [sync],
  );

  const clear = useCallback(
    () => change({ selected: null, choice: null, aiming: null, dragging: false, hover: false }),
    [change],
  );

  const buildChosen = useCallback(
    (kind: TowerKind) => {
      const { selected } = extrasRef.current;
      if (!selected) return false;
      const built = build(battleRef.current, kind, selected.x, selected.y);
      if (built) {
        playBuild();
        clear();
      } else playRefuse();
      return built !== null;
    },
    [clear],
  );

  // 必殺技のボタンを押した。場所を選ぶものは、マップを押すのを待つ（もう一度押すと、敵の多いところを狙う）
  const castSkill = useCallback(
    (key: SkillKey) => {
      primeAudio();
      const battle = battleRef.current;
      if (propsRef.current.paused || !canUseSkill(battle, key)) return playRefuse();
      if (!SKILLS[key].aimed) {
        fireSkill(battle, key);
        return change({ aiming: null });
      }
      if (extrasRef.current.aiming !== key) {
        return change({ aiming: key, selected: null, choice: null, hover: false });
      }
      const at = crowdedSpot(battle);
      if (at) fireSkill(battle, key, at);
      change({ aiming: null });
    },
    [change],
  );

  // 盤を押した場所（盤の左上からの px）のマスを選ぶ。
  // 砲台を選んでいるときは、マウスならすぐ置き、指なら1回目で射程を見せて「置く」（か同じマスをもう一度）で置く
  const press = useCallback(
    (left: number, top: number, mouse: boolean) => {
      primeAudio();
      const battle = battleRef.current;
      const { selected, choice, aiming } = extrasRef.current;
      if (aiming) {
        const at = sceneRef.current?.groundAt(left, top);
        if (at && !fireSkill(battle, aiming, at)) playRefuse();
        return change({ aiming: null });
      }
      const cell = battle.result ? null : sceneRef.current?.pick(left, top, battle);
      if (!cell) return clear();
      const same = selected?.x === cell.x && selected?.y === cell.y;
      if (towerAt(battle, cell.x, cell.y)) {
        if (!same) playPick();
        change({ selected: same && !choice ? null : cell, choice: null, hover: false });
      } else if (!canBuildAt(battle, cell.x, cell.y)) {
        // 道や岩の上。砲台は選んだままにして、別のマスを選べるようにする
        if (choice) playRefuse();
        change({ selected: null, hover: false });
      } else if (choice && (mouse || same)) {
        change({ selected: cell, hover: false });
        buildChosen(choice);
      } else change({ selected: same ? null : cell, hover: false });
      // 端のほうを選んだら、情報の欄に隠れないところまで動かす
      const at = extrasRef.current.selected && sceneRef.current?.where(cell);
      if (at) sceneRef.current?.view.reveal(at, at.unit);
    },
    [change, clear, buildChosen],
  );

  // マウスを動かしたとき、選んでいる砲台を置いたときの射程を見せる
  const hover = useCallback(
    (left: number, top: number) => {
      const { choice, dragging, selected, hover: following } = extrasRef.current;
      // 押して決めた区画があるときは、そのままにする
      if (!choice || dragging || (selected && !following)) return;
      const cell = sceneRef.current?.cellAt(left, top);
      const usable = cell && canBuildAt(battleRef.current, cell.x, cell.y) ? cell : null;
      change({ selected: usable, hover: true });
    },
    [change],
  );

  // カードを押した。区画を選んでいれば、そこに置いたときの射程を見せる（同じカードをもう一度押すと置く）。
  // 選んでいなければ、置ける区画を光らせる（もう一度押すとやめる）
  const choose = useCallback(
    (kind: TowerKind) => {
      primeAudio();
      const battle = battleRef.current;
      if (battle.result || !stage.towers.includes(kind)) return;
      const { selected, choice } = extrasRef.current;
      const empty = selected && !towerAt(battle, selected.x, selected.y) ? selected : null;
      if (choice !== kind) {
        playPick();
        change({ choice: kind, selected: empty, aiming: null, hover: false });
      } else if (empty) buildChosen(kind);
      else clear();
    },
    [stage, change, clear, buildChosen],
  );

  // カードから砲台を運ぶ
  const carry = useCallback(
    (kind: TowerKind, left: number, top: number, mouse: boolean) => {
      if (battleRef.current.result || propsRef.current.paused) return;
      const inside = carryRef.current?.inside ?? false;
      carryRef.current = { x: left, y: top, lift: mouse ? 0 : FINGER_LIFT, inside };
      const { dragging, choice } = extrasRef.current;
      if (dragging && choice === kind) return;
      primeAudio();
      change({ choice: kind, selected: null, aiming: null, dragging: true, hover: false });
    },
    [change],
  );
  // 運んでいた砲台を離した。資材が足りなければ、その場所を選んだまま待つ
  const drop = useCallback(
    (place: boolean) => {
      const at = carryRef.current;
      carryRef.current = null;
      if (!at) return;
      const { selected, choice } = extrasRef.current;
      change({ dragging: false });
      if (!place || !choice) return clear();
      if (selected) return void buildChosen(choice);
      // マップの上の置けないところなら、砲台は選んだまま。カードの上に戻したらやめる
      const board = boardRef.current;
      if (board && at.y < board.clientHeight && at.x < board.clientWidth && at.x > 0) playRefuse();
      else clear();
    },
    [boardRef, change, clear, buildChosen],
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
    clear();
  }, [withTower, clear]);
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
  const toggleZoom = useCallback(() => sceneRef.current?.view.toggle(), []);
  const viewOf = useCallback(() => sceneRef.current?.view ?? null, []);
  // お手本で指す区画の、画面の上の場所
  const spotAt = useCallback(() => sceneRef.current?.where(spot) ?? null, [spot]);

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
          if ((!choice && towerAt(battleRef.current, x, y)) || canBuildAt(battleRef.current, x, y)) {
            change({ selected: { x, y }, hover: false });
            const at = sceneRef.current?.where({ x, y });
            if (at) sceneRef.current?.view.reveal(at, at.unit * 1.5);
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
      else if (stage.skills["qwe".indexOf(event.key.toLowerCase())]) {
        castSkill(stage.skills["qwe".indexOf(event.key.toLowerCase())]);
      } else if (event.key === "n" || event.key === "N") nextWave();
      else if (event.key === " " && !onButton) {
        event.preventDefault();
        toggleHold();
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [swap, stage, change, choose, buildChosen, castSkill, nextWave, toggleHold]);

  return {
    view,
    unsupported,
    zoom,
    press,
    hover,
    choose,
    buildChosen,
    castSkill,
    carry,
    drop,
    strengthen,
    sellTower,
    switchAim,
    nextWave,
    toggleHold,
    cycleSpeed,
    toggleZoom,
    viewOf,
    spotAt,
    clear,
  };
}
