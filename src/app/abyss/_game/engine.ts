/* eslint-disable */
// @ts-nocheck -- 試作（doc-repo/06-games/abyss/prototype.html）から、見た目と動きを変えないようにほぼそのまま移した。型付けと分割は次の段階で行う
// 深淵の墓標のゲーム本体。root の中の決まった id の要素（AbyssGame.tsx が出す）を使って動く。
// opts: { volume: 効果音 0〜100, bgm: BGM 0〜100, calm: 画面の揺れ・光を抑えるか }。初めはキー入力を受け付けない（スタート画面の間）。
// onPause: Esc などで一時停止したとき。onTitle: 拠点の「スタート画面へ」を押したとき
// onDive({ floor, runs }): 潜り始めたとき。onRunEnd({ result, floor }): 生還（return）・力尽きた（death）・途中でやめた（abandon）とき
// 戻り値の stop を呼ぶと、描画の繰り返し・キー入力・大きさの監視を止める。ほかはスタート画面の設定から呼ぶ
export function startAbyss(root, opts = {}) {
  let mapMode = opts.mapMode || "corner",
    inputOn = false,
    vol = (opts.volume ?? 100) / 100,
    // BGM の音量（0〜1）
    musVol = (opts.bgm ?? 60) / 100,
    calm = !!opts.calm;
  const offs = [];
  const on = (t, ev, fn) => {
    t.addEventListener(ev, fn);
    offs.push(() => t.removeEventListener(ev, fn));
  };
  let raf = 0,
    stopped = false;

  const $ = (s) => root.querySelector(s);
  const cv = $("#cv"),
    ctx = cv.getContext("2d"),
    stage = $("#stage");
  const dark = document.createElement("canvas"),
    dg = dark.getContext("2d");
  const T = 16,
    MW = 48,
    MH = 36;
  let rnd = Math.random;
  const R = (n) => (rnd() * n) | 0;
  const pick = (a) => a[R(a.length)];
  const rf = (a, b) => a + rnd() * (b - a);
  const mulberry = (a) => () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const WEEK0 = Date.UTC(1970, 0, 4, 15),
    WMS = 604800000;
  const weekNow = () => Math.floor((Date.now() - WEEK0) / WMS);
  const wDate = (ms) => {
    const d = new Date(ms + 9 * 3600e3);
    return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
  };
  const weekLabel = (w) => `${wDate(WEEK0 + w * WMS)}〜${wDate(WEEK0 + (w + 1) * WMS - 86400e3)}`;
  let runWeek = weekNow();
  const remain = () => {
    const h = (WEEK0 + (weekNow() + 1) * WMS - Date.now()) / 3600e3;
    return h >= 24 ? `${Math.floor(h / 24)}日` : `${Math.max(1, Math.floor(h))}時間`;
  };
  let S = 3,
    VW = 320,
    VH = 200;
  const KEY = "pikopla-abyss-v1";
  const STARTER = { id: "start", type: "sword", rar: 0, atk: 2, aff: [], skill: null, name: "錆びた剣", value: 5 };
  let save = {
    bank: 0,
    hpLv: 0,
    atkLv: 0,
    // 拠点の強化（UPS）。移動の速さ・会心率・会心のダメージ・攻撃の速さ
    moveLv: 0,
    critLv: 0,
    critDLv: 0,
    spdLv: 0,
    potions: 0,
    // 着ているスキンと、持っているスキン
    skin: "hood",
    skins: ["hood"],
    // 自分の墓標の形と、持っている形。買った言葉の組
    graveStyle: "stone",
    graveStyles: ["stone"],
    words: [],
    // 倉庫を広げた段数（storeMax）
    storeLv: 0,
    // 持ち込みの道具（拠点で買い、次に潜るときに持っていく）
    tools: { map: 0, torch: 0, ret: 0 },
    deepest: 0,
    runs: 0,
    graves: [],
    equip: STARTER,
    store: [],
    debug: false,
    god: true,
    // 確認用モードで選んでいるチート（cheat() で読む）。null なら ON にしたときに初めの組み合わせにする
    cheats: null,
    // 倒したエリアのボスの数（強化の上限が上がる）
    cleared: 0,
    gates: [],
    wOff: 0,
    // みんなの墓標の冒険者の ID（ブラウザで作る UUID）と、墓標に刻む名前。nameSent はサーバーに送れたか
    pid: null,
    name: "",
    nameSent: false,
    // 初めての人へのヒントのうち、もう出したもの（TIPS のキー）。null はヒントを足す前の保存（start で決める）
    tips: null,
  };

  /* ---------- pixel art ---------- */
  const mk = (w, h, fn) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    fn(c.getContext("2d"));
    return c;
  };
  const px = (g, c, x, y, w = 1, h = 1) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  function spr(rows, pal, top = 0) {
    return mk(16, 16, (g) =>
      rows.forEach((r, y) => {
        r = r.padEnd(16, ".").slice(0, 16);
        for (let x = 0; x < 16; x++) {
          const c = pal[r[x]];
          if (c) px(g, c, x, y + top);
        }
      }),
    );
  }
  const flipC = (c) =>
    mk(c.width, c.height, (g) => {
      g.translate(c.width, 0);
      g.scale(-1, 1);
      g.drawImage(c, 0, 0);
    });
  const whiteC = (c) =>
    mk(c.width, c.height, (g) => {
      g.drawImage(c, 0, 0);
      g.globalCompositeOperation = "source-in";
      px(g, "#fff", 0, 0, c.width, c.height);
    });
  const set4 = (c) => ({ n: c, f: flipC(c), w: whiteC(c), wf: flipC(whiteC(c)) });
  const O = "#120d17";
  // 冒険者（案A フードの探索者）。横・下（手前）・上（奥）の3向き。左は横を裏返す
  const PP = {
    o: O,
    H: "#3d5a44",
    L: "#6f9e72",
    h: "#1c2a22",
    s: "#e8b98a",
    e: "#1a1220",
    C: "#6a5238",
    c: "#3e2e20",
    B: "#b08a4a",
    k: "#55555e",
    Y: "#ffd36b",
    y: "#ff8a2a",
    b: "#3a2c20",
  };
  const pSide = [
    "................",
    "......ooooo.....",
    ".....oHHHHHo....",
    "....oHLLHHHHo...",
    "...oHLHHHhhhho..",
    "..oHHHHhssssso..",
    ".oHHHHhssesseo..",
    ".oHooHhsssssso..",
    "..o..oHhhhhho...",
    ".....oCCCCCCo...",
    "....oCLCCCCCso..",
    "....oCLCBBBCok..",
    "....oCCCCCCCoYo.",
    "....occCCCCcoyo.",
  ];
  const pFront = [
    "................",
    "......oooo......",
    ".....oHHHHo.....",
    "....oHLHHHHo....",
    "...oHLHHHHHHo...",
    "...oHhhhhhhHo...",
    "...oHhsssshHo...",
    "...oHhessehHo...",
    "...oHhsssshHo...",
    "....oCCCCCCo....",
    "...oCLCCCCCCo...",
    "..osLCBBBCCso...",
    "...oCCCCCCCoYo..",
    "...occCCCCcoyo..",
  ];
  const pBack = [
    "................",
    "......oooo......",
    ".....oHHHHo.....",
    "....oHLHHHHo....",
    "...oHLHHHHHHo...",
    "...oHHHHHHHHo...",
    "...oHhHHHHhHo...",
    "...oHhHHHHhHo...",
    "....ohhhhhho....",
    "....oCCCCCCo....",
    "...oCCCCCCCCo...",
    "..osCCCCCCCCso..",
    "...oCcCCCCcCo...",
    "...occcccccco...",
  ];
  const legS = [
    [".....obo..obo...", ".....ooo..ooo..."],
    ["....obo....obo..", "....ooo....ooo.."],
  ];
  const legF = [
    ["....obo..obo....", "....ooo..ooo...."],
    ["....obo..ooo....", "....ooo........."],
  ];
  // スキン（冒険者の見た目）。拠点で金で買って着替える。どれも横・下・上の3向き。arm は攻撃のときの袖と手の色
  const SKINS = [
    {
      k: "hood",
      name: "フードの探索者",
      cost: 0,
      desc: "はじめの姿。腰に小さなランタン",
      pal: PP,
      arm: ["C", "s"],
      side: pSide,
      front: pFront,
      back: pBack,
    },
    {
      k: "knight",
      name: "鉄兜の剣士",
      cost: 400,
      desc: "鉄の兜に赤い飾り。暗い所でも目のすき間が光る",
      pal: {
        o: O,
        R: "#d0483c",
        r: "#8a2a24",
        M: "#8a93a6",
        W: "#dfe4ee",
        k: "#1a1a24",
        E: "#8fd3ff",
        P: "#6a7286",
        T: "#3b5bdb",
        t: "#26398f",
        B: "#c8a24a",
        s: "#e8b98a",
        b: "#55555e",
      },
      arm: ["T", "s"],
      side: [
        "......RRR.......",
        ".....oRRRoo.....",
        ".....oMMMMoo....",
        "....oMWMMMMMo...",
        "....oMWMMkkko...",
        "....oMMMMkEko...",
        "....oMMMMMMMo...",
        ".....oMMMMMo....",
        "....oPPRRRRo....",
        "...oPPPTTTTTo...",
        "...oPPoTTTTso...",
        "....ooTTBBTo....",
        "....oTTTTTTo....",
        "....otttttto....",
      ],
      front: [
        ".......RRR......",
        "......oRRoo.....",
        ".....oMMMMMo....",
        "....oMWMMMMMo...",
        "....oMWkkkkko...",
        "....oMMkEkkEo...",
        "....oMMMMMMMo...",
        "...oPPoRRRoPPo..",
        "..oPPPTTTTTPPPo.",
        "..oPPoTtTTtoPPo.",
        "..osoTTTBBTToso.",
        "...ooTTTTTTToo..",
        "....oTTTTTTTo...",
        "....ottttttto...",
      ],
      back: [
        ".......RRR......",
        "......oRRRo.....",
        ".....oMMMMMo....",
        "....oMWMMMMMo...",
        "....oMWMMMMMo...",
        "....oMMMMMMMo...",
        "....oMMMMMMMo...",
        "...oPPoRRRoPPo..",
        "..oPPPRRRRRPPPo.",
        "..oPPoRRRRRoPPo.",
        "..osoRRRRRRRoso.",
        "...ooRRRRRRRoo..",
        "....oRrRRRrRo...",
        "....orrrrrrro...",
      ],
    },
    {
      k: "keeper",
      name: "白い外套の墓守",
      cost: 400,
      desc: "白いフードと長い外套。腰に青い灯り",
      pal: {
        o: O,
        W: "#dcd8e6",
        L: "#ffffff",
        w: "#9a94b0",
        s: "#f0cfae",
        e: "#2a2a5a",
        G: "#8fd3ff",
        g: "#3f88d8",
        k: "#6a5a48",
        b: "#4a4458",
      },
      arm: ["W", "s"],
      side: [
        "................",
        "......ooooo.....",
        ".....oWWWWWo....",
        "....oWLLWWWWo...",
        "...oWLWWWwwwwo..",
        "...oWWWWwsssso..",
        "..oWWWWwsseseo..",
        "..oWWWWwsssso...",
        "...oWWWWwwwwo...",
        "....oWWWWWWo....",
        "....oWLWWWWso...",
        "...oWWLWWWWokG..",
        "...oWWWWwWWokg..",
        "...owwwwwwwwo...",
      ],
      front: [
        "................",
        "......oooo......",
        ".....oWWWWo.....",
        "....oWLWWWWo....",
        "...oWLwwwwWWo...",
        "...oWwsssswWo...",
        "...oWwessewWo...",
        "...oWwsssswWo...",
        "....owwwwwwo....",
        "...oWLWWWWWWo...",
        "..osLWWWWWWWso..",
        "...oWWWwWWWokG..",
        "...oWWWwWWWokg..",
        "...owwwwwwwwo...",
      ],
      back: [
        "................",
        "......oooo......",
        ".....oWWWWo.....",
        "....oWLWWWWo....",
        "...oWLWWWWWWo...",
        "...oWWWWWWWWo...",
        "...oWWWWWWWWo...",
        "...oWwWWWWwWo...",
        "....oWWWWWWo....",
        "...oWLWWWWWWo...",
        "..osWWWWWWWWso..",
        "...oWWWwWWWWo...",
        "...oWWWwWWWWo...",
        "...owwwwwwwwo...",
      ],
    },
    {
      k: "teal",
      name: "青緑の髪の旅人",
      cost: 150,
      desc: "はじめの試作の姿",
      pal: {
        o: O,
        H: "#2f8f83",
        L: "#7fe0c8",
        h: "#1d5e57",
        s: "#f2c79a",
        e: "#2a1a12",
        C: "#3d4f8f",
        c: "#28336a",
        B: "#c8a24a",
        y: "#ffe08a",
        b: "#3a3048",
      },
      arm: ["C", "s"],
      side: [
        "................",
        "......oooo......",
        ".....oHHHHo.....",
        "....oHLLHHHo....",
        "...oHLHHHHHHo...",
        "...oHHHHsssHo...",
        "...oHHHsseseo...",
        "....ohHsssso....",
        "...oCCCCCCCCo...",
        "..oCLCCCCCCcCo..",
        "..oCLCBBBBByCo..",
        "..oCCCCCCCCcCo..",
        "...oCCCCCCcco...",
        "...occcccccco...",
      ],
      front: [
        "................",
        "......oooo......",
        ".....oHHHHo.....",
        "....oHLLHHHo....",
        "...oHLHHHHHHo...",
        "...oHHssssHHo...",
        "...oHsessesHo...",
        "....ohssssho....",
        "...oCCCCCCCCo...",
        "..oCLCCCCCCcCo..",
        "..oCLCBBBBByCo..",
        "..oCCCCCCCCcCo..",
        "...oCCCCCCcco...",
        "...occcccccco...",
      ],
      back: [
        "................",
        "......oooo......",
        ".....oHHHHo.....",
        "....oHLLHHHo....",
        "...oHLHHHHHHo...",
        "...oHHHHHHHHo...",
        "...oHhHHHHhHo...",
        "....ohhhhhho....",
        "...oCCCCCCCCo...",
        "..oCLCCCCCCcCo..",
        "..oCLCCCCCCcCo..",
        "..oCCCCCCCCcCo..",
        "...oCCCCCCcco...",
        "...occcccccco...",
      ],
    },
  ];
  const PLS = Object.fromEntries(
    SKINS.map((sk) => [
      sk.k,
      {
        s: legS.map((l) => set4(spr([...sk.side, ...l], sk.pal))),
        d: legF.map((l) => set4(spr([...sk.front, ...l], sk.pal))),
        u: legF.map((l) => set4(spr([...sk.back, ...l], sk.pal))),
      },
    ]),
  );
  const skinOf = () => SKINS.find((sk) => sk.k === save.skin) || SKINS[0];
  const armC = () => skinOf().pal[skinOf().arm[0]],
    handC = () => skinOf().pal[skinOf().arm[1]];
  const slimeRows = [
    "......oooo......",
    "....ooGGggoo....",
    "...oGLLgggggo...",
    "..oGLggggggggo..",
    "..ogepggggepgo..",
    ".oggeeggggeeggo.",
    ".oggggggggggggo.",
    ".odggggggggggdo.",
    "..oddddddddddo..",
    "...oooooooooo...",
  ];
  const SL = set4(
    spr(slimeRows, { o: O, g: "#4fbf5a", G: "#8be36b", L: "#d9ffb0", d: "#2e7a3c", e: "#fff", p: "#14231a" }, 6),
  );
  const PSL = set4(
    spr(slimeRows, { o: O, g: "#9a55c8", G: "#c48ae8", L: "#f0d6ff", d: "#5e2f82", e: "#d7ff8a", p: "#1a2a10" }, 6),
  );
  const BP = { o: O, W: "#5b3a7a", w: "#8a62b5", V: "#3d2552", r: "#ff4d4d" };
  const BT = [
    set4(
      spr(
        [
          ".o............o.",
          ".oo..........oo.",
          ".oWo...oo...oWo.",
          ".oWWo.oVVo.oWWo.",
          ".owWWoVVVVoWWwo.",
          "..owWVrVVrVWwo..",
          "...oWVVVVVVWo...",
          "....ooVVVVoo....",
          "......oVVo......",
          "......o..o......",
        ],
        BP,
        3,
      ),
    ),
    set4(
      spr(
        [
          "......oVVo......",
          ".....oVVVVo.....",
          ".oooWVrVVrVWooo.",
          "owwWWVVVVVVWWwwo",
          "oWWo.oVVVVo.oWWo",
          ".oo...oVVo...oo.",
          "......o..o......",
        ],
        BP,
        5,
      ),
    ),
  ];
  const SK = set4(
    spr(
      [
        "................",
        "......oooo......",
        ".....owwwwo.....",
        "....owwwwwwo....",
        "....owrwwrwo....",
        "....owwwwwwo....",
        ".....owkkwo.....",
        "......owwo......",
        "....ooWwwWoo....",
        "...owoWkkWowo...",
        "...owoWwwWowo...",
        "....o.owwo.o....",
        ".....owwwwo.....",
        ".....owoowo.....",
        ".....owoowo.....",
        "....owwoowwo....",
      ],
      { o: O, w: "#e8e2cf", W: "#a9a18c", k: "#1a1220", r: "#ff6a3d" },
    ),
  );
  const TD = set4(
    spr(
      [
        "....oo....oo....",
        "...oeeo..oeeo...",
        "...oepGooGepo...",
        "..oGGGGGGGGGGo..",
        ".oGGggggggggGGo.",
        ".oggyyyyyyyyggo.",
        "oddgyyyyyyyygddo",
        "odddoooooooodddo",
        ".oo..........oo.",
      ],
      { o: O, g: "#4f8a3c", G: "#7cbf5a", y: "#e8d36a", e: "#fff", p: "#111", d: "#335e28" },
      6,
    ),
  );
  const SH = set4(
    spr(
      [
        "....oooooooo....",
        "...oRRrrwrrro...",
        "..oRwRrrrrwrro..",
        "..orrrrwrrrrro..",
        ".orrwrrrrrwrrro.",
        ".oooooooooooooo.",
        ".....owwwwo.....",
        ".....oewweo.....",
        ".....owwwwo.....",
        ".....oWwwWo.....",
        "....oWWwwWWo....",
        "....oooooooo....",
      ],
      { o: O, r: "#c8463c", R: "#e8736a", w: "#f3e6cf", W: "#c9b89a", e: "#222" },
      3,
    ),
  );
  const LZ = set4(
    spr(
      [
        "..........ooo...",
        ".........oRRRo..",
        "........oRekRRo.",
        "...ooooorRRRRRo.",
        "oooRRRRRRRRRRo..",
        "orrrrrrrrrrro...",
        ".oryoryoryo.....",
        "..o..o..o.......",
      ],
      { o: O, r: "#b8401f", R: "#e8702f", y: "#ffd36b", e: "#fff", k: "#111" },
      8,
    ),
  );
  const WS = set4(
    spr(
      [
        "......r.........",
        ".....rr...r.....",
        "....rryr.rr.....",
        "....ryyyrry.....",
        "...rryYYyyrr....",
        "...ryYYYYyyr....",
        "..rryYkYYkyrr...",
        "..ryyYYYYYYyr...",
        "..ryyYYkkYYyr...",
        "...ryyYYYYyyr...",
        "...rryyyyyyrr...",
        "....rrryyrrr....",
        "......rrrr......",
      ],
      { r: "#e0441f", y: "#ff9a2a", Y: "#fff3b0", k: "#5a1400" },
      2,
    ),
  );
  const GM = set4(
    spr(
      [
        "....oooooooo....",
        "...oSSLLSSSSo...",
        "...oSLssssSSo...",
        "...oSslsslsSo...",
        "..ooSSssssSSoo..",
        ".oSSoSSSSSSoSSo.",
        "oSLSoSlSSlSoSLSo",
        "oSSSoSSllSSoSSSo",
        "oSSdoSSSSSSodSSo",
        ".ooooSSSSSSoooo.",
        "....oSSddSSo....",
        "...oSSSo.oSSSo..",
        "...ooooo.ooooo..",
      ],
      { o: O, s: "#6b5048", S: "#8a6a5c", L: "#b08a74", l: "#ffb347", d: "#3e2c27" },
      3,
    ),
  );
  // 氷の聖堂の敵（氷の亡霊・雪の骸骨・氷の結晶）とボス（氷の大司教）
  const WR = set4(
    spr(
      [
        ".....oooooo.....",
        "....oWWWWWWo....",
        "...oWLLWWWWWo...",
        "...oWLkWWkWWo...",
        "...oWWkWWkWWo...",
        "...oWWWWWWWWo...",
        "..oWWWWbbWWWWo..",
        "..oWbWWWWWWbWo..",
        "..oWWWWWWWWWWo..",
        "...oWbWWWWbWo...",
        "...oWWoWWoWWo...",
        "....oo.oo.oo....",
      ],
      { o: "#2a4a66", W: "#bfe8ff", L: "#f2fbff", b: "#8fc6e8", k: "#123048" },
      2,
    ),
  );
  const SKI = set4(
    spr(
      [
        "................",
        "......oooo......",
        ".....owwwwo.....",
        "....owwwwwwo....",
        "....owbwwbwo....",
        "....owwwwwwo....",
        ".....owkkwo.....",
        "......owwo......",
        "....ooWwwWoo....",
        "...owoWkkWowo...",
        "...owoWwwWowo...",
        "....o.owwo.o....",
        ".....owwwwo.....",
        ".....owoowo.....",
        ".....owoowo.....",
        "....owwoowwo....",
      ],
      { o: O, w: "#e6f4ff", W: "#9cc4de", k: "#14202c", b: "#5ad0ff" },
    ),
  );
  const CR = set4(
    spr(
      [
        ".......o........",
        "......oLo.......",
        "......oLbo......",
        ".....oLbbo......",
        "..o..oLbbbo..o..",
        ".oLo.oLbbbo.oLo.",
        ".oLbooLbbdooLbo.",
        "..oLboLbbdoLbo..",
        "..oLbbLbbdbbdo..",
        "...oLbbbbbbdo...",
        "...oooooooooo...",
        "..oSSSSSSSSSSo..",
        "..oooooooooooo..",
      ],
      { o: "#1c3550", L: "#e6f8ff", b: "#7fc8f0", d: "#3f88b8", S: "#4a5068" },
      3,
    ),
  );
  const BISHOP = set4(
    spr(
      [
        "......oooo......",
        ".....oyGGyo.....",
        "....oGGyyGGo....",
        "....oWWWWWWo....",
        "....oWkWWkWo....",
        "....oWWWWWWo....",
        "...oRRRWWRRRo...",
        "..oRRyRRRRyRRo..",
        "..oRRRRyyRRRRo..",
        ".oRRRRRyyRRRRRo.",
        ".oRRRRRyyRRRRRo.",
        ".orRRRRRRRRRRro.",
        "orrRRRRRRRRRRrro",
        "oooooooooooooooo",
      ],
      { o: "#16263a", G: "#bfe8ff", y: "#ffd36b", W: "#dfe9f2", k: "#2a5a88", R: "#6fa8d8", r: "#3e6e9e" },
      2,
    ),
  );
  // 深淵の敵（影・目玉・深淵の手）。目玉はボス（深淵の眼）にも大きくして使う
  const SHADE = set4(
    spr(
      [
        "......oooo......",
        ".....oSSSSo.....",
        "....oSSSSSSo....",
        "....oSpSSpSo....",
        "....oSSSSSSo....",
        ".....oSSSSo.....",
        "....oSSSSSSo....",
        "...oSSsSSsSSo...",
        "..oSSsSSSSsSSo..",
        "..oSsSSSSSSsSo..",
        "...oSSSSSSSSo...",
        "...oSSSoSSSSo...",
        "....oSo.oSSo....",
        ".....o...oo.....",
      ],
      { o: "#05030a", S: "#1a1028", s: "#2e1c48", p: "#d070ff" },
      1,
    ),
  );
  // 影の騎士（中ボス）。暗い床でも見えるように、影より明るくする
  const SHADEK = set4(
    spr(
      [
        "......oooo......",
        ".....oSSSSo.....",
        "....oSSSSSSo....",
        "....oSpSSpSo....",
        "....oSSSSSSo....",
        ".....oSSSSo.....",
        "....oSSSSSSo....",
        "...oSSsSSsSSo...",
        "..oSSsSSSSsSSo..",
        "..oSsSSSSSSsSo..",
        "...oSSSSSSSSo...",
        "...oSSSoSSSSo...",
        "....oSo.oSSo....",
        ".....o...oo.....",
      ],
      { o: "#05030a", S: "#3a2458", s: "#6a46a0", p: "#ffd0ff" },
      1,
    ),
  );
  const EYE = set4(
    spr(
      [
        "....oooooooo....",
        "...oWWWWWWWWo...",
        "..oWWrWWWWWWWo..",
        ".oWWWWiiiiWWWWo.",
        ".oWWWiikkiiWWro.",
        ".oWrWiikkiiWWWo.",
        ".oWWWWiiiiWWWWo.",
        "..oWWWWWWWrWWo..",
        "...oWWWWWWWWo...",
        "....oooooooo....",
        "......t..t......",
        ".....t....t.....",
      ],
      { o: "#1a0a20", W: "#e8dcd0", r: "#c84040", i: "#8a3ad8", k: "#0a0410", t: "#4a2a5a" },
      2,
    ),
  );
  const HAND = set4(
    spr(
      [
        "....o.o.o.o.....",
        "...oHoHoHoHo....",
        "...oHoHoHoHo....",
        "...oHHHHHHHo.o..",
        "...oHHHHHHHooHo.",
        "...oHHHHHHHHHo..",
        "....oHHHHHHHo...",
        ".....oHHHHHo....",
        ".....oHHHHHo....",
        "..oooodddddoooo.",
        ".oddddddddddddo.",
        "..oooooooooooo..",
      ],
      { o: "#05030a", H: "#3a2450", d: "#120a1c" },
      3,
    ),
  );
  const chestRows = [
    "...oooooooooo...",
    "..oBBBBBBBBBBo..",
    "..oBbbbbbbbbBo..",
    "..oggggGGggggo..",
    "..oBBBBggBBBBo..",
    "..obbbbGGbbbbo..",
    "..obbbbbbbbbbo..",
    "..oggggggggggo..",
    "..okkkkkkkkkko..",
    "...oooooooooo...",
  ];
  const CHP = { o: O, b: "#7a4a26", B: "#a86a36", g: "#d8b04a", G: "#fff0a0", k: "#3a2414", x: "#1a0f08" };
  const CH = spr(chestRows, CHP, 5),
    CHO = spr(
      ["...oooooooooo...", "..oxxxxxxxxxxo..", "..oxxxxxxxxxxo..", "..oggggggggggo..", ...chestRows.slice(4)],
      CHP,
      5,
    );
  // 持ち込みの道具のアイコン（拠点の「強化・道具」タブに出す）。地図の巻物・たいまつ・帰還の札
  const TOOL_SPR = {
    map: spr(
      [
        "................",
        "................",
        "..oo........oo..",
        ".oRro......oRro.",
        ".oRrooooooooRro.",
        ".oRrPPPPPPPPRro.",
        ".oRrPllPPxPxRro.",
        ".oRrPPlPPPxPRro.",
        ".oRrPPPllxPxRro.",
        ".oRrPpPPPPPPRro.",
        ".oRrPPPPPPPPRro.",
        ".oRrooooooooRro.",
        ".oRro......oRro.",
        "..oo........oo..",
      ],
      { o: O, R: "#c8a870", r: "#8a6a40", P: "#ecd8a8", p: "#c9b07c", l: "#8a6a40", x: "#d04030" },
      1,
    ),
    torch: spr(
      [
        "........o.......",
        ".......oYo......",
        ".......oYo......",
        "......oYWYo.....",
        ".....oyYWYyo....",
        ".....oyYWYyo....",
        ".....oyyYyyo....",
        "......oyyyo.....",
        ".....oKKKKKo....",
        "......okkko.....",
        ".......oSo......",
        ".......oSo......",
        ".......oso......",
        ".......oSo......",
        ".......oso......",
        "........o.......",
      ],
      { o: O, Y: "#ffd36b", W: "#fff6d8", y: "#ff8a2a", K: "#8a8a96", k: "#55555e", S: "#a86a36", s: "#7a4a26" },
    ),
    ret: spr(
      [
        "................",
        ".....oooooo.....",
        ".....oWWWWo.....",
        ".....oWbbWo.....",
        ".....oWWbWo.....",
        "...c.oWbbWo.c...",
        "..c..oWWWWo..c..",
        "..c..oWbWbo..c..",
        "..c..oWWbWo..c..",
        "...c.oWbWbo.c...",
        ".....oWWWWo.....",
        ".....oRRRRo.....",
        ".....oWWWWo.....",
        ".....oooooo.....",
      ],
      { o: O, W: "#f0e8d0", b: "#3a6ad8", R: "#d04030", c: "#8fd3ff" },
      1,
    ),
  };
  // 回復薬のアイコン（行商人の品に出す）。コルクの栓をした丸い瓶に、桃色の薬
  TOOL_SPR.pot = spr(
    [
      "......oooo......",
      "......oCCo......",
      "......oCco......",
      ".......oo.......",
      "......oGGo......",
      "......oGGo......",
      ".....oGGGGo.....",
      "....oGWPPPGo....",
      "...oGWPPPPPGo...",
      "...oGPPPPPPGo...",
      "...oGPPPPPpGo...",
      "...oGPPPPppGo...",
      "....oGpppppo....",
      ".....oooooo.....",
    ],
    { o: O, C: "#b08a5a", c: "#7a5a38", G: "#c8d8e8", W: "#ffffff", P: "#ff8fb0", p: "#c8507a" },
    1,
  );
  // 祝福の巻物（行商人の品）: 丸めた巻物に紫のひもと封、まわりに光の粒
  TOOL_SPR.bless = spr(
    [
      "..s..........s..",
      ".sYs............",
      "..s.....oo......",
      "......ooPPo.....",
      ".....oPPPPRo....",
      "....oPPPPRRo....",
      "...oPPPPRPPo....",
      "..oVVVVVVPo.....",
      "..oPvvVPPPo.....",
      "..oPPVPPPo......",
      ".oPPPPPPo....s..",
      ".oRPPPPo....sYs.",
      ".oRRPoo......s..",
      "..ooo...........",
    ],
    { o: O, P: "#ecd8a8", R: "#c9b07c", V: "#b07ae8", v: "#e0c8ff", Y: "#fff6d8", s: "#c9a8ff" },
    1,
  );
  // 砥石（行商人の品）: 灰色の砥石に刃を当てて、火花が散る
  TOOL_SPR.whet = spr(
    [
      "...........s.s..",
      "..oo.......sYs..",
      ".oHHo.....s.s.s.",
      ".oHHHo..........",
      "..oHHHoo........",
      "...ooKKWoo......",
      ".....oWWWWoo....",
      "......ooWWWWWo..",
      "..oooooooooooo..",
      ".oGGGGGGGGGGGGo.",
      ".oGgGGGGGgGGGGo.",
      ".oggggggggggggo.",
      ".okkkkkkkkkkkko.",
      "..oooooooooooo..",
    ],
    {
      o: O,
      W: "#e8eef4",
      K: "#8a8a96",
      H: "#a86a36",
      G: "#9aa0aa",
      g: "#6e7480",
      k: "#454a54",
      s: "#ffb347",
      Y: "#fff6d8",
    },
    1,
  );
  // 祝福の系統のアイコン（祭壇の画面に出す）。武器だけの祝福は、その武器のアイコンを使う
  const SYS_SPR = {
    fire: spr(
      [
        ".......oo.......",
        "......oyyo......",
        "......oyYo......",
        ".....oyYYyo.....",
        "....oyyYYyyo....",
        "...oyyYWWYyyo...",
        "...oyYWWWWYyo...",
        "..oryYWWWWYyro..",
        "..oryYWWWWYyro..",
        "..orryYWWYyrro..",
        "...orryYYyrro...",
        "....orrrrrro....",
        ".....oooooo.....",
      ],
      { o: O, r: "#d04020", y: "#ff8a2a", Y: "#ffd36b", W: "#fff6d8" },
      2,
    ),
    thunder: spr(
      [
        "........oooo....",
        ".......oYYWo....",
        "......oYYYo.....",
        ".....oYYYo......",
        "....oYYYoooo....",
        "...oYYYYYYWo....",
        "...ooooYYYo.....",
        "......oYYo......",
        ".....oYYo.......",
        "....oYYo........",
        "...oYo..........",
        "...oo...........",
      ],
      { o: O, Y: "#fff16a", W: "#ffffff" },
      2,
    ),
    ice: spr(
      [
        ".......W........",
        "....B..B..B.....",
        ".....B.B.B......",
        "......BBB.......",
        ".BBBBBBWBBBBBB..",
        "......BBB.......",
        ".....B.B.B......",
        "....B..B..B.....",
        ".......W........",
      ],
      { B: "#9fd8ff", W: "#ffffff" },
      3,
    ),
    blood: spr(
      [
        ".......oo.......",
        "......oRRo......",
        "......oRRo......",
        ".....oRRRRo.....",
        ".....oRRRRo.....",
        "....oRRRRRRo....",
        "...oRWRRRRRRo...",
        "...oRWRRRRRRo...",
        "...oRRRRRRrRo...",
        "...oRRRRRrrRo...",
        "....oRRrrrRo....",
        ".....oooooo.....",
      ],
      { o: O, R: "#ff5f6f", r: "#a02838", W: "#ffd0d6" },
      2,
    ),
    wind: spr(
      [
        ".........GGG....",
        "........G...G...",
        "............G...",
        "..GGGGGGGGGG....",
        "................",
        "GGGGGGGGGGGGGg..",
        "..............G.",
        "..........G...G.",
        "...........GGG..",
        "................",
        "..ggGGGGGGGG....",
        "............G...",
        "..........GG....",
      ],
      { G: "#8fe0a0", g: "#4e9a64" },
      1,
    ),
    greed: spr(
      [
        "....oooooooo....",
        "...oYYYWYYYYo...",
        "...oyyyyyyyyo...",
        "....oooooooo....",
        "...oYYYWYYYYo...",
        "...oyyyyyyyyo...",
        "....oooooooo....",
        "...oYYYWYYYYo...",
        "...oyyyyyyyyo...",
        "....oooooooo....",
        "...oYYYWYYYYo...",
        "...oyyyyyyyyo...",
        "....oooooooo....",
      ],
      { o: O, Y: "#ffd36b", y: "#b8862a", W: "#fff6d8" },
      2,
    ),
    any: spr(
      [
        ".......W........",
        ".......Y........",
        "......YYY.......",
        "......YWY.......",
        ".....YYWYY......",
        "WYYYYYWWWYYYYYW.",
        ".....YYWYY......",
        "......YWY.......",
        "......YYY.......",
        ".......Y........",
        ".......W........",
      ],
      { Y: "#ffd36b", W: "#fff6d8" },
      3,
    ),
  };
  const sysUrls = {},
    SYS_URL = (sy) => (sysUrls[sy] ||= SYS_SPR[sy].toDataURL()),
    blessImg = (b) => (b.sys === "weapon" ? wicon({ type: b.only, rar: 3 }) : SYS_URL(b.sys));
  const toolUrls = {},
    toolImg = (k) => (toolUrls[k] ||= TOOL_SPR[k].toDataURL());
  const tombRows = [
    "......oooo......",
    ".....oSSSSo.....",
    "....oSLSkSSo....",
    "....oSLkkkSo....",
    "....oSLSkSDo....",
    "....oSSSkSDo....",
    "....oSSSSSDo....",
    "....oSSSSSDo....",
    "....omSSSSDo....",
    "...ommSSSmDmo...",
    "..oooooooooooo..",
    "..okkkkkkkkkko..",
  ];
  const TOMBP = { o: O, S: "#6c6878", L: "#9a95a8", D: "#48445a", k: "#2a2633", m: "#4f7a45" };
  const TB = spr(tombRows, TOMBP, 2),
    TBOWN = spr(tombRows, { ...TOMBP, S: "#7a6a5c", L: "#b09a80", D: "#55463c" }, 2);
  // 墓標の形（拠点で金で買って選ぶ）。ほかの人の本物の墓標も、その人が選んだ形で描く（石の墓標だけは、
  // 自分のものと見分けられるよう、ほかの人のものは灰色の石 TB で描く）。昔の冒険者の墓標はいつも灰色の石
  const GRAVES = [
    { k: "stone", name: "石の墓標", cost: 0, desc: "はじめの形", s: TBOWN },
    {
      k: "cross",
      name: "木の十字",
      cost: 120,
      desc: "木を組んだ十字",
      s: spr(
        [
          "......oooo......",
          "......oWLo......",
          "...ooooWLoooo...",
          "...oWWWWLWWWo...",
          "...ooooWLoooo...",
          "......oWLo......",
          "......oWLo......",
          "......oWDo......",
          "......oWDo......",
          "...mmmoWDommm...",
          "..oooooooooooo..",
          "..okkkkkkkkkko..",
        ],
        { o: O, W: "#8a5a32", L: "#b07a48", D: "#5e3b20", k: "#2a2633", m: "#4f7a45" },
        2,
      ),
    },
    {
      k: "blade",
      name: "剣の墓標",
      cost: 200,
      desc: "地面に突き立てた剣",
      s: spr(
        [
          ".......oo.......",
          "......oGGo......",
          "......oHHo......",
          "....oGGGGGGo....",
          "......oSLo......",
          "......oSLo......",
          "......oSLo......",
          "......oSLo......",
          "...ooddSLddoo...",
          "..oddddddddddo..",
          "..oooooooooooo..",
          "..okkkkkkkkkko..",
        ],
        { o: O, G: "#d8b04a", H: "#8a5530", S: "#9aa6b4", L: "#e8eef8", d: "#5a4636", k: "#2a2633" },
        2,
      ),
    },
    {
      k: "crystal",
      name: "水晶の墓標",
      cost: 300,
      desc: "青く澄んだ水晶",
      s: spr(
        [
          ".......oo.......",
          "......oCLo......",
          ".....oCCLLo.....",
          ".....oCCLLo.....",
          "....oCCCLLDo....",
          "....oCCCLLDo....",
          "....oCCCLDDo....",
          "....oCCCLDDo....",
          ".....oCCLDo.....",
          "...ommoCDommo...",
          "..oooooooooooo..",
          "..okkkkkkkkkko..",
        ],
        { o: O, C: "#5fb0e8", L: "#d8f4ff", D: "#2f6ea8", k: "#2a2633", m: "#4f7a45" },
        2,
      ),
    },
  ];
  const graveOf = (k) => (GRAVES.find((g) => g.k === k) || GRAVES[0]).s;
  const otherGraveOf = (k) => (k && k !== "stone" && GRAVES.some((g) => g.k === k) ? graveOf(k) : TB);
  // 武器の色はレア度で変える。s 刃の明るい所・S 刃の影と刃先・h 柄と弓の木・d 柄の暗い所・g 鍔と弓の先・w 弦・
  // tr 剣の軌跡と矢の尾の色（r,g,b）・k 当たったときの火花
  const WPS = [
    {
      o: O,
      s: "#b9b4aa",
      S: "#7a756c",
      h: "#6e4a2c",
      d: "#4a3220",
      g: "#8a7650",
      w: "#cfc8b6",
      tr: "220,214,200",
      k: "#ffe08a",
    },
    {
      o: O,
      s: "#dfe6ee",
      S: "#9aa6b4",
      h: "#8a5530",
      d: "#5e3b20",
      g: "#d8b04a",
      w: "#e8e2cf",
      tr: "143,211,255",
      k: "#ffe08a",
    },
    {
      o: O,
      s: "#dcefff",
      S: "#5aa9ff",
      h: "#34557e",
      d: "#223a5a",
      g: "#e8f2ff",
      w: "#cfe6ff",
      tr: "90,169,255",
      k: "#9fd0ff",
    },
    {
      o: O,
      s: "#f2e4ff",
      S: "#a868e8",
      h: "#4a2c66",
      d: "#2e1a44",
      g: "#d79bff",
      w: "#ead6ff",
      tr: "199,125,255",
      k: "#e2b8ff",
    },
    {
      o: O,
      s: "#fff4d2",
      S: "#ff9a2a",
      h: "#6a2018",
      d: "#401010",
      g: "#ffd24a",
      w: "#ffe7b0",
      tr: "255,166,43",
      k: "#ffd36b",
    },
  ];
  const mkIcons = (WP) => ({
    sword: set4(
      spr(
        [
          "............oo..",
          "...........osSo.",
          "..........osSo..",
          ".........osSo...",
          "........osSo....",
          ".......osSo.....",
          "......osSo......",
          "..o..osSo.......",
          "..ogosSo........",
          "...oggo.........",
          "...ohgo.........",
          "..ohoogo........",
          ".oho..o.........",
          ".oo.............",
        ],
        WP,
        1,
      ),
    ),
    spear: set4(
      spr(
        [
          ".............oo.",
          "............osSo",
          "...........ossSo",
          "..........osSSo.",
          ".........ohoo...",
          "........oho.....",
          ".......oho......",
          "......oho.......",
          ".....oho........",
          "....oho.........",
          "...oho..........",
          "..oho...........",
          ".oho............",
          ".oo.............",
        ],
        WP,
        1,
      ),
    ),
    bow: set4(
      spr(
        [
          "......oo........",
          ".....ohho.......",
          "....ohoow.......",
          "....oho.w.......",
          "...oho..w.......",
          "...oho..w.......",
          "...ogo..w.......",
          "...ogo..w.......",
          "...oho..w.......",
          "...oho..w.......",
          "....oho.w.......",
          "....ohoow.......",
          ".....ohho.......",
          "......oo........",
        ],
        WP,
        1,
      ),
    ),
  });
  const ICONS = WPS.map(mkIcons),
    iconOf = (w) => ICONS[w.rar][w.type];
  // 画面の文字の横に出す武器のアイコン（床に落ちたときと同じ絵。種類とレア度で変わる）
  const wiconUrls = {},
    wicon = (w) => (wiconUrls[w.type + w.rar] ||= iconOf(w).n.toDataURL());

  /* ---------- areas & tiles ---------- */
  let sd = 7;
  const sr = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  function tileSet(c, seed) {
    sd = seed;
    return {
      floor: [0, 1, 2, 3].map((v) =>
        mk(T, T, (g) => {
          px(g, c.f, 0, 0, 16, 16);
          for (let i = 0; i < 34; i++) px(g, sr() < 0.5 ? c.fl : c.fd, (sr() * 16) | 0, (sr() * 16) | 0);
          px(g, c.gr, 0, 15, 16, 1);
          px(g, c.gr, 15, 0, 1, 16);
          px(g, c.gl, 0, 0, 15, 1);
          px(g, c.gl, 0, 0, 1, 15);
          if (v === 1) {
            px(g, c.gr, 0, 7, 15, 1);
            px(g, c.gr, 7, 0, 1, 7);
            px(g, c.gl, 0, 8, 15, 1);
          }
          if (v === 2) {
            px(g, c.gr, 3, 4);
            px(g, c.gr, 4, 5, 2, 1);
            px(g, c.gr, 6, 6, 1, 2);
            px(g, c.gr, 7, 8);
            px(g, c.gr, 8, 9, 2, 1);
          }
          if (v === 3) {
            px(g, c.m1, 2, 10, 2, 1);
            px(g, c.m2, 3, 11, 3, 1);
            px(g, c.m1, 10, 3, 2, 1);
            px(g, c.m2, 11, 4);
          }
        }),
      ),
      wall: [0, 1].map((v) =>
        mk(T, T, (g) => {
          px(g, c.w, 0, 0, 16, 16);
          if (c.rock) {
            for (let i = 0; i < 16; i++)
              px(
                g,
                sr() < 0.5 ? c.wl : c.wd,
                (sr() * 14) | 0,
                (sr() * 12) | 0,
                2 + ((sr() * 3) | 0),
                1 + ((sr() * 2) | 0),
              );
            px(g, c.wl, 0, 0, 16, 1);
          } else
            for (let r = 0; r < 4; r++) {
              const y = r * 4;
              px(g, c.wl, 0, y, 16, 1);
              px(g, c.wd, 0, y + 3, 16, 1);
              for (let x = (r % 2) * 4; x < 16; x += 8) px(g, c.wd, x, y, 1, 3);
            }
          for (let i = 0; i < 12; i++) px(g, c.ws, (sr() * 16) | 0, (sr() * 14) | 0);
          px(g, c.wb, 0, 14, 16, 2);
          if (v === 1) {
            px(g, c.m1, 2, 11, 3, 3);
            px(g, c.m2, 3, 10, 2, 1);
            px(g, c.m1, 9, 13, 2, 1);
          }
        }),
      ),
    };
  }
  const AREAS = [
    {
      name: "石の地下墓地",
      short: "墓地",
      cave: 0,
      pool: ["slime", "slime", "bat", "skel", "skel"],
      early: ["slime", "slime", "bat"],
      dark: "rgba(5,3,10,.95)",
      glow: "rgba(255,130,40,.2)",
      lamp: "torch",
      haz: 0,
      tiles: tileSet(
        {
          f: "#2a2332",
          fl: "#322a3b",
          fd: "#231d2a",
          gr: "#1b1621",
          gl: "#362e41",
          w: "#463b55",
          wl: "#584a6b",
          wd: "#2b2336",
          ws: "#3c3249",
          wb: "#1a1520",
          m1: "#3d5a3f",
          m2: "#4e7a4c",
        },
        7,
      ),
      top: "#130f19",
      edge: "#2e2539",
    },
    {
      name: "苔の水路",
      short: "水路",
      cave: 1,
      pool: ["pslime", "toad", "shroom", "bat", "pslime", "toad"],
      dark: "rgba(2,8,10,.95)",
      glow: "rgba(80,220,190,.2)",
      lamp: "shroom",
      haz: 2,
      tiles: tileSet(
        {
          f: "#1d2927",
          fl: "#24332f",
          fd: "#16201e",
          gr: "#101816",
          gl: "#2a3a36",
          w: "#2c4541",
          wl: "#3d5c55",
          wd: "#1b2d2a",
          ws: "#34504a",
          wb: "#0e1716",
          m1: "#3f7a3a",
          m2: "#62a84f",
          rock: 1,
        },
        11,
      ),
      top: "#0a1211",
      edge: "#1d3330",
    },
    {
      name: "溶岩の炉",
      short: "炉",
      cave: 1,
      pool: ["wisp", "lizard", "golem", "lizard", "wisp"],
      dark: "rgba(12,4,2,.93)",
      glow: "rgba(255,110,40,.22)",
      lamp: "brazier",
      haz: 3,
      tiles: tileSet(
        {
          f: "#2a1b18",
          fl: "#33211d",
          fd: "#201412",
          gr: "#150c0a",
          gl: "#3b2722",
          w: "#55302a",
          wl: "#6e4034",
          wd: "#32191a",
          ws: "#47261f",
          wb: "#150a08",
          m1: "#ff6a1a",
          m2: "#ffb347",
          rock: 1,
        },
        13,
      ),
      top: "#120807",
      edge: "#3a1d17",
    },
    {
      // 四角い部屋と通路（聖堂）。ところどころが氷の床で、乗ると滑る
      name: "氷の聖堂",
      short: "聖堂",
      cave: 0,
      pool: ["fskel", "wraith", "crystal", "fskel", "wraith"],
      dark: "rgba(3,6,14,.95)",
      glow: "rgba(140,200,255,.2)",
      lamp: "crystal",
      haz: 0,
      ice: 1,
      tiles: tileSet(
        {
          f: "#252b38",
          fl: "#2c3342",
          fd: "#1f2430",
          gr: "#171b25",
          gl: "#343c4e",
          w: "#3f4c66",
          wl: "#5a6c8c",
          wd: "#2a3348",
          ws: "#4d5d7a",
          wb: "#141822",
          m1: "#8fd3ff",
          m2: "#d7f1ff",
        },
        17,
      ),
      top: "#0e121b",
      edge: "#2a3448",
    },
    {
      // 自然の洞窟。底の見えない裂け目（歩いて通れない）があり、自分の明かりがとても狭い
      name: "深淵",
      short: "深淵",
      cave: 1,
      pool: ["shade", "eye", "hand", "shade", "eye", "bat"],
      dark: "rgba(2,1,6,.97)",
      glow: "rgba(180,90,255,.18)",
      lamp: "void",
      haz: 2,
      chasm: 1,
      lightK: 0.8,
      tiles: tileSet(
        {
          f: "#1a1522",
          fl: "#201a2a",
          fd: "#14101b",
          gr: "#0d0a12",
          gl: "#262030",
          w: "#2c2240",
          wl: "#3c2e56",
          wd: "#1c1530",
          ws: "#33284a",
          wb: "#0a0710",
          m1: "#6a3aa8",
          m2: "#b07ae8",
          rock: 1,
        },
        19,
      ),
      top: "#08060c",
      edge: "#1e1630",
    },
  ];
  // 1エリア10階。今は50階（浅い層の5エリア）まで。深い層（51〜100階）を作ったら MAX_FLOOR を上げる
  const MAX_FLOOR = 50;
  const areaOf = (n) => Math.min(AREAS.length - 1, Math.floor((n - 1) / 10));

  /* ---------- weapons ---------- */
  const ATK_UP = 6;
  const RAR = ["ふつう", "良品", "希少", "秘宝", "伝説"],
    RCOL = ["#d9d4c7", "#6fdc6a", "#5aa9ff", "#c77dff", "#ffa62b"];
  const TYPES = {
    sword: { n: "剣", base: 3, cd: 0.3 },
    spear: { n: "槍", base: 3, cd: 0.4 },
    bow: { n: "弓", base: 2.4, cd: 0.5 },
  };
  const AFX = {
    atkP: { t: "攻撃力", r: [6, 16], u: "%" },
    spd: { t: "攻撃の速さ", r: [6, 18], u: "%" },
    crit: { t: "会心率", r: [5, 14], u: "%" },
    hp: { t: "最大体力", r: [1, 2], u: "", int: 1 },
    move: { t: "移動の速さ", r: [5, 12], u: "%" },
    gold: { t: "金の獲得", r: [10, 30], u: "%" },
    leech: { t: "吸収", r: [4, 9], u: "%" },
    light: { t: "明かりの範囲", r: [10, 25], u: "%" },
    knock: { t: "ふっ飛ばし", r: [20, 50], u: "%" },
    slay: { t: "特効", r: [30, 60], u: "%" },
    // 守り: 重い攻撃（ダメージ2以上）を1減らす。いくつ付いても1まで
    guard: { t: "守り", r: [1, 1], u: "", int: 1 },
    ifr: { t: "当たったあとの無敵", r: [20, 40], u: "%" },
  };
  const SKILLS = {
    fire: { t: "残り火", d: "当てた敵を燃やす（2秒間）" },
    chain: { t: "雷鳴", d: "当てると近くの敵2体に雷が走る" },
    double: { t: "双牙", d: "すぐにもう一度攻撃する", not: "bow" },
    pierce: { t: "一筋", d: "矢が敵を貫く", only: "bow" },
    grave: { t: "弔い", d: "墓標の近くで攻撃力 +60%" },
  };
  // 金の量の深さによる伸び。1階で0.6、10階で約1.4、30階で約3.2、50階で約5（2026-12-20 に、入りすぎていたので下げた。
  // 前は「階そのもの」を掛けていて、地下30階では1階で約8000入っていた）
  const gf = (n) => (1 + 0.15 * (n - 1)) * 0.6;
  function rollRar(n, boost = 0) {
    const w = [60, 25 + n * 0.5, 10 + n * 0.6, 3 + n * 0.35, 0.6 + n * 0.2];
    if (boost) {
      w[0] *= 0.25;
      w[1] *= 0.8;
      w[3] *= 1.6;
      w[4] *= 1.8;
    }
    let s = w.reduce((a, b) => a + b),
      r = rnd() * s;
    for (let i = 0; i < 5; i++) {
      r -= w[i];
      if (r < 0) return i;
    }
    return 0;
  }
  // 付加効果を引く。数と強さはレア度で決まる（階には左右されない）。鍛冶屋の引き直しでも使う
  function rollAff(rar) {
    const keys = Object.keys(AFX)
      .sort(() => rnd() - 0.5)
      .slice(0, Math.min(3, rar));
    return keys.map((k) => {
      const a = AFX[k],
        m = 1 + rar * 0.15;
      let v = k === "guard" ? 1 : a.int ? (rar >= 3 ? 2 : 1) : Math.round(rf(a.r[0], a.r[1]) * m);
      const o = { k, v };
      if (k === "slay") o.a = R(AREAS.length);
      return o;
    });
  }
  function makeWeapon(n, rar, ftype, fskill) {
    const type = ftype || pick(Object.keys(TYPES)),
      ty = TYPES[type];
    const atk = Math.max(1, Math.round(ty.base * (1 + n * 0.12) * [1, 1.12, 1.25, 1.42, 1.6][rar] * rf(0.85, 1.15)));
    const aff = rollAff(rar);
    let skill = null,
      name = ["錆びた", "鉄の", "鋼の", "銀の", "黒鉄の"][Math.min(4, Math.floor((n - 1) / 3))] + ty.n;
    if (rar === 4) {
      skill =
        fskill ||
        pick(Object.keys(SKILLS).filter((k) => SKILLS[k].not !== type && (!SKILLS[k].only || SKILLS[k].only === type)));
      name = `${ty.n}「${SKILLS[skill].t}」`;
    }
    return {
      id: Date.now().toString(36) + R(1e6),
      type,
      rar,
      atk,
      aff,
      skill,
      name,
      // 売値（倉庫があふれたとき・拠点で売るとき）。2026-12-20 に半分にした
      value: Math.max(1, Math.round((atk * 4 + aff.length * 10) * (1 + rar * 0.8) * 0.5)),
    };
  }
  const affText = (f) =>
    f.k === "slay"
      ? `${AREAS[f.a].short}の魔物に +${f.v}%`
      : f.k === "guard"
        ? "守り（重い攻撃のダメージ −1）"
        : `${AFX[f.k].t} +${f.v}${AFX[f.k].u}`;
  // 武器の強化。どの武器も +10 まで（階やボスに左右されない）。1回ごとに「攻撃力」「新しい刻印」「刻印の伸び」の
  // どれかがランダムに上がり、ときどき大成功で2回分上がる。+5 と +10 は節目で、必ず刻印が付くか伸びる。
  // 刻印は強化でしか付かない効果で、鍛冶屋の引き直しでは変わらない（引き直すのは付加効果だけ）
  const ENH_MAX = 10,
    ENGR_MAX = 3,
    ENH_BASE = [20, 30, 50, 80, 120];
  const enhCost = (w) => Math.round(ENH_BASE[w.rar] * Math.pow(1.3, w.lv || 0));
  // 刻印。w は付きやすさ（強い効果ほど小さい）、r は付いたときの幅。伸びるときは幅の4割ほど、max まで。
  // 「○%で」の効果は、攻撃が当たったときに引く（追撃・落雷・残り火・雷鳴で当てた分では引かない）
  const ENGR = {
    atkP: { t: "攻撃力", w: 10, r: [5, 10], max: 40, d: (v) => `攻撃力 +${v}%` },
    move: { t: "移動の速さ", w: 9, r: [4, 8], max: 30, d: (v) => `移動の速さ +${v}%` },
    crit: { t: "会心率", w: 9, r: [3, 6], max: 25, d: (v) => `会心率 +${v}%` },
    critD: { t: "会心のダメージ", w: 8, r: [15, 30], max: 120, d: (v) => `会心のダメージ +${v}%` },
    boss: { t: "ボスへのダメージ", w: 7, r: [8, 16], max: 60, d: (v) => `ボスへのダメージ +${v}%（中ボスも）` },
    first: { t: "先制", w: 7, r: [25, 50], max: 150, d: (v) => `体力が満タンの敵へのダメージ +${v}%` },
    finish: { t: "とどめ", w: 7, r: [20, 40], max: 120, d: (v) => `体力が4分の1以下の敵へのダメージ +${v}%` },
    fury: { t: "背水", w: 6, r: [4, 7], max: 20, d: (v) => `背水（減ったハート1つごとに攻撃力 +${v}%）` },
    dash: { t: "身軽", w: 7, r: [10, 20], max: 45, d: (v) => `回避の間隔 −${v}%` },
    kheal: { t: "倒すと回復", w: 5, r: [4, 8], max: 20, d: (v) => `倒すと ${v}% で体力 +1` },
    follow: { t: "追撃", w: 5, r: [8, 15], max: 40, d: (v) => `${v}% で追撃（攻撃力の60%）` },
    thunder: { t: "落雷", w: 4, r: [6, 12], max: 30, d: (v) => `${v}% で近くの敵に雷（攻撃力の120%）` },
    poison: { t: "毒", w: 6, r: [15, 30], max: 70, d: (v) => `${v}% で毒（3秒・攻撃力の20%ずつ）` },
    slow: { t: "鈍足", w: 6, r: [15, 30], max: 70, d: (v) => `${v}% で敵を遅くする（2秒）` },
    weak: { t: "弱体", w: 4, r: [10, 20], max: 50, d: (v) => `${v}% で敵の攻撃 −1（3秒・最低1）` },
    stun: { t: "気絶", w: 2, r: [4, 8], max: 20, d: (v) => `${v}% で敵を気絶（1秒・ボスには効かない）` },
    burst: { t: "爆ぜる", w: 3, r: [20, 40], max: 80, d: (v) => `倒した敵が ${v}% で爆ぜる（まわりに攻撃力の80%）` },
    ward: { t: "守護", w: 2, r: [4, 8], max: 20, d: (v) => `${v}% で受けるダメージを防ぐ` },
  };
  const engrText = (f) => ENGR[f.k].d(f.v);
  // 祝福: 潜っている間だけ効く強化。祭壇で3つから1つ選ぶ。拠点に戻る・倒れると消える。
  // 系統（sys）が同じ祝福を2つ持つと「共鳴」が起き、系統ごとのボーナスが付く。tier は 0 小・1 中・2 大
  const SYS = {
    fire: { n: "炎", c: "#ff8a3a", r: "燃えている敵へのダメージ +30%" },
    thunder: { n: "雷", c: "#fff16a", r: "雷に当たった敵が 0.3秒 気絶（ボスには効かない）" },
    ice: { n: "氷", c: "#9fd8ff", r: "遅い・凍った敵への会心率 +25%" },
    blood: { n: "血", c: "#ff5f6f", r: "倒すと体力 +1 の確率 +10%" },
    wind: { n: "風", c: "#8fe0a0", r: "回避のあと 0.5秒、攻撃の速さ +50%" },
    greed: { n: "欲", c: "#ffd36b", r: "拾う金 +30%" },
    weapon: { n: "武器", c: "#d9d4c7" },
    any: { n: "共通", c: "#d9d4c7" },
  };
  const BLESS = [
    { k: "hidane", sys: "fire", tier: 0, t: "火種", d: "当てると15%で燃やす（2秒）" },
    { k: "enshou", sys: "fire", tier: 1, t: "延焼", d: "燃えている敵が倒れると、まわりの敵に燃え移る" },
    { k: "ashiato", sys: "fire", tier: 1, t: "炎の足跡", d: "回避した跡に、1秒間炎が残る" },
    { k: "gouka", sys: "fire", tier: 2, t: "業火", d: "燃えるダメージが2倍、燃える時間 +2秒" },
    { k: "taiden", sys: "thunder", tier: 0, t: "帯電", d: "5回当てるごとに、近くの敵に雷（攻撃力の100%）" },
    { k: "edawakare", sys: "thunder", tier: 1, t: "枝分かれ", d: "雷がもう1体に飛ぶ（攻撃力の60%）" },
    { k: "seidenki", sys: "thunder", tier: 1, t: "静電気", d: "回避中にすり抜けた敵に雷（攻撃力の80%）" },
    {
      k: "shimo",
      sys: "ice",
      tier: 0,
      t: "霜の刃",
      d: "当てると20%で遅くする（2秒）。遅い敵にもう一度かかると1秒凍る",
    },
    { k: "yoroi", sys: "ice", tier: 1, t: "氷の鎧", d: "ダメージを受けると、まわりの敵が1秒凍る" },
    { k: "saihyou", sys: "ice", tier: 2, t: "砕氷", d: "凍った敵に当てると砕けて大ダメージ（攻撃力の300%）" },
    { k: "keiyaku", sys: "blood", tier: 1, t: "血の契約", d: "最大ハート −2、攻撃力 +35%" },
    { k: "kyousen", sys: "blood", tier: 1, t: "狂戦士", d: "ハートが2以下のとき、攻撃の速さ +40%" },
    { k: "fukutsu", sys: "blood", tier: 2, t: "不屈", d: "1回だけ、倒れずにハート1で耐える" },
    { k: "shippuu", sys: "wind", tier: 0, t: "疾風", d: "移動の速さ +15%" },
    { k: "nidan", sys: "wind", tier: 1, t: "二段回避", d: "回避を2回続けて出せる" },
    { k: "zanzou", sys: "wind", tier: 2, t: "残像", d: "回避した場所に分身が残り、1.5秒まわりの敵を引きつける" },
    { k: "kane", sys: "greed", tier: 0, t: "金の匂い", d: "拾う金 +25%" },
    { k: "takara", sys: "greed", tier: 1, t: "宝の地図", d: "次の階から、宝箱 +1" },
    { k: "hakaasari", sys: "greed", tier: 1, t: "墓あさり", d: "墓標の遺品の金が2倍" },
    {
      k: "zangeki",
      sys: "weapon",
      tier: 1,
      t: "飛ぶ斬撃",
      d: "剣を振ると、短い斬撃が前に飛ぶ（攻撃力の45%・貫く）",
      only: "sword",
    },
    { k: "nagayari", sys: "weapon", tier: 1, t: "長槍", d: "槍の届く距離 +40%、ダメージ +15%", only: "spear" },
    { k: "sanbon", sys: "weapon", tier: 1, t: "三本の矢", d: "矢が3本に広がる（左右の矢は攻撃力の60%）", only: "bow" },
    { k: "megumi", sys: "any", tier: 0, t: "階の恵み", d: "次の階へ降りるたびに体力 +1" },
    { k: "kusushi", sys: "any", tier: 0, t: "薬師", d: "回復薬の回復 +1、回復薬 +1" },
  ];
  const BL = Object.fromEntries(BLESS.map((b) => [b.k, b]));
  const TIER = ["小", "中", "大"],
    TCOL = ["#d9d4c7", "#5aa9ff", "#ffa62b"];
  // 持っていて、今の武器で効く祝福か（武器だけの祝福は、その武器を持っているときだけ効く）
  // 回復薬を持てる数（潜っている間）。拠点から持っていけるのは3つまで
  const POT_MAX = 10;
  const has = (k) => P.bl.includes(k) && (!BL[k].only || BL[k].only === P.w.type);
  // 今の武器で、まだ授かれる祝福が残っているか
  const blessLeft = () => BLESS.some((b) => !P.bl.includes(b.k) && (!b.only || b.only === P.w.type));
  const sysN = (sy) => P.bl.filter((k) => BL[k].sys === sy && has(k)).length;
  const res = (sy) => sy !== "weapon" && sy !== "any" && sysN(sy) >= 2;
  const wname = (w) => w.name + (w.lv ? ` +${w.lv}` : "");
  const mrf = (a, b) => a + Math.random() * (b - a);
  function enhance(w) {
    const lv = (w.lv || 0) + 1,
      en = (w.en ||= []),
      mile = lv === 5 || lv === 10,
      great = !mile && Math.random() < 0.12,
      out = [];
    for (let n = 0; n < (great ? 2 : 1); n++) {
      const opts = [];
      if (!mile) opts.push(["atk", 50]);
      // 節目でも、刻印が3つとも上限なら攻撃力を上げる
      if (mile && en.length >= ENGR_MAX && en.every((f) => f.v >= ENGR[f.k].max)) opts.push(["atk", 1]);
      if (en.length < ENGR_MAX) opts.push(["new", mile ? 60 : 22]);
      if (en.some((f) => f.v < ENGR[f.k].max)) opts.push(["grow", mile ? 40 : 28]);
      let r = Math.random() * opts.reduce((a, o) => a + o[1], 0),
        k = opts[0][0];
      for (const o of opts)
        if ((r -= o[1]) < 0) {
          k = o[0];
          break;
        }
      if (k === "atk") {
        const g = Math.max(1, Math.round(w.atk * mrf(0.07, 0.12)));
        w.atk += g;
        w.ea = (w.ea || 0) + g;
        out.push(`攻撃力 +${g}`);
      } else if (k === "new") {
        const free = Object.keys(ENGR).filter((q) => !en.some((f) => f.k === q));
        let r2 = Math.random() * free.reduce((a, q) => a + ENGR[q].w, 0),
          q = free[0];
        for (const x of free)
          if ((r2 -= ENGR[x].w) < 0) {
            q = x;
            break;
          }
        const d = ENGR[q];
        en.push({ k: q, v: Math.round(mrf(d.r[0], d.r[1])) });
        out.push(`刻印「${d.t}」が付いた`);
      } else {
        const can = en.filter((f) => f.v < ENGR[f.k].max),
          f = can[(Math.random() * can.length) | 0],
          d = ENGR[f.k],
          g = Math.max(1, Math.min(d.max - f.v, Math.round(mrf(d.r[0], d.r[1]) * 0.4)));
        f.v += g;
        out.push(`刻印「${d.t}」が伸びた（+${g}）`);
      }
    }
    w.lv = lv;
    w.value += Math.round(enhCost({ rar: w.rar, lv: lv - 1 }) * 0.3);
    return { id: w.id, lv, out, great, mile };
  }
  function wcard(w, cmp) {
    const d = cmp && cmp !== w ? w.atk - cmp.atk : 0;
    return `<div class="wcard"><div class="whead"><span class="wic" style="border-color:${RCOL[w.rar]}"><img src="${wicon(w)}" alt="" width="48" height="48"></span><div><div class="nm" style="color:${RCOL[w.rar]}">${wname(w)}</div><div class="meta">${RAR[w.rar]}・${TYPES[w.type].n}・強化 ${w.lv || 0}／${ENH_MAX}・売値 金${w.value}</div></div></div><ul><li>攻撃力 ${w.atk}${w.ea ? `<small class="ea">（強化 +${w.ea}）</small>` : ""}${d ? ` <span class="${d > 0 ? "up" : "dn"}">${d > 0 ? "▲" : "▼"}${Math.abs(d)}</span>` : ""}</li>${w.aff.map((f) => `<li>${affText(f)}</li>`).join("")}${(w.en || []).map((f) => `<li class="en">刻印 ${engrText(f)}</li>`).join("")}${w.skill ? `<li class="sk">スキル「${SKILLS[w.skill].t}」 ${SKILLS[w.skill].d}</li>` : ""}${!w.aff.length && !w.skill && !(w.en || []).length ? '<li style="color:var(--dim)">付加効果なし</li>' : ""}</ul></div>`;
  }
  let ST = {};
  function calcStats(w) {
    const a = { atkP: 0, spd: 0, crit: 0, hp: 0, move: 0, gold: 0, leech: 0, light: 0, knock: 0, guard: 0, ifr: 0 },
      slay = AREAS.map(() => 0);
    for (const f of w.aff) {
      if (f.k === "slay") slay[f.a] += f.v;
      else a[f.k] += f.v;
    }
    const e = Object.fromEntries(Object.keys(ENGR).map((k) => [k, 0]));
    for (const f of w.en || []) e[f.k] += f.v;
    const up = (k) => (save[k] || 0) * UPS.find((u) => u.k === k).step;
    // 祝福は潜っている間だけ（拠点では P.bl は空）
    const bAtk = has("keiyaku") ? 1.35 : 1,
      bMax = (has("keiyaku") ? 2 : 0) + (P.mpen || 0);
    a.gold += (has("kane") ? 25 : 0) + (res("greed") ? 30 : 0);
    e.kheal += res("blood") ? 10 : 0;
    return {
      ...a,
      ...e,
      slay,
      crit: a.crit + e.crit + up("critLv"),
      // 会心は初め2倍。刻印と拠点の強化で伸びる
      critM: 2 + (e.critD + up("critDLv")) / 100,
      // 攻撃の強化は1段で +6%（武器の攻撃力にかける。深い階でも効き目が変わらないように）
      atk: w.atk * (1 + (a.atkP + e.atkP + save.atkLv * ATK_UP) / 100) * bAtk,
      cd: TYPES[w.type].cd / (1 + (a.spd + up("spdLv")) / 100),
      max: Math.max(1, 6 + save.hpLv + a.hp - bMax),
      mv: 74 * (1 + (a.move + e.move + up("moveLv")) / 100) * (has("shippuu") ? 1.15 : 1),
      type: w.type,
      skill: w.skill,
    };
  }

  /* ---------- sound ---------- */
  let ac = null;
  function sfx(f, d = 0.08, type = "square", v = 0.04, slide = 0) {
    if (!vol) return;
    v *= vol;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const t = ac.currentTime,
        o = ac.createOscillator(),
        g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
      g.gain.setValueAtTime(v, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + d + 0.02);
    } catch (e) {}
  }

  /* ---------- BGM ---------- */
  // WebAudio でその場で鳴らす。曲は拠点・エリア5つ（10階ごと）・ボス戦（中ボスも）の7つ。
  // 和音の進行・伴奏・太鼓の形は曲ごとに手で決め、旋律は曲ごとの種から決まった形で作る（いつ聞いても同じ曲）。
  // 旋律は後半で前半をくり返し、3周に1周は旋律を休んで伴奏だけにする
  const SCALES = {
    major: [0, 2, 4, 5, 7, 9, 11],
    minor: [0, 2, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    phryg: [0, 1, 3, 5, 7, 8, 10],
    lydian: [0, 2, 4, 6, 7, 9, 11],
    locr: [0, 1, 3, 5, 6, 8, 10],
    hminor: [0, 2, 3, 5, 7, 8, 11],
  };
  // bass/arp/drum の形は16分音符16個ぶん。bass: R 根音・5 五度・O 1オクターブ上・- 伸ばす。arp: 数字は和音の何番目の音か
  const SONGS = {
    // 拠点: 焚き火のそばのような、ゆったりした長調
    base: {
      bpm: 76,
      root: 55,
      sc: "major",
      prog: [0, 4, 5, 3, 0, 4, 3, 4],
      lead: {
        w: "triangle",
        o: 12,
        g: 0.05,
        rhy: ["x...x...x.x.....", "x.....x.x...x...", "x...x.x.x.......", "x.x.x...x...x..."],
      },
      arp: { w: "triangle", g: 0.03, o: 12, pat: "0.1.2.1.0.1.2.1." },
      bass: { w: "triangle", g: 0.09, pat: "R-------5-------" },
      echo: 0.25,
      seed: 3,
    },
    // 1〜10階 石の地下墓地: 静かで少し不気味な短調。遠くで鳴る足音のような太鼓
    a0: {
      bpm: 88,
      root: 50,
      sc: "minor",
      prog: [0, 5, 6, 0, 3, 5, 4, 4],
      lead: {
        w: "square",
        o: 12,
        g: 0.022,
        cut: 1800,
        rhy: ["x.....x.x.......", "x...x...x...x...", "x.x...x.....x...", "x.......x.x.x..."],
      },
      arp: { w: "square", g: 0.012, o: 0, cut: 1200, pat: "0..2..1.0..2..3." },
      bass: { w: "triangle", g: 0.1, pat: "R-------R---5---" },
      drum: { g: 0.6, k: "x.......x.......", h: "....x.......x..." },
      echo: 0.25,
      seed: 7,
    },
    // 11〜20階 苔の水路: やわらかい音と、ときどき落ちる水滴
    a1: {
      bpm: 80,
      root: 52,
      sc: "dorian",
      prog: [0, 3, 0, 6, 0, 3, 5, 4],
      lead: {
        w: "sine",
        o: 12,
        g: 0.05,
        rhy: ["x.....x.....x...", "x...x.......x...", "x.x.....x.......", "x.....x.x.x....."],
      },
      arp: { w: "triangle", g: 0.02, o: 12, pat: "0...2...3...2..." },
      pad: { w: "sine", g: 0.02 },
      bass: { w: "sine", g: 0.11, pat: "R-----R---5-----" },
      drum: { g: 0.4, h: "..x...x...x...x." },
      drip: 0.05,
      echo: 0.35,
      seed: 13,
    },
    // 21〜30階 溶岩の炉: 速く重い。刻む低音と太鼓
    a2: {
      bpm: 116,
      root: 45,
      sc: "phryg",
      prog: [0, 0, 1, 0, 0, 0, 6, 1],
      lead: {
        w: "square",
        o: 24,
        g: 0.022,
        cut: 2500,
        rhy: ["x.x.x...x.x.x...", "x...x...x.x.x.x.", "x.x...x.x...x...", "xx..x...x...x..."],
      },
      bass: { w: "sawtooth", g: 0.06, cut: 700, pat: "R.RR.R.RR.R.5.R." },
      drum: { g: 1, k: "x...x...x...x...", s: "....x.......x.x.", h: "..x...x...x...x." },
      echo: 0.1,
      seed: 21,
    },
    // 31〜40階 氷の聖堂: ゆっくり、鐘のような高い音と長い響き
    a3: {
      bpm: 68,
      root: 52,
      sc: "lydian",
      prog: [0, 1, 0, 1, 5, 4, 3, 4],
      lead: {
        w: "triangle",
        o: 12,
        g: 0.04,
        max: 6,
        rhy: ["x.......x.......", "x.....x.x.......", "x...........x...", "x.......x...x..."],
      },
      arp: { w: "sine", g: 0.035, o: 24, len: 4, pat: "0.2.3.2.1.2.3.2." },
      pad: { w: "triangle", g: 0.018, cut: 1500 },
      bass: { w: "sine", g: 0.09, pat: "R---------------" },
      echo: 0.42,
      seed: 31,
    },
    // 41〜50階 深淵: 低いうなりと心臓の音。旋律はまばら
    a4: {
      bpm: 58,
      root: 47,
      sc: "locr",
      prog: [0, 1, 0, 1, 0, 4, 3, 1],
      lead: {
        w: "sine",
        o: 12,
        g: 0.035,
        max: 8,
        rhy: ["x...............", "x.......x.......", "........x.......", "x.....x........."],
      },
      pad: { w: "sawtooth", g: 0.022, cut: 450 },
      bass: { w: "sine", g: 0.11, pat: "R---------------" },
      drum: { g: 0.7, k: "x..x............" },
      echo: 0.45,
      seed: 41,
    },
    // ボス戦: 速い和声的短音階。休みなく刻む
    boss: {
      bpm: 148,
      root: 52,
      sc: "hminor",
      prog: [0, 5, 3, 4, 0, 5, 1, 4],
      lead: {
        w: "square",
        o: 12,
        g: 0.03,
        cut: 3000,
        rhy: ["x.x.x.x.x...x...", "x...x.x.x.x.x.x.", "x.xxx...x.x.x...", "x.x.x...xxx.x..."],
      },
      arp: { w: "square", g: 0.014, o: 12, cut: 2000, len: 1, pat: "0123012301230123" },
      bass: { w: "sawtooth", g: 0.06, cut: 900, pat: "RORORORORORORORO" },
      drum: { g: 1, k: "x...x...x...x...", s: "....x.......x...", h: "x.x.x.x.x.x.x.x." },
      echo: 0.08,
      seed: 51,
    },
  };
  // 旋律を作る。強拍（1拍目・3拍目）は和音の音、ほかは前の音から少し動く。前半の終わりと最後の小節は1音を伸ばす
  function melody(S) {
    const r = mulberry(S.seed),
      L = S.prog.length,
      bars = [];
    let p = 7;
    for (let b = 0; b < L * 2; b++) {
      if (b >= L && b < L * 2 - 1) {
        bars.push(bars[b - L]);
        continue;
      }
      const deg = S.prog[b % L],
        rh = S.lead.rhy[Math.floor(r() * S.lead.rhy.length)],
        end = b === L - 1 || b === L * 2 - 1,
        on = [],
        notes = [];
      for (let i = 0; i < 16; i++) if (rh[i] === "x") on.push(i);
      on.forEach((st, k) => {
        if (end && k > 0) return;
        if (st % 8 === 0 || end) {
          const ct = [deg, deg + 2, deg + 4, deg + 7, deg - 3].filter((i) => i >= 2 && i <= 12);
          ct.sort((a, c) => Math.abs(a - p) - Math.abs(c - p));
          p = end ? ct[0] : ct[Math.floor(r() * Math.min(2, ct.length))];
        } else p = Math.max(2, Math.min(12, p + [-1, 1, -1, 1, -2, 2, 0][Math.floor(r() * 7)]));
        const nx = end ? 16 : (on[k + 1] ?? 16);
        notes.push({ s: st, p, d: Math.min(S.lead.max || 4, nx - st) });
      });
      bars.push(notes);
    }
    return bars;
  }
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function tone(dst, f, t, d, w, g, a = 0.01, cut = 0) {
    const o = ac.createOscillator(),
      v = ac.createGain();
    o.type = w;
    o.frequency.setValueAtTime(f, t);
    v.gain.setValueAtTime(0.0001, t);
    v.gain.exponentialRampToValueAtTime(g, t + a);
    v.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(d, a + 0.02));
    let n = o;
    if (cut) {
      const fl = ac.createBiquadFilter();
      fl.type = "lowpass";
      fl.frequency.value = cut;
      o.connect(fl);
      n = fl;
    }
    n.connect(v).connect(dst);
    o.start(t);
    o.stop(t + d + 0.05);
  }
  let noiseBuf = null;
  function noise(dst, t, d, g, type, f) {
    if (!noiseBuf) {
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const c = noiseBuf.getChannelData(0);
      for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1;
    }
    const src = ac.createBufferSource(),
      fl = ac.createBiquadFilter(),
      v = ac.createGain();
    src.buffer = noiseBuf;
    fl.type = type;
    fl.frequency.value = f;
    v.gain.setValueAtTime(g, t);
    v.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(fl).connect(v).connect(dst);
    src.start(t);
    src.stop(t + d + 0.02);
  }
  function kick(dst, t, g) {
    const o = ac.createOscillator(),
      v = ac.createGain();
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    v.gain.setValueAtTime(0.14 * g, t);
    v.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(v).connect(dst);
    o.start(t);
    o.stop(t + 0.2);
  }
  // 16分音符1つぶんを鳴らす
  function playStep(m, n, t) {
    const S = m.s,
      st = n % 16,
      bar = Math.floor(n / 16),
      L = S.prog.length,
      deg = S.prog[bar % L],
      sd = 60 / S.bpm / 4,
      sc = SCALES[S.sc],
      semi = (i) => sc[((i % 7) + 7) % 7] + 12 * Math.floor(i / 7),
      chord = [deg, deg + 2, deg + 4, deg + 7].map((i) => S.root + semi(i)),
      dry = m.g,
      wet = m.e || m.g;
    if (S.bass) {
      const c = S.bass.pat[st];
      if (c !== "." && c !== "-") {
        let len = 1;
        while (st + len < 16 && S.bass.pat[st + len] === "-") len++;
        const mm = (c === "5" ? chord[2] : chord[0]) - 12 + (c === "O" ? 12 : 0);
        tone(dry, hz(mm), t, sd * len * 0.95, S.bass.w, S.bass.g, 0.01, S.bass.cut || 0);
      }
    }
    if (S.pad && st === 0)
      for (const mm of chord.slice(0, 3)) tone(wet, hz(mm), t, sd * 16, S.pad.w, S.pad.g, 0.4, S.pad.cut || 0);
    if (S.arp) {
      const c = S.arp.pat[st];
      if (c >= "0" && c <= "3")
        tone(wet, hz(chord[+c] + S.arp.o), t, sd * (S.arp.len || 2), S.arp.w, S.arp.g, 0.005, S.arp.cut || 0);
    }
    if (Math.floor(bar / (L * 2)) % 3 !== 2)
      for (const no of m.mel[bar % m.mel.length])
        if (no.s === st)
          tone(wet, hz(S.root + S.lead.o + semi(no.p)), t, sd * no.d * 0.9, S.lead.w, S.lead.g, 0.01, S.lead.cut || 0);
    if (S.drum) {
      const D = S.drum;
      if (D.k && D.k[st] === "x") kick(dry, t, D.g);
      if (D.s && D.s[st] === "x") noise(dry, t, 0.12, 0.05 * D.g, "bandpass", 1800);
      if (D.h && D.h[st] === "x") noise(dry, t, 0.035, 0.02 * D.g, "highpass", 7000);
    }
    if (S.drip && Math.random() < S.drip) tone(wet, hz(S.root + 36 + sc[R(7)]), t, 0.15, "sine", 0.025);
  }
  let musBus = null,
    mus = null;
  function startSong(key) {
    const S = SONGS[key],
      g = ac.createGain();
    g.gain.setValueAtTime(0.0001, ac.currentTime);
    g.gain.setTargetAtTime(1, ac.currentTime, 0.5);
    g.connect(musBus);
    let e = null;
    if (S.echo) {
      // 響き: 付点8分の遅れで、少しずつ小さくなってくり返す
      e = ac.createGain();
      const dl = ac.createDelay(2),
        fb = ac.createGain();
      dl.delayTime.value = (60 / S.bpm) * 0.75;
      fb.gain.value = S.echo;
      e.connect(g);
      e.connect(dl);
      dl.connect(fb);
      fb.connect(dl);
      dl.connect(g);
    }
    return { key, s: S, g, e, n: 0, t: ac.currentTime + 0.1, mel: S.mel || (S.mel = melody(S)) };
  }
  // 今流す曲。拠点では拠点の曲、倒れたら止める、ボスと戦っている間はボス戦の曲、ほかはエリアの曲
  function bgmWant() {
    if (!musVol || mode === "dead") return null;
    if (mode === "base" || mode === "home") return "base";
    return bossOn && boss && !boss.dead ? "boss" : "a" + area;
  }
  // 毎フレーム呼ぶ。曲が変わったら1秒ほどで入れ替え、0.2秒先までの音を予約する。一時停止の間は小さくする
  function bgmTick() {
    if (!ac || ac.state !== "running") return;
    if (!musBus) {
      musBus = ac.createGain();
      musBus.connect(ac.destination);
    }
    musBus.gain.setTargetAtTime(musVol * 0.6 * (mode === "pause" ? 0.35 : 1), ac.currentTime, 0.1);
    const want = bgmWant();
    if ((mus ? mus.key : null) !== want) {
      if (mus) {
        const old = mus.g;
        old.gain.setTargetAtTime(0.0001, ac.currentTime, 0.4);
        setTimeout(() => old.disconnect(), 3000);
      }
      mus = want ? startSong(want) : null;
    }
    if (!mus) return;
    // タブを離れていた間に遅れた分は、飛ばして今から鳴らす
    if (mus.t < ac.currentTime - 0.1) mus.t = ac.currentTime + 0.05;
    const sd = 60 / mus.s.bpm / 4;
    while (mus.t < ac.currentTime + 0.2) {
      playStep(mus, mus.n, mus.t);
      mus.n++;
      mus.t += sd;
    }
  }
  // ブラウザは、クリックかキーを押すまで音を出させない。最初に押したときに音の準備をする
  const wakeAudio = () => {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch (e) {}
  };
  on(window, "pointerdown", wakeAudio);
  on(window, "keydown", wakeAudio);

  /* ---------- 昔の冒険者の墓標に刻む言葉 ---------- */
  const MA = ["この先", "右の部屋", "階段の前", "この部屋", "ここ", "奥の通路"],
    MB = [
      "強い敵",
      "骸骨",
      "コウモリの群れ",
      "スライム",
      "行き止まり",
      "お宝",
      "回復薬",
      "罠",
      "溶岩",
      "宝箱",
      "氷の床",
      "影",
      "裂け目",
    ],
    MC = ["注意", "あり", "逃げろ", "がんばれ", "戻れ", "最高", "無理"];
  const fakeMsg = () => `${pick(MA)}　${pick(MB)}　${pick(MC)}`;
  const esc = (v) =>
    String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  /* ---------- みんなの墓標（サーバー） ---------- */
  // opts.net は AbyssGame.tsx が渡す API（src/services/abyss.ts）。通信できないときは、昔の冒険者の墓標だけで遊べる
  // （doc-repo/06-games/abyss/README.md 9節・11節）
  const net = opts.net || null;
  // 週と階ごとの、受け取った墓標。失敗したら30秒たってから取り直す
  const graveCache = new Map();
  // 階を作るたびに増やす。届くのが遅れた墓標を、もう離れた階に置かないため
  let floorToken = 0;
  function fetchGraves(week, n) {
    if (!net || n > 100) return null;
    const key = `${week}:${n}`;
    let c = graveCache.get(key);
    if (!c || (c.failed && Date.now() - c.at > 30000)) {
      c = { list: null, failed: false, at: Date.now() };
      const cc = c;
      cc.p = net.graves(week, n, save.pid).then(
        (r) => (cc.list = r.graves),
        () => (cc.failed = true),
      );
      graveCache.set(key, c);
    }
    return c;
  }
  // ほかの冒険者の本物の墓標を置く。昔の冒険者の墓標（調べていないもの）と入れ替えるので、階の墓標の数は変わらない。
  // まだ届いていなければ、届いたときに入れ替える。次の階の分も先に受け取っておく
  function placeOthers(n) {
    const token = ++floorToken;
    const c = fetchGraves(runWeek, n);
    fetchGraves(runWeek, n + 1);
    if (!c) return;
    const put = () => {
      const mine = new Set(save.graves.map((g) => g.sid).filter(Boolean));
      for (const g of c.list) {
        if (g.own || mine.has(g.id) || tombs.some((t) => t.sid === g.id)) continue;
        const i = tombs.findIndex((t) => t.old && !t.read && !t.keep);
        if (i < 0) break;
        tombs.splice(i, 1, {
          kind: "tomb",
          x: g.x,
          y: g.y,
          real: true,
          sid: g.id,
          name: g.name,
          msg: g.message,
          style: g.style,
          taken: !g.hasLoot,
          takenBy: g.takenBy,
        });
      }
    };
    if (c.list) put();
    else
      c.p.then(() => {
        if (token === floorToken && c.list) put();
      });
  }
  // 墓標に刻む名前をサーバーに送る（決めていなければ送らない。墓標は「名もなき冒険者」になる）
  let namePromise = null;
  function ensureName() {
    if (!net || !save.name || save.nameSent) return Promise.resolve();
    return (namePromise ||= net
      .setName(save.pid, save.name)
      .then(
        () => {
          save.nameSent = true;
          persist();
        },
        () => {},
      )
      .finally(() => (namePromise = null)));
  }
  // まだサーバーに送れていない自分の墓標を送る（倒れたとき・拠点に戻ったとき・開いたとき）。
  // サーバーは今週と先週の墓標しか受け取らないので、それより古いものはブラウザの中だけに残す
  const sending = new Set();
  function uploadGraves() {
    if (!net) return;
    for (const g of save.graves) {
      if (g.sid || sending.has(g) || (g.week ?? -1) < weekNow() - 1) continue;
      sending.add(g);
      ensureName()
        .then(() =>
          net.create({
            playerId: save.pid,
            week: g.week,
            floor: g.floor,
            x: Math.max(0, Math.min(MW * T - 1, Math.round(g.x || 0))),
            y: Math.max(0, Math.min(MH * T - 1, Math.round(g.y || 0))),
            message: g.msg,
            style: g.style || "stone",
            loot: { gold: g.gold || 0, weapons: g.weps || [] },
          }),
        )
        .then(
          (r) => {
            // 送っている間に取り戻した墓標は、サーバーでも自分で拾っておく
            if (!save.graves.includes(g)) net.take(r.id, save.pid).catch(() => {});
            else {
              g.sid = r.id;
              persist();
            }
          },
          () => {},
        )
        .finally(() => sending.delete(g));
    }
  }
  // 拠点の知らせ（週が変わって戻ってきた物・ほかの人に拾われた遺品）。潜り始めると消す
  const addNote = (t) => {
    homeNote = homeNote ? `${homeNote}<br>${t}` : t;
    if (mode === "base") showBase();
  };
  // 自分の墓標の様子を受け取り、ほかの人に拾われた墓標を知らせて消す（拠点に戻るたびに。20秒に1回まで）
  let myGravesAt = 0;
  function checkMyGraves() {
    if (!net || !save.graves.some((g) => g.sid) || Date.now() - myGravesAt < 20000) return;
    myGravesAt = Date.now();
    net.myGraves(save.pid).then(
      (r) => {
        for (const s of r.graves) {
          const g = save.graves.find((x) => x.sid === s.id);
          if (!g || s.hasLoot || s.takenByOwner || !s.takenBy) continue;
          save.graves = save.graves.filter((x) => x !== g);
          persist();
          addNote(`あなたの遺品（地下${g.floor}階）を <em>${esc(s.takenBy)}</em> さんが拾っていった。`);
        }
      },
      () => {},
    );
  }
  // 墓に刻む言葉を増やす（拠点で金で買う）。買った組の言葉が、それぞれの列の後ろに足される
  const WORDS = [
    {
      k: "guide",
      name: "道案内の言葉",
      cost: 80,
      w: [
        ["左の部屋", "宝箱の横", "水辺", "溶岩の先"],
        ["近道", "ボス", "中ボス", "隠し部屋"],
        ["急げ", "おすすめ", "ひとりで行くな"],
      ],
    },
    {
      k: "heart",
      name: "気持ちの言葉",
      cost: 80,
      w: [
        ["今日も", "あの日", "最後に"],
        ["油断", "欲張り", "いい武器", "仲間"],
        ["ありがとう", "悔しい", "また来る", "笑ってくれ"],
      ],
    },
    {
      k: "abyss",
      name: "深淵の言葉",
      cost: 150,
      w: [
        ["闇の底", "氷の聖堂", "深淵"],
        ["深淵の眼", "影の騎士", "光"],
        ["見るな", "信じろ", "眠れ"],
      ],
    },
  ];
  const words = (i) => [
    ...[MA, MB, MC][i],
    ...WORDS.filter((p) => (save.words || []).includes(p.k)).flatMap((p) => p.w[i]),
  ];

  /* ---------- enemies ---------- */
  const FOE = {
    slime: { hp: 3, spd: 30, dmg: 1, r: 5, g: 3, ai: "hop", s: SL, c: "#6fd16a", a: 0 },
    bat: { hp: 2, spd: 60, dmg: 1, r: 4, g: 4, ai: "fly", s: BT, c: "#a37ad1", a: 0, fly: 1 },
    skel: { hp: 6, spd: 34, dmg: 2, r: 5, g: 7, ai: "lunge", s: SK, c: "#e8e2cf", a: 0, lv: 155, wind: 0.45, lt: 0.28 },
    pslime: { hp: 5, spd: 32, dmg: 1, r: 5, g: 5, ai: "hop", s: PSL, c: "#b06ad6", a: 1, split: 1 },
    mini: { hp: 2, spd: 42, dmg: 1, r: 4, g: 1, ai: "hop", s: PSL, c: "#b06ad6", a: 1, small: 1 },
    toad: { hp: 6, spd: 26, dmg: 2, r: 5, g: 7, ai: "lunge", s: TD, c: "#7cbf5a", a: 1, lv: 200, wind: 0.5, lt: 0.32 },
    shroom: { hp: 7, spd: 0, dmg: 1, r: 6, g: 8, ai: "shoot", s: SH, c: "#e8736a", a: 1, shot: "spore" },
    wisp: {
      hp: 5,
      spd: 42,
      dmg: 1,
      r: 5,
      g: 8,
      ai: "shoot",
      s: WS,
      c: "#ffb347",
      a: 2,
      fly: 1,
      float: 1,
      shot: "fire",
    },
    lizard: {
      hp: 6,
      spd: 50,
      dmg: 2,
      r: 5,
      g: 8,
      ai: "lunge",
      s: LZ,
      c: "#f08a3a",
      a: 2,
      lv: 235,
      wind: 0.3,
      lt: 0.24,
    },
    golem: { hp: 16, spd: 18, dmg: 2, r: 7, g: 16, ai: "slam", s: GM, c: "#8a6a5c", a: 2, big: 1 },
    // 氷の亡霊: 漂いながら、当たると体が冷える（しばらく遅くなる）氷の弾を撃つ
    wraith: {
      hp: 6,
      spd: 40,
      dmg: 1,
      r: 5,
      g: 9,
      ai: "shoot",
      s: WR,
      c: "#bfe8ff",
      a: 3,
      fly: 1,
      float: 1,
      shot: "ice",
    },
    // 雪の骸骨: 骸骨より硬く、遠くから速く突進する
    fskel: {
      hp: 8,
      spd: 36,
      dmg: 2,
      r: 5,
      g: 9,
      ai: "lunge",
      s: SKI,
      c: "#e6f4ff",
      a: 3,
      lv: 215,
      wind: 0.4,
      lt: 0.32,
    },
    // 氷の結晶: 動かず、ときどき8方向に氷のかけらを飛ばす
    crystal: { hp: 9, spd: 0, dmg: 1, r: 6, g: 10, ai: "shoot", s: CR, c: "#7fc8f0", a: 3, shot: "shard" },
    // 影: 近づかないと見えない。素早く突進する
    shade: {
      hp: 8,
      spd: 46,
      dmg: 2,
      r: 5,
      g: 11,
      ai: "lunge",
      s: SHADE,
      c: "#6a3aa8",
      a: 4,
      lv: 240,
      wind: 0.35,
      lt: 0.28,
      shade: 1,
    },
    // 目玉: 漂いながら、弾を3つ続けて撃つ
    eye: {
      hp: 7,
      spd: 34,
      dmg: 1,
      r: 5,
      g: 11,
      ai: "shoot",
      s: EYE,
      c: "#d070ff",
      a: 4,
      fly: 1,
      float: 1,
      shot: "gaze",
    },
    // 深淵の手: 床に潜んで目だけが見え、近づくと予告の円のあと周りをつかむ
    hand: { hp: 12, spd: 0, dmg: 2, r: 6, g: 12, ai: "slam", s: HAND, c: "#6a3aa8", a: 4, lurk: 1 },
  };

  /* ---------- world ---------- */
  let map = [],
    foes = [],
    coins = [],
    tombs = [],
    torches = [],
    chests = [],
    items = [],
    parts = [],
    nums = [],
    shots = [],
    eshots = [],
    bolts = [],
    stairs = null,
    portal = null,
    // 氷の床（map と同じ大きさ。1 が氷）。氷のないエリアでは null
    ice = null;
  let seen = [],
    decor = [],
    homeNote = "",
    showMap = false,
    floor = 1,
    area = 0,
    mode = "base",
    time = 0,
    hitstop = 0,
    shake = 0,
    hurtT = 0,
    slash = null,
    swing = 1,
    sparks = [],
    // 祭壇・炎の足跡・残像の分身
    altars = [],
    flames = [],
    decoy = null,
    // 部屋の出来事（行商人・試練の石・癒しの泉・呪われた宝箱）
    evs = [],
    // 足元に広がる光の輪（装備したとき・秘宝や伝説が出たとき）。t が負の間は出さない（遅れて出す）
    rings = [],
    // 伝説の武器が出たときの金色の光（画面全体）
    glowT = 0,
    // 最後に帯（banner）を出した時刻。伝説の帯がボスを倒した帯と重ならないようにずらす
    bannerAt = -9,
    // 持ち物で武器を持ち替えたか。持ち物を閉じたときに演出を出す
    equipFx = false,
    nocks = [],
    bagSel = null,
    storeSel = null,
    // 倉庫の「まとめて売る」: 選んでいるか・選んだ武器の ID・確認を出しているか
    sellMode = false,
    sellIds = new Set(),
    sellAsk = false;
  const cam = { x: 0, y: 0 };
  const P = {
    x: 0,
    y: 0,
    r: 5,
    hp: 6,
    face: 1,
    dir: "s",
    dx: 1,
    dy: 0,
    atkCd: 0,
    inv: 0,
    dashCd: 0,
    dashT: 0,
    walk: 0,
    kx: 0,
    ky: 0,
    gold: 0,
    pot: 0,
    // 氷の床で滑るための速さと、氷の弾で冷えている残り時間
    vx: 0,
    vy: 0,
    chill: 0,
    w: STARTER,
    bag: [],
    pend: null,
    // 祝福（キーの並び）・代償の祭壇で減らした最大ハート・帯電の数・不屈を使ったか・回避のあとの速さ・二段回避の残り
    bl: [],
    mpen: 0,
    hits: 0,
    fuku: false,
    haste: 0,
    dch: 0,
    rr: 0,
    zapped: [],
    ft: 0,
  };
  const iceAt = (x, y) => {
    if (!ice) return false;
    const i = Math.floor(x / T),
      j = Math.floor(y / T);
    return i >= 0 && j >= 0 && i < MW && j < MH && ice[j][i] === 1 && map[j][i] === 0;
  };
  const tileAt = (x, y) => {
    const i = Math.floor(x / T),
      j = Math.floor(y / T);
    return i < 0 || j < 0 || i >= MW || j >= MH ? 1 : map[j][i];
  };
  const solid = (x, y, fly) => {
    const t = tileAt(x, y);
    return t === 1 || (t === 2 && !fly);
  };
  const blocked = (x, y, r, f) =>
    solid(x - r, y - r, f) || solid(x + r, y - r, f) || solid(x - r, y + r, f) || solid(x + r, y + r, f);
  // (x, y) から距離 r ほどの、ふつうの床の場所（見つからなければ (x, y)）
  function nearSpot(x, y, r) {
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * 6.28 + 0.4,
        px = x + Math.cos(a) * r,
        py = y + Math.sin(a) * r;
      if (tileAt(px, py) === 0 && !blocked(px, py, 6)) return { x: Math.round(px), y: Math.round(py) };
    }
    return { x, y };
  }
  // 冒険者が立てない・立つとダメージを受ける床（水・穴・溶岩）
  const hazAt = (x, y) => {
    const t = tileAt(x, y);
    return t === 2 || t === 3;
  };
  function move(e, dx, dy) {
    const f = e.fly;
    if (!blocked(e.x + dx, e.y, e.r, f)) e.x += dx;
    if (!blocked(e.x, e.y + dy, e.r, f)) e.y += dy;
  }
  const hash = (i, j) => ((i * 73856093) ^ (j * 19349663)) >>> 0;
  const D4 = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  const TOMB_MAX = 9;
  const SKB = set4(
    mk(16, 16, (g) => {
      g.drawImage(SK.n, 0, 0);
      px(g, "#b8862b", 5, 1, 6, 1);
      px(g, "#ffd36b", 5, 0);
      px(g, "#ffd36b", 7, 0);
      px(g, "#ffd36b", 8, 0);
      px(g, "#ffd36b", 10, 0);
      px(g, "#ff4d4d", 7, 1, 2, 1);
      px(g, "#7a1f2a", 4, 9, 1, 4);
      px(g, "#7a1f2a", 11, 9, 1, 4);
    }),
  );
  // ボスの体力は「標準の強さ」（確認用モードの同じ名前のボタン。祝福なし）で、当て続けられるのが3割として
  // ボスは約1分、中ボスは約30秒になるように決めた（2026-12-20 に、拠点の強化・刻印・希少の武器を入れた強さで決め直した）
  const BOSS = [
    {
      name: "骨の王",
      s: SKB,
      hp: 670,
      size: 32,
      r: 11,
      dmg: 3,
      spd: 30,
      c: "#e8e2cf",
      shot: "#e8e2cf",
      moves: ["ring", "summon", "charge"],
      minion: ["skel", "bat"],
    },
    {
      name: "沼の大ガエル",
      s: TD,
      hp: 1330,
      size: 44,
      r: 13,
      dmg: 3,
      spd: 24,
      c: "#7cbf5a",
      shot: "#c9e86a",
      moves: ["leap", "spit", "summon"],
      minion: ["pslime"],
    },
    {
      name: "炉の巨人",
      s: GM,
      hp: 2430,
      size: 44,
      r: 14,
      dmg: 3,
      spd: 20,
      c: "#8a6a5c",
      shot: "#ff8a2a",
      fire: 1,
      moves: ["slam", "ring", "burst", "summon"],
      minion: ["wisp"],
    },
    {
      name: "氷の大司教",
      s: BISHOP,
      hp: 3870,
      size: 44,
      r: 13,
      dmg: 3,
      spd: 24,
      c: "#6fa8d8",
      shot: "#bfe8ff",
      ice: 1,
      moves: ["icicle", "spit", "ring", "summon"],
      minion: ["wraith"],
    },
    {
      name: "深淵の眼",
      s: EYE,
      hp: 5830,
      size: 44,
      r: 13,
      dmg: 3,
      spd: 22,
      c: "#8a3ad8",
      shot: "#d070ff",
      moves: ["spit", "ring", "blink", "dark", "summon"],
      minion: ["eye", "shade"],
    },
  ];
  const WIND = {
    ring: 0.6,
    summon: 0.8,
    charge: 0.75,
    leap: 0.9,
    spit: 0.5,
    slam: 0.85,
    burst: 1,
    icicle: 0.95,
    blink: 0.8,
    dark: 0.7,
  };
  // 各エリアの5階目に中ボス、10階目にボス。中ボスの体力は、同じ考え方で約30秒
  const MID = [
    {
      name: "墓守の骸骨",
      s: SK,
      hp: 320,
      size: 24,
      r: 8,
      dmg: 2,
      spd: 34,
      c: "#e8e2cf",
      shot: "#e8e2cf",
      moves: ["charge", "summon", "ring"],
      minion: ["skel"],
      mid: 1,
    },
    {
      name: "大毒スライム",
      s: PSL,
      hp: 670,
      size: 32,
      r: 10,
      dmg: 2,
      spd: 26,
      c: "#b06ad6",
      shot: "#c9e86a",
      moves: ["leap", "spit", "summon"],
      minion: ["mini"],
      mid: 1,
    },
    {
      name: "火トカゲの長",
      s: LZ,
      hp: 1200,
      size: 32,
      r: 10,
      dmg: 2,
      spd: 40,
      c: "#f08a3a",
      shot: "#ff8a2a",
      fire: 1,
      moves: ["charge", "burst", "ring"],
      minion: ["lizard"],
      mid: 1,
    },
    {
      name: "凍てつく騎士",
      s: SKI,
      hp: 1900,
      size: 30,
      r: 10,
      dmg: 2,
      spd: 36,
      c: "#e6f4ff",
      shot: "#bfe8ff",
      ice: 1,
      moves: ["charge", "icicle", "summon"],
      minion: ["fskel"],
      mid: 1,
    },
    {
      name: "影の騎士",
      s: SHADEK,
      hp: 2920,
      size: 30,
      r: 10,
      dmg: 2,
      spd: 40,
      c: "#6a3aa8",
      shot: "#d070ff",
      moves: ["charge", "blink", "summon"],
      minion: ["shade"],
      mid: 1,
    },
  ];
  const isBoss = (n) => n % 5 === 0 && n <= MAX_FLOOR;
  const bossDef = (n) => (n % 10 === 0 ? BOSS[areaOf(n)] : MID[areaOf(n)]);
  // 週ごとに階に付く特徴（ボスの階には付けない）
  const MODS = [
    { k: "dark", t: "この階は暗い" },
    { k: "fast", t: "この階は敵が速い" },
    { k: "chest", t: "この階は宝箱が多い" },
    { k: "gold", t: "この階は金が多い" },
  ];
  // gloom: 深淵の眼の「闇」で、自分の明かりが狭くなっている残り時間
  let warns = [],
    gloom = 0,
    // たいまつを灯している（その階のあいだ）
    torchOn = false,
    bossOn = false,
    // ボス戦の記録（確認用モードで、数値を合わせるために使う）
    bossRec = null,
    boss = null,
    door = null,
    fmod = null;

  function roomGen() {
    const g = Array.from({ length: MH }, () => Array(MW).fill(1)),
      rooms = [];
    for (let k = 0; k < 400 && rooms.length < 10; k++) {
      const w = 5 + R(5),
        h = 4 + R(4),
        x = 2 + R(MW - w - 4),
        y = 2 + R(MH - h - 4);
      if (rooms.some((r) => x < r.x + r.w + 2 && x + w + 2 > r.x && y < r.y + r.h + 3 && y + h + 3 > r.y)) continue;
      rooms.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) });
    }
    for (const r of rooms) for (let j = r.y; j < r.y + r.h; j++) for (let i = r.x; i < r.x + r.w; i++) g[j][i] = 0;
    rooms.sort((a, b) => a.cx + a.cy * 0.4 - (b.cx + b.cy * 0.4));
    const dig = (a, b) => {
      let x = a.cx,
        y = a.cy;
      while (x !== b.cx) {
        g[y][x] = 0;
        g[y + 1][x] = 0;
        x += Math.sign(b.cx - x);
      }
      while (y !== b.cy) {
        g[y][x] = 0;
        g[y][x + 1] = 0;
        y += Math.sign(b.cy - y);
      }
      g[y][x] = 0;
      g[y][x + 1] = 0;
      g[y + 1][x] = 0;
    };
    for (let i = 1; i < rooms.length; i++) dig(rooms[i - 1], rooms[i]);
    if (rooms.length > 4) dig(rooms[0], rooms[2]);
    return g;
  }
  function caveGen() {
    let g = Array.from({ length: MH }, (_, j) =>
      Array.from({ length: MW }, (_, i) => (i < 2 || j < 2 || i >= MW - 2 || j >= MH - 2 || rnd() < 0.45 ? 1 : 0)),
    );
    for (let it = 0; it < 5; it++) {
      const ng = g.map((r) => r.slice());
      for (let j = 2; j < MH - 2; j++)
        for (let i = 2; i < MW - 2; i++) {
          let c = 0;
          for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) c += g[j + y][i + x];
          ng[j][i] = c >= 5 ? 1 : 0;
        }
      g = ng;
    }
    const lab = Array.from({ length: MH }, () => Array(MW).fill(0));
    let best = null;
    for (let j = 0; j < MH; j++)
      for (let i = 0; i < MW; i++)
        if (g[j][i] === 0 && !lab[j][i]) {
          const q = [[i, j]];
          lab[j][i] = 1;
          for (let h = 0; h < q.length; h++) {
            const [a, b] = q[h];
            for (const [dx, dy] of D4) {
              const x = a + dx,
                y = b + dy;
              if (g[y][x] === 0 && !lab[y][x]) {
                lab[y][x] = 1;
                q.push([x, y]);
              }
            }
          }
          if (!best || q.length > best.length) best = q;
        }
    const out = Array.from({ length: MH }, () => Array(MW).fill(1));
    for (const [i, j] of best || []) out[j][i] = 0;
    return out;
  }
  function bfs(si, sj) {
    const d = Array.from({ length: MH }, () => Array(MW).fill(-1)),
      q = [[si, sj]];
    d[sj][si] = 0;
    for (let h = 0; h < q.length; h++) {
      const [i, j] = q[h];
      for (const [a, b] of D4) {
        const x = i + a,
          y = j + b;
        if (x < 0 || y < 0 || x >= MW || y >= MH) continue;
        const t = map[y][x];
        if ((t === 0 || t === 3) && d[y][x] < 0) {
          d[y][x] = d[j][i] + 1;
          q.push([x, y]);
        }
      }
    }
    return { d, q };
  }
  const countWalk = () => map.reduce((s, r) => s + r.filter((t) => t === 0 || t === 3).length, 0);
  function pools(type, cnt, si, sj) {
    for (let k = 0; k < cnt; k++) {
      const fl = [];
      for (let j = 2; j < MH - 2; j++)
        for (let i = 2; i < MW - 2; i++)
          if (map[j][i] === 0 && Math.abs(i - si) + Math.abs(j - sj) > 6) fl.push([i, j]);
      if (!fl.length) return;
      const blob = [pick(fl)],
        size = 6 + R(10);
      for (let z = 0; z < size * 4 && blob.length < size; z++) {
        const [bi, bj] = pick(blob),
          [a, b] = pick(D4),
          x = bi + a,
          y = bj + b;
        if (
          map[y] &&
          map[y][x] === 0 &&
          !blob.some((p) => p[0] === x && p[1] === y) &&
          Math.abs(x - si) + Math.abs(y - sj) > 4
        )
          blob.push([x, y]);
      }
      for (const [x, y] of blob) map[y][x] = type;
      if (type === 2 && bfs(si, sj).q.length !== countWalk()) for (const [x, y] of blob) map[y][x] = 0;
    }
  }
  // 氷の床をかたまりで置く。床の上にだけ重ねるので、通れる所は変わらない。出発点の近くには置かない
  function iceGen(si, sj) {
    const g = Array.from({ length: MH }, () => Array(MW).fill(0)),
      fl = [];
    for (let j = 2; j < MH - 2; j++)
      for (let i = 2; i < MW - 2; i++) if (map[j][i] === 0 && Math.abs(i - si) + Math.abs(j - sj) > 5) fl.push([i, j]);
    if (!fl.length) return g;
    for (let k = 0; k < 8; k++) {
      const blob = [pick(fl)],
        size = 12 + R(22);
      for (let z = 0; z < size * 4 && blob.length < size; z++) {
        const [bi, bj] = pick(blob),
          [a, b] = pick(D4),
          x = bi + a,
          y = bj + b;
        if (
          map[y] &&
          map[y][x] === 0 &&
          !blob.some((q) => q[0] === x && q[1] === y) &&
          Math.abs(x - si) + Math.abs(y - sj) > 3
        )
          blob.push([x, y]);
      }
      for (const [x, y] of blob) g[y][x] = 1;
    }
    return g;
  }
  function mkFoe(type, x, y, n) {
    const b = FOE[type];
    return {
      type,
      b,
      x,
      y,
      // 体力は武器の強さ（+12%/階）より少し速く上がる。ダメージは階で上げない（攻撃の種類で決まる）
      hp: Math.round(b.hp * (1 + (n - 1) * 0.15)),
      max: Math.round(b.hp * (1 + (n - 1) * 0.15)),
      spd: b.spd * (1 + n * 0.012),
      dmg: b.dmg,
      r: b.r,
      fly: b.fly,
      gold: Math.max(1, Math.round(b.g * gf(n))),
      t: Math.random() * 3,
      kx: 0,
      ky: 0,
      vx: 0,
      vy: 0,
      flash: 0,
      face: 1,
      aware: false,
      state: 0,
      cd: Math.random() * 1.5,
      wt: 0,
      lx: 0,
      ly: 0,
      burn: 0,
      bt: 0,
      bd: 0,
    };
  }
  // エリート: 色付きの光をまとった強い敵。体力4倍・少し大きく、特性を1つ（地下11階から2つ）持つ。
  // 倒すと希少以上の武器が必ず出て、金も多い。ときどき祭壇も出る
  const FOE_N = {
    slime: "スライム",
    bat: "コウモリ",
    skel: "骸骨",
    pslime: "毒スライム",
    toad: "カエル",
    shroom: "キノコ",
    wisp: "火の玉",
    lizard: "火トカゲ",
    golem: "岩の巨人",
    wraith: "氷の亡霊",
    fskel: "雪の骸骨",
    crystal: "氷の結晶",
    shade: "影",
    eye: "目玉",
  };
  const ELITE = {
    fast: { n: "素早い", c: "#8fe0a0", d: "動きが速い", ok: (b) => b.spd > 0 },
    hard: { n: "硬い", c: "#cfc6b0", d: "ふっ飛ばず、受けるダメージ −20%" },
    bomb: { n: "爆ぜる", c: "#ff5f3a", d: "倒れると、予告の円のあと爆発する" },
    shooter: { n: "弾を撃つ", c: "#d070ff", d: "離れていても弾を撃ってくる", ok: (b) => b.ai !== "shoot" },
    summon: { n: "群れを呼ぶ", c: "#c9a8ff", d: "ときどき仲間を2体呼ぶ（3体まで）" },
    guard: { n: "守りの", c: "#8fd3ff", d: "まわりの敵が受けるダメージ −40%" },
    fire: { n: "燃える", c: "#ff9a3a", d: "攻撃されると、まわりに炎を噴く（予告の円のあと）" },
    flee: { n: "臆病な", c: "#ffe08a", d: "体力が減ると逃げ、逃げている間に少し回復する", ok: (b) => b.spd > 0 },
  };
  const elC = (e) => ELITE[e.elite[0]].c;
  const elHas = (e, k) => !!(e.elite && e.elite.includes(k));
  function makeElite(e, n) {
    const keys = Object.keys(ELITE).filter((k) => !ELITE[k].ok || ELITE[k].ok(e.b)),
      tr = [];
    for (let i = 0; i < (n >= 11 ? 2 : 1); i++) tr.push(keys.splice(R(keys.length), 1)[0]);
    e.elite = tr;
    e.ename = tr.map((k) => ELITE[k].n).join("・") + (FOE_N[e.type] || "魔物");
    e.hp = e.max = Math.round(e.max * 4);
    e.gold *= 5;
    e.r += 1;
    if (tr.includes("fast")) e.spd *= 1.5;
    e.ecd = 1.5;
    e.scd = 3;
    e.fcd = 0;
  }
  // エリートの特性の動き（敵の動きのあとに呼ぶ）
  function eliteAct(e, dt, d, ux, uy) {
    if (!e.spotted && e.aware) {
      e.spotted = true;
      log(`エリート「${e.ename}」がいる`, elC(e));
      sfx(140, 0.3, "sawtooth", 0.03, 80);
    }
    if (elHas(e, "shooter") && e.aware && d < 130 && (e.ecd -= dt) <= 0) {
      e.ecd = 2.2;
      eshots.push({ x: e.x, y: e.y - 6, vx: ux * 85, vy: uy * 85, l: 2, dmg: 1, c: ELITE.shooter.c });
      sfx(260, 0.1, "triangle", 0.025, -100);
    }
    if (elHas(e, "summon") && e.aware && (e.scd -= dt) <= 0) {
      e.scd = 6;
      const alive = foes.filter((o) => o.sum === e && !o.dead).length;
      for (let i = 0; i < Math.min(2, 3 - alive); i++) {
        const p = nearSpot(e.x, e.y, 18 + i * 6),
          m = mkFoe(e.type, p.x, p.y, floor);
        m.sum = e;
        m.aware = true;
        foes.push(m);
        burst(p.x, p.y - 4, ELITE.summon.c, 10, 60);
      }
      if (alive < 3) {
        rings.push({ x: e.x, y: e.y, t: 0, T: 0.5, r: 26, c: ELITE.summon.c });
        sfx(200, 0.3, "sine", 0.04, 200);
      }
    }
    if (elHas(e, "flee") && !e.fled && e.hp < e.max * 0.3) {
      e.fled = true;
      e.fleeT = 3;
      log(`${e.ename}が逃げだした`, ELITE.flee.c);
    }
    if (e.fcd > 0) e.fcd -= dt;
  }
  function bossGen(n, A) {
    map = Array.from({ length: MH }, () => Array(MW).fill(1));
    const rect = (x, y, w, h, v = 0) => {
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) map[j][i] = v;
    };
    rect(3, 15, 8, 7);
    rect(18, 8, 25, 20);
    rect(11, 17, 7, 2);
    for (const [x, y] of [
      [23, 12],
      [36, 12],
      [23, 22],
      [36, 22],
    ])
      rect(x, y, 2, 2, 1);
    if (A.haz)
      for (const [x, y] of [
        [19, 9],
        [39, 9],
        [19, 25],
        [39, 25],
      ])
        rect(x, y, 3, 2, A.haz);
    ice = null;
    if (A.ice) {
      // 闘技場の上下と左右の端を氷にする（真ん中は滑らない）
      ice = Array.from({ length: MH }, () => Array(MW).fill(0));
      for (let j = 8; j < 28; j++)
        for (let i = 18; i < 43; i++) if (j < 12 || j > 23 || i < 22 || i > 38) ice[j][i] = 1;
    }
    door = [
      [17, 17],
      [17, 18],
    ];
    P.x = 6 * T + 8;
    P.y = 18 * T + 8;
    P.kx = P.ky = 0;
    P.vx = P.vy = P.chill = 0;
    portal = { kind: "portal", x: 4 * T + 8, y: 16 * T + 8 };
    stairs = null;
    torches = [];
    for (let j = 1; j < MH - 1; j++)
      for (let i = 1; i < MW - 1; i++)
        if (
          map[j][i] === 1 &&
          map[j + 1][i] === 0 &&
          (i + j) % 5 === 0 &&
          !torches.some((t) => Math.hypot(t.x - (i * T + 8), t.y - (j * T + 9)) < 60)
        )
          torches.push({ x: i * T + 8, y: j * T + 9, p: rnd() * 9 });
    const ar = () => {
      for (let k = 0; k < 100; k++) {
        const x = (19 + R(23)) * T + 8,
          y = (9 + R(18)) * T + 8;
        if (tileAt(x, y) === 0 && Math.hypot(x - 30 * T, y - 18 * T) > 40) return { x, y };
      }
      return { x: 30 * T, y: 12 * T };
    };
    const B = bossDef(n);
    tombs = [
      {
        kind: "tomb",
        x: 9 * T + 8,
        y: 16 * T + 8,
        old: true,
        keep: true,
        msg: `この先　${B.name}　${pick(["注意", "逃げろ", "無理", "がんばれ"])}`,
        loot: { potion: 1 },
      },
    ];
    for (const g of save.graves.filter((g) => g.floor === n && g.week === runWeek))
      tombs.push({
        kind: "tomb",
        x: g.x || ar().x,
        y: g.y || ar().y,
        name: "あなた",
        lv: 0,
        msg: g.msg,
        loot: { gold: g.gold, weps: g.weps || [] },
        own: g,
      });
    for (let k = tombs.length; k < TOMB_MAX - 1; k++) {
      const p = ar(),
        gone = rnd() < 0.6;
      tombs.push({
        kind: "tomb",
        x: p.x,
        y: p.y,
        old: true,
        msg: fakeMsg(),
        taken: gone,
        loot: rnd() < 0.5 ? { gold: Math.round(gf(n) * (8 + R(12))) } : { potion: 1 },
      });
    }
    decor = [];
    for (let k = 0; k < 200 && decor.length < 30 + n * 2; k++) {
      const p = ar();
      if (!decor.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < 8)) decor.push(p);
    }
    rnd = Math.random;
    placeOthers(n);
    boss = {
      type: "boss",
      b: { ...B, ai: "boss", boss: 1, big: 1, a: areaOf(n), g: 0 },
      x: 30 * T + 8,
      y: 18 * T + 8,
      hp: B.hp,
      max: B.hp,
      r: B.r,
      dmg: B.dmg,
      spd: B.spd,
      fly: 0,
      gold: 0,
      t: 0,
      kx: 0,
      ky: 0,
      vx: 0,
      vy: 0,
      flash: 0,
      face: -1,
      aware: false,
      state: 0,
      cd: 0,
      wt: 1.2,
      ph: 0,
      mv: "walk",
      z: 0,
      burn: 0,
      bt: 0,
      bd: 0,
    };
    foes = [boss];
    coins = [];
    chests = [];
    items = [];
    shots = [];
    eshots = [];
    bolts = [];
    seen = Array.from({ length: MH }, () => Array(MW).fill(0));
    parts = [];
    nums = [];
    slash = null;
    sparks = [];
    rings = [];
    nocks = [];
    P.pend = null;
    cam.x = P.x - VW / 2;
    cam.y = P.y - VH / 2;
  }
  function bossAI(e, dt, ux, uy, d) {
    if (!bossOn) return;
    const b = e.b;
    if (!e.p2 && e.hp <= e.max * 0.5) {
      e.p2 = true;
      banner(b.name, "怒り狂った");
      shake = 9;
      sfx(70, 0.6, "sawtooth", 0.06, -30);
      burst(e.x, e.y - 10, "#ff4d4d", 24, 120);
    }
    const k = e.p2 ? 1.35 : 1;
    e.wt -= dt * k;
    if (e.mv === "walk") {
      move(e, ux * b.spd * k * dt, uy * b.spd * k * dt);
      if (e.wt <= 0) {
        e.mv = pick(b.moves.filter((m) => m !== e.last));
        e.last = e.mv;
        e.ph = 0;
        e.wt = WIND[e.mv];
        e.lx = ux;
        e.ly = uy;
        e.tx = P.x;
        e.ty = P.y;
        const wt = WIND[e.mv] / k;
        if (e.mv === "leap") warns.push({ x: P.x, y: P.y, r: 38, t: wt, max: wt, dmg: edmg(e), c: "#7cbf5a" });
        if (e.mv === "slam") warns.push({ x: e.x, y: e.y, r: 52, t: wt, max: wt, dmg: edmg(e), c: "#b08a74" });
        if (e.mv === "blink") {
          // 消えて、予告の円の所に現れる
          warns.push({ x: P.x, y: P.y, r: 30, t: wt, max: wt, dmg: edmg(e), c: "#b07ae8" });
          burst(e.x, e.y - 10, "#2e1c48", 16, 70);
        }
        if (e.mv === "icicle")
          for (let i = 0; i < (e.p2 ? 6 : 4); i++)
            warns.push({
              x: P.x + (i ? R(110) - 55 : 0),
              y: P.y + (i ? R(80) - 40 : 0),
              r: 18,
              t: wt + i * 0.12,
              max: wt + i * 0.12,
              dmg: edmg(e),
              c: "#bfe8ff",
              ice: 1,
            });
        if (e.mv === "burst")
          for (let i = 0; i < (e.p2 ? 5 : 3); i++)
            warns.push({
              x: P.x + (i ? R(90) - 45 : 0),
              y: P.y + (i ? R(70) - 35 : 0),
              r: 20,
              t: wt,
              max: wt,
              dmg: edmg(e),
              c: "#ff8a2a",
              fire: 1,
            });
        sfx(160, 0.15, "triangle", 0.04, -60);
      }
      return;
    }
    if (e.ph === 0) {
      if (e.mv === "leap") {
        const p = 1 - Math.max(0, e.wt) / WIND.leap;
        e.z = Math.sin(p * Math.PI) * 40;
        move(e, (e.tx - e.x) * 3 * k * dt, (e.ty - e.y) * 3 * k * dt);
      }
      if (e.wt > 0) return;
      e.ph = 1;
      if (e.mv === "blink" && !blocked(e.tx, e.ty, e.r)) {
        e.x = e.tx;
        e.y = e.ty;
      }
      e.wt = e.mv === "charge" ? 0.45 : 0.5;
      e.z = 0;
      const sh = (vx, vy, sp) =>
        eshots.push({
          x: e.x,
          y: e.y - 10,
          vx: vx * sp,
          vy: vy * sp,
          l: 3,
          dmg: 1,
          c: b.shot,
          fire: b.fire,
          ice: b.ice,
        });
      if (e.mv === "ring") {
        const n = e.p2 ? 16 : 12,
          o = Math.random() * 6.28;
        for (let i = 0; i < n; i++) {
          const a = o + (i / n) * 6.28;
          sh(Math.cos(a), Math.sin(a), 72);
        }
        sfx(300, 0.2, "square", 0.04, -200);
      } else if (e.mv === "spit") {
        const n = e.p2 ? 7 : 5,
          a0 = Math.atan2(uy, ux);
        for (let i = 0; i < n; i++) {
          const a = a0 + (i / (n - 1) - 0.5) * 0.9;
          sh(Math.cos(a), Math.sin(a), 88);
        }
        sfx(260, 0.15, "triangle", 0.04, -100);
      } else if (e.mv === "summon") {
        const alive = foes.filter((f) => f !== e && !f.dead).length;
        for (let i = 0; i < (e.p2 ? 3 : 2) && alive + i < 6; i++) {
          const m = mkFoe(pick(b.minion), e.x + (i - 1) * 22, e.y + 14, floor);
          m.aware = true;
          foes.push(m);
          burst(m.x, m.y, "#9a7ad1", 10, 60);
        }
        sfx(120, 0.4, "sawtooth", 0.04, 200);
      } else if (e.mv === "dark") {
        gloom = e.p2 ? 5 : 4;
        log("闇が濃くなった", "#b07ae8");
        sfx(55, 0.8, "sawtooth", 0.05, -20);
      } else if (e.mv === "charge") sfx(200, 0.3, "sawtooth", 0.05, -120);
      else {
        shake = Math.max(shake, 7);
        burst(e.x, e.y + 2, b.c, 26, 130);
        sfx(60, 0.35, "sawtooth", 0.07, -20);
      }
      return;
    }
    if (e.mv === "charge") {
      const ox = e.x,
        oy = e.y;
      move(e, e.lx * 280 * dt, e.ly * 280 * dt);
      if (Math.hypot(e.x - ox, e.y - oy) < 1) {
        e.wt = 0;
        shake = Math.max(shake, 5);
      }
    }
    if (e.wt <= 0) {
      e.mv = "walk";
      e.ph = 0;
      e.wt = rf(0.9, 1.5);
      e.z = 0;
    }
  }
  // ボス戦が終わったら、かかった時間・受けたダメージ・使った回復薬を残す（新しい順に12件）
  function logBoss(e, won) {
    if (!bossRec) return;
    save.bossLog = [
      {
        name: e.b.name,
        floor,
        won,
        sec: Math.round(time - bossRec.t),
        hurt: bossRec.hurt,
        pot: bossRec.pot,
        hp: `${Math.max(0, P.hp)}/${ST.max}`,
        w: `${TYPES[P.w.type].n} 攻${P.w.atk}`,
        left: won ? 0 : Math.round((e.hp / e.max) * 100),
        god: cheat("god") || cheat("oneshot"),
      },
      ...(save.bossLog || []),
    ].slice(0, 12);
    bossRec = null;
  }
  function bossDown(e) {
    logBoss(e, true);
    bossOn = false;
    if (!e.b.mid) {
      save.cleared = Math.max(save.cleared || 0, Math.floor(floor / 10));
      persist();
    }
    hitstop = 0.35;
    shake = 12;
    for (let i = 0; i < 4; i++) burst(e.x + R(30) - 15, e.y - 10 + R(20), i % 2 ? "#ffd36b" : e.b.c, 24, 150);
    sfx(80, 0.9, "sawtooth", 0.07, -40);
    setTimeout(() => sfx(660, 0.6, "triangle", 0.05, 660), 300);
    banner(`${e.b.name}を倒した`, floor < MAX_FLOOR ? "下の階への階段が現れた" : "");
    log(`${e.b.name}を倒した`, "#ffd36b");
    for (const [x, y] of door) map[y][x] = 0;
    if (floor < MAX_FLOOR) stairs = { kind: "stairs", x: 30 * T + 8, y: 18 * T + 8 };
    else setTimeout(() => banner("深淵はまだ続いている", "この先は準備中"), 2600);
    // ボスの祭壇（良い祝福が出やすい）
    altars.push({ kind: "altar", tier: "boss", ...nearSpot(30 * T + 8, 18 * T + 8, 34) });
    dropWeapon(
      e.x + 10,
      e.y,
      makeWeapon(floor, e.b.mid ? (Math.random() < 0.25 ? 3 : 2) : Math.random() < 0.25 ? 4 : 3),
    );
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * 6.28;
      coins.push({ x: e.x, y: e.y, v: Math.round(gf(floor) * 8), vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, t: 0 });
    }
    for (const f of foes)
      if (f !== e && !f.dead) {
        f.dead = true;
        burst(f.x, f.y - 4, f.b.c, 10, 80);
      }
    warns = [];
    eshots = [];
  }
  // 部屋の出来事: 地下2階から、ボスの階を除いて半分の階に1つ置く。
  // 行商人（持ち帰る金で買い物）・試練の石（40秒のうちに2回わく魔物を倒しきる）・
  // 癒しの泉（体力が戻る。満タンなら最大ハート +1）・呪われた宝箱（守り手のエリートを倒すと開く）
  const EVS = {
    shop: { n: "行商人", w: 30, c: "#ffd36b" },
    trial: { n: "試練の石", w: 30, c: "#ff6b6b" },
    fount: { n: "癒しの泉", w: 25, c: "#7fe8cf" },
    cchest: { n: "呪われた宝箱", w: 15, c: "#c08aff", from: 3 },
  };
  const TRIAL_T = 40;
  function rollEv(n) {
    const ks = Object.keys(EVS).filter((k) => !EVS[k].from || n >= EVS[k].from);
    let r = Math.random() * ks.reduce((a, k) => a + EVS[k].w, 0);
    for (const k of ks) if ((r -= EVS[k].w) < 0) return k;
    return ks[0];
  }
  // 試練・呪われた宝箱で出す魔物（潜む手は出さない）。f.ev で出来事と結びつける
  function evFoe(o, a, dist, elite) {
    const pool = AREAS[area].pool.filter((t) => !FOE[t].lurk);
    let p = { x: Math.round(o.x + Math.cos(a) * dist), y: Math.round(o.y + Math.sin(a) * dist) };
    if (tileAt(p.x, p.y) !== 0 || blocked(p.x, p.y, 6)) p = nearSpot(o.x, o.y, dist);
    const f = mkFoe(pick(pool), p.x, p.y, floor);
    if (elite) makeElite(f, floor);
    f.aware = true;
    f.ev = o;
    foes.push(f);
    burst(p.x, p.y - 4, EVS[o.t].c, 10, 60);
    return f;
  }
  // 試練と呪われた宝箱のごほうび: 秘宝以上の武器と金
  function evReward(o, gold) {
    dropWeapon(o.x, o.y + 6, makeWeapon(floor, Math.max(3, rollRar(floor, 1))));
    for (let c = 0; c < 6; c++) {
      const a = Math.random() * 6.28;
      coins.push({ x: o.x, y: o.y, v: Math.round(gold / 6), vx: Math.cos(a) * 70, vy: Math.sin(a) * 70, t: 0 });
    }
    rings.push({ x: o.x, y: o.y, t: 0, T: 0.6, r: 34, c: EVS[o.t].c });
    burst(o.x, o.y - 6, EVS[o.t].c, 20, 120);
    [523, 784, 1047].forEach((f, i) => setTimeout(() => sfx(f, 0.14, "triangle", 0.045), i * 90));
  }
  function trialWave(o) {
    o.wave++;
    const c = Math.min(10, 4 + Math.floor(floor / 4)) + (o.wave === 2 ? 2 : 0);
    for (let i = 0; i < c; i++)
      evFoe(o, (i / c) * 6.28 + Math.random() * 0.5, 40 + R(30), o.wave === 2 && i === 0 && floor >= 6);
    banner(`<span style="color:${EVS.trial.c}">試練 ${o.wave}/2</span>`, `残り ${Math.ceil(o.tl)} 秒`);
    sfx(160, 0.35, "sawtooth", 0.04, 120);
    shake = Math.max(shake, 3);
  }
  function useEv(o) {
    if (o.t === "shop") return openShop(o);
    if (o.t === "fount")
      return ask(
        "泉の水を飲みますか？",
        P.hp >= ST.max
          ? "体力が満タンなので、この回のあいだ最大ハートが1つ増える"
          : "体力がすべて戻る（満タンのときに飲むと、最大ハートが1つ増える）",
        () => {
          o.used = true;
          if (P.hp >= ST.max) {
            P.mpen--;
            applyWeapon(P.w);
            P.hp = ST.max;
            log("泉の力で、最大ハートが1つ増えた", EVS.fount.c);
          } else {
            P.hp = ST.max;
            log("泉の水で、体力がすべて戻った", EVS.fount.c);
          }
          rings.push({ x: P.x, y: P.y, t: 0, T: 0.6, r: 28, c: EVS.fount.c });
          for (let i = 0; i < 14; i++)
            parts.push({
              x: P.x + R(15) - 7,
              y: P.y - R(6),
              vx: 0,
              vy: -30 - Math.random() * 30,
              l: 0.7,
              c: EVS.fount.c,
              g: 0,
            });
          sfx(520, 0.3, "triangle", 0.05, 500);
        },
      );
    if (o.t === "trial")
      return ask(
        "試練を始めますか？",
        `${TRIAL_T} 秒のうちに、2回わき出る魔物を倒しきると、秘宝以上の武器が出る。間に合わなければ何も出ない`,
        () => {
          o.used = o.on = true;
          o.wave = 0;
          o.tl = TRIAL_T;
          log("試練が始まった", EVS.trial.c);
          trialWave(o);
        },
      );
    const n = floor >= 11 ? 2 : 1;
    ask(
      "呪われた宝箱を開けますか？",
      `守り手のエリートが ${n} 体現れる。倒しきると宝箱が開き、秘宝以上の武器と多めの金が出る`,
      () => {
        o.used = o.on = true;
        for (let i = 0; i < n; i++) evFoe(o, i * 3.14 + Math.random(), 34, true);
        log("宝箱の呪いが、守り手を呼び出した", EVS.cchest.c);
        sfx(110, 0.5, "sawtooth", 0.045, 60);
        shake = Math.max(shake, 4);
      },
    );
  }
  // 毎フレーム: 試練の時間と波、呪われた宝箱の守り手が残っているか
  function evTick(dt) {
    for (const o of evs) {
      if (!o.on) continue;
      const left = foes.some((f) => f.ev === o && !f.dead);
      if (o.t === "trial") {
        o.tl -= dt;
        if (!left) {
          if (o.wave < 2) trialWave(o);
          else {
            o.on = false;
            o.done = true;
            evReward(o, gf(floor) * 120);
            banner(`<span style="color:${EVS.trial.c}">試練を越えた</span>`, "秘宝以上の武器が現れた");
            log("試練を越えた", EVS.trial.c);
          }
        } else if (o.tl <= 0) {
          o.on = false;
          o.fail = true;
          log("試練に失敗した（時間切れ）", "#a397ad");
          sfx(150, 0.5, "triangle", 0.04, -80);
        }
      } else if (!left) {
        o.on = false;
        o.done = true;
        evReward(o, gf(floor) * 100);
        log("呪いが解け、宝箱が開いた", EVS.cchest.c);
      }
    }
  }
  // 行商人: 品は4つ、一つずつ。持ち帰る金（P.gold）で払う
  const GOODS = {
    pot: { t: "回復薬", d: "回復薬が1本増える（持てるのは10本まで）" },
    bless: { t: "祝福の巻物", d: "祝福を3つから1つ選ぶ（祭壇と同じ。選ばずに閉じると消える）" },
    whet: { t: "砥石", d: "" },
  };
  const gPrice = (g) => (g.k === "whet" ? enhCost(P.w) * 2 : g.p);
  let shop = null;
  function openShop(o) {
    if (!o.goods) {
      const w = makeWeapon(floor, Math.max(2, rollRar(floor, 1)));
      o.goods = [
        { k: "pot", p: Math.round(30 * gf(floor)) },
        { k: "wep", w, p: Math.round([0, 0, 100, 250, 600][w.rar] * gf(floor)) },
        { k: "bless", p: Math.round(70 * gf(floor)) },
        { k: "whet" },
      ];
    }
    shop = o;
    for (const k in K) K[k] = false;
    showShop();
  }
  function showShop() {
    mode = "shop";
    const o = shop;
    panel.innerHTML = `<h2 style="color:${EVS.shop.c}">行商人</h2><p>「こんな深くまでようこそ。品は一つずつしかないよ」　代金は持ち帰る金から払う。今の所持金 <b>${P.gold}</b></p>
  <div class="sgoods">${o.goods
    .map((g, i) => {
      const pr = gPrice(g),
        max = (g.k === "whet" && (P.w.lv || 0) >= ENH_MAX) || (g.k === "pot" && P.pot >= POT_MAX),
        body =
          g.k === "wep"
            ? wcard(g.w, P.w)
            : `<div class="ghead"><img class="gicon" src="${toolImg(g.k)}" alt="" width="48" height="48"><div><b>${GOODS[g.k].t}</b><small>${g.k === "whet" ? `装備中の ${wname(P.w)} を、その場で +${(P.w.lv || 0) + 1} に強化する` : GOODS[g.k].d}</small></div></div>`;
      return `<div class="sgood${g.sold ? " sold" : ""}">${body}<button data-a="sbuy" data-i="${i}" ${g.sold || max || P.gold < pr ? "disabled" : ""}>${g.sold ? "売り切れ" : max ? (g.k === "pot" ? `これ以上持てない（${POT_MAX}本まで）` : "これ以上強化できない") : `買う（金 ${pr}）`}<kbd>${i + 1}</kbd></button></div>`;
    })
    .join("")}</div>
  <button class="go" data-a="sclose">立ち去る（Esc）</button>`;
    ov.classList.add("on");
    (panel.querySelector('[data-a="sbuy"]:not([disabled])') || panel.querySelector('[data-a="sclose"]')).focus();
  }
  function closeShop() {
    ov.classList.remove("on");
    mode = "play";
    shop = null;
  }
  function buy(i) {
    const o = shop,
      g = o && o.goods[i];
    if (!g || g.sold) return;
    const pr = gPrice(g);
    if (P.gold < pr || (g.k === "whet" && (P.w.lv || 0) >= ENH_MAX) || (g.k === "pot" && P.pot >= POT_MAX)) return;
    P.gold -= pr;
    g.sold = true;
    sfx(880, 0.08, "square", 0.03, 200);
    setTimeout(() => sfx(1320, 0.1, "square", 0.03), 70);
    if (g.k === "pot") (log("回復薬を買った（+1本）", "#ff8fb0"), P.pot++);
    else if (g.k === "wep") {
      closeShop();
      dropWeapon(o.x + 14, o.y + 4, g.w);
      log(`${g.w.name} を買った`, RCOL[g.w.rar]);
      return;
    } else if (g.k === "bless") {
      closeShop();
      log("祝福の巻物を開いた", "#c9a8ff");
      openAltar({ kind: "altar", tier: "normal" });
      return;
    } else {
      const r = enhance(P.w);
      applyWeapon(P.w);
      log(`砥石で ${wname(P.w)}：${r.out.join("・")}`, RCOL[P.w.rar]);
    }
    showShop();
  }
  function genFloor(n) {
    torchOn = false;
    P.ret = 0;
    area = areaOf(n);
    gloom = 0;
    const A = AREAS[area];
    rnd = mulberry((runWeek * 7919 + n * 104729) ^ 0x5eed);
    warns = [];
    bossOn = false;
    boss = null;
    door = null;
    fmod = null;
    altars = [];
    flames = [];
    decoy = null;
    evs = [];
    if (isBoss(n)) return bossGen(n, A);
    fmod = rnd() < 0.4 ? MODS[R(MODS.length)] : null;
    let d = null,
      q = null,
      si = 0,
      sj = 0;
    for (let tries = 0; tries < 30; tries++) {
      map = A.cave ? caveGen() : roomGen();
      const open = [];
      for (let j = 2; j < MH - 2; j++)
        for (let i = 2; i < MW - 2; i++) {
          if (map[j][i]) continue;
          let c = 0;
          for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) c += map[j + y][i + x] === 0 ? 1 : 0;
          if (c === 9) open.push([i, j]);
        }
      if (open.length < 20) continue;
      [si, sj] = pick(open);
      if (A.haz) pools(A.haz, A.haz === 2 ? 6 : 7, si, sj);
      ({ d, q } = bfs(si, sj));
      if (q.length >= 320) break;
    }
    P.x = si * T + 8;
    P.y = sj * T + 8;
    P.kx = P.ky = 0;
    P.vx = P.vy = P.chill = 0;
    ice = A.ice ? iceGen(si, sj) : null;
    let max = 0,
      far = [si, sj];
    for (const [i, j] of q)
      if (map[j][i] === 0 && d[j][i] > max) {
        max = d[j][i];
        far = [i, j];
      }
    stairs = { kind: "stairs", x: far[0] * T + 8, y: far[1] * T + 8 };
    let pb = null,
      pd = 1e9;
    for (const [i, j] of q) {
      if (map[j][i] !== 0 || Math.abs(i - far[0]) + Math.abs(j - far[1]) < 9) continue;
      const v = Math.abs(d[j][i] - max * 0.55);
      if (v < pd) {
        pd = v;
        pb = [i, j];
      }
    }
    pb = pb || [si + 1, sj];
    portal = { kind: "portal", x: pb[0] * T + 8, y: pb[1] * T + 8 };
    const spot = (minD = 0) => {
      for (let k = 0; k < 200; k++) {
        const [i, j] = pick(q);
        if (map[j][i] === 0 && d[j][i] >= minD) return { x: i * T + 8, y: j * T + 8 };
      }
      return { x: P.x, y: P.y };
    };
    torches = [];
    const cand = [];
    for (let j = 1; j < MH - 1; j++)
      for (let i = 1; i < MW - 1; i++)
        if (map[j][i] === 1 && map[j + 1][i] === 0 && d[j + 1][i] >= 0) cand.push([i, j]);
    cand.sort(() => rnd() - 0.5);
    const want = Math.round((3 + Math.floor(q.length / 55)) * (A.lightK || 1));
    for (const [i, j] of cand) {
      if (torches.length >= want) break;
      const x = i * T + 8,
        y = j * T + 9;
      if (torches.some((t) => Math.hypot(t.x - x, t.y - y) < 80)) continue;
      torches.push({ x, y, p: Math.random() * 9 });
    }
    tombs = [];
    decor = [];
    if (n === 1) {
      const p = spot(2);
      tombs.push({
        kind: "tomb",
        x: p.x,
        y: p.y,
        name: "案内人",
        lv: 1,
        msg: "J で攻撃　I で持ち物　M で地図",
        loot: { potion: 1 },
      });
    }
    const mine = save.graves.filter((g) => g.floor === n && g.week === runWeek);
    for (const g of mine) {
      const p = g.x ? { x: g.x, y: g.y } : spot(3);
      tombs.push({
        kind: "tomb",
        x: p.x,
        y: p.y,
        name: "あなた",
        lv: 0,
        msg: g.msg,
        loot: { gold: g.gold, weps: g.weps || [] },
        own: g,
      });
    }
    const fakeN = Math.max(0, Math.min(TOMB_MAX - tombs.length, 2 + n));
    for (let k = 0; k < fakeN; k++) {
      const near = n > 2 && k < 2;
      let p = spot(3);
      if (near) {
        const s = { x: stairs.x + R(60) - 30, y: stairs.y + R(40) - 20 };
        if (tileAt(s.x, s.y) === 0) p = s;
      }
      const r = rnd(),
        gone = rnd() < 0.3;
      tombs.push({
        kind: "tomb",
        x: p.x,
        y: p.y,
        old: true,
        msg: fakeMsg(),
        taken: gone,
        loot:
          r < 0.2
            ? { weapon: makeWeapon(n, rollRar(n)) }
            : r < 0.6
              ? { gold: Math.round(gf(n) * (6 + R(12))) }
              : r < 0.82
                ? { potion: 1 }
                : {},
      });
    }
    const centers = [{ x: stairs.x, y: stairs.y }, spot(6), ...(rnd() < 0.5 ? [spot(6)] : [])];
    for (const c of centers) {
      const cnt = 4 + R(4) + n;
      for (let k = 0; k < cnt * 3 && cnt > 0; k++) {
        const x = c.x + R(64) - 32,
          y = c.y + R(48) - 24;
        if (tileAt(x, y) !== 0 || Math.hypot(x - stairs.x, y - stairs.y) < 12) continue;
        if (decor.some((o) => Math.hypot(o.x - x, o.y - y) < 7)) continue;
        decor.push({ x, y });
        if (decor.length >= 60) break;
      }
    }
    rnd = Math.random;
    placeOthers(n);
    const pool = area === 0 && n < 3 ? A.early : A.pool;
    foes = [];
    for (let k = 0, c = Math.min(26, 5 + Math.floor(n * 1.5)); k < c; k++) {
      const p = spot(9);
      foes.push(mkFoe(pick(pool), p.x, p.y, n));
    }
    if (fmod && fmod.k === "fast") for (const f of foes) f.spd *= 1.3;
    // エリートは地下2階から。1体目は55%、地下6階からは35%でもう1体
    if (n >= 2) {
      const cand = foes.filter((f) => !f.b.small && !f.b.lurk);
      let ne = (Math.random() < 0.55 ? 1 : 0) + (n >= 6 && Math.random() < 0.35 ? 1 : 0);
      for (; ne > 0 && cand.length; ne--) makeElite(cand.splice(R(cand.length), 1)[0], n);
    }
    coins = [];
    for (let k = 0; k < 3 + R(3); k++) {
      const p = spot(5);
      for (let c = 0; c < 3; c++)
        coins.push({
          x: p.x + R(9) - 4,
          y: p.y + R(9) - 4,
          v: Math.max(1, Math.round(gf(n) * (1 + R(3)))) * (fmod && fmod.k === "gold" ? 2 : 1),
          vx: 0,
          vy: 0,
          t: Math.random() * 6,
        });
    }
    chests = [];
    for (
      let k = 0;
      k < 1 + (R(3) === 0 ? 1 : 0) + (fmod && fmod.k === "chest" ? 2 : 0) + (has("takara") ? 1 : 0);
      k++
    ) {
      const p = spot(10);
      chests.push({ kind: "chest", x: p.x, y: p.y, open: false });
    }
    // 祭壇は1つの階に1つまで。潜り始めた階は必ず（すぐ近くに）、ほかの階は30%（地下3階からは、そのうち4分の1が代償の祭壇）。
    // 授かれる祝福が残っていなければ置かない
    if (firstAltar) {
      firstAltar = false;
      altars.push({ kind: "altar", tier: "normal", ...nearSpot(P.x, P.y, 18) });
    } else if (blessLeft() && Math.random() < 0.3)
      altars.push({ kind: "altar", tier: n >= 3 && Math.random() < 0.25 ? "curse" : "normal", ...spot(8) });
    if (n >= 2 && Math.random() < 0.5) evs.push({ kind: "ev", t: rollEv(n), ...spot(8) });
    items = [];
    shots = [];
    eshots = [];
    bolts = [];
    seen = Array.from({ length: MH }, () => Array(MW).fill(0));
    parts = [];
    nums = [];
    slash = null;
    sparks = [];
    rings = [];
    nocks = [];
    P.pend = null;
    cam.x = P.x - VW / 2;
    cam.y = P.y - VH / 2;
  }

  /* ---------- combat ---------- */
  function log(t, c) {
    const ul = $("#log"),
      li = document.createElement("li");
    li.textContent = t;
    if (c) li.style.color = c;
    ul.prepend(li);
    while (ul.children.length > 5) ul.lastChild.remove();
    setTimeout(() => {
      li.style.opacity = 0;
      setTimeout(() => li.remove(), 700);
    }, 3600);
  }
  function banner(t, sub) {
    bannerAt = time;
    const b = $("#banner");
    b.innerHTML = t + (sub ? `<small>${sub}</small>` : "");
    b.classList.remove("show");
    void b.offsetWidth;
    b.classList.add("show");
  }
  function burst(x, y, col, n = 10, sp = 70) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        s = sp * (0.3 + Math.random());
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, l: 0.4 + Math.random() * 0.4, c: col, g: 120 });
    }
  }
  // 縦の成分が大きいときだけ上下の絵にする
  // 攻撃の絵の長さ（秒）。弓は NOCK_T 秒引いてから放つ
  const ATK_T = { sword: 0.2, spear: 0.16, bow: 0.22 },
    NOCK_T = 0.07;
  const faceDir = (x, y) => (Math.abs(y) > Math.abs(x) * 1.2 ? (y > 0 ? "d" : "u") : "s");
  function attack(dx, dy) {
    if (P.atkCd > 0 || mode !== "play") return;
    const l = Math.hypot(dx, dy) || 1;
    dx /= l;
    dy /= l;
    P.dx = dx;
    P.dy = dy;
    if (Math.abs(dx) > 0.2) P.face = dx > 0 ? 1 : -1;
    P.dir = faceDir(dx, dy);
    P.atkCd = ST.cd / (has("kyousen") && P.hp <= 2 ? 1.4 : 1) / (P.haste > 0 ? 1.5 : 1);
    strike(dx, dy, 1, true);
    if (ST.skill === "double") P.pend = { t: 0.13, dx, dy };
  }
  function strike(dx, dy, mult, primary) {
    const type = ST.type;
    swing = -swing;
    slash = { t: ATK_T[type], a: Math.atan2(dy, dx), type, sw: swing };
    const gm = ST.skill === "grave" && tombs.some((t) => Math.hypot(t.x - P.x, t.y - P.y) < 70) ? 1.6 : 1;
    if (type === "bow") {
      // 弦を引く間（NOCK_T 秒）をおいてから矢を放つ。連射の間隔は変わらない
      nocks.push({ t: NOCK_T, dx, dy, m: mult * gm });
      if (has("sanbon"))
        for (const a of [-0.22, 0.22]) {
          const c = Math.cos(a),
            s = Math.sin(a);
          nocks.push({ t: NOCK_T, dx: dx * c - dy * s, dy: dx * s + dy * c, m: mult * gm * 0.6 });
        }
      sfx(300, 0.05, "triangle", 0.015, 200);
      return;
    }
    if (type === "sword" && has("zangeki"))
      shots.push({
        x: P.x,
        y: P.y - 4,
        vx: dx * 190,
        vy: dy * 190,
        l: 0.32,
        m: mult * gm * 0.45,
        pierce: true,
        hit: [],
        wave: 1,
      });
    const reach = has("nagayari") ? 62 : 44;
    if (has("nagayari")) mult *= 1.15;
    sfx(type === "spear" ? 420 : 620, 0.06, "square", 0.025, -380);
    let hit = false;
    for (const e of foes) {
      if (e.dead) continue;
      const vx = e.x - P.x,
        vy = e.y - P.y,
        d = Math.hypot(vx, vy) || 1;
      const ok =
        type === "spear"
          ? (() => {
              const along = vx * dx + vy * dy,
                perp = Math.abs(vx * dy - vy * dx);
              return along > -4 && along < reach && perp < 9 + e.r;
            })()
          : d < 22 + e.r && (d < 11 || (vx * dx + vy * dy) / d > 0.2);
      if (ok) {
        hit = true;
        deal(e, ST.atk * mult * gm, dx, dy, primary);
      }
    }
    if (hit) {
      hitstop = 0.055;
      shake = Math.max(shake, 3);
      sfx(150, 0.09, "square", 0.05, -70);
    }
  }
  function deal(e, base, dx, dy, proc) {
    let d = base * (1 + ST.slay[e.b.a] / 100) * (1 + (ST.fury * Math.max(0, ST.max - P.hp)) / 100);
    if (e.b.boss) d *= 1 + ST.boss / 100;
    if (ST.first && e.hp >= e.max) d *= 1 + ST.first / 100;
    if (ST.finish && e.hp <= e.max / 4) d *= 1 + ST.finish / 100;
    if (e.burn > 0 && res("fire")) d *= 1.3;
    if (elHas(e, "hard")) d *= 0.8;
    if (
      !elHas(e, "guard") &&
      foes.some((o) => o !== e && elHas(o, "guard") && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) < 50)
    )
      d *= 0.6;
    const crit = Math.random() * 100 < 5 + ST.crit + (res("ice") && (e.slow > 0 || e.frz > 0) ? 25 : 0);
    if (crit) d *= ST.critM;
    d = Math.max(1, Math.round(d));
    if (cheat("oneshot")) d = e.b.boss ? d * 8 : Math.max(d, Math.ceil(e.hp));
    e.hp -= d;
    e.flash = 0.12;
    if (proc) sparks.push({ x: e.x - dx * e.r * 0.7, y: e.y - 4 - dy * e.r * 0.7, t: 0.14 });
    const kb = e.b.boss || elHas(e, "hard") ? 0 : 200 * (1 + ST.knock / 100) * (e.b.big ? 0.3 : 1);
    e.kx = dx * kb;
    e.ky = dy * kb;
    if (e.b.ai !== "slam" && !e.b.boss) e.state = 0;
    e.aware = true;
    nums.push({ x: e.x, y: e.y - 14, t: 0.7, s: String(d), c: crit ? "#ffe14a" : "#fff2c4" });
    burst(e.x, e.y - 4, crit ? "#ffe14a" : "#fff2c4", crit ? 10 : 6, 90);
    if (ST.leech && Math.random() * 100 < ST.leech && P.hp < ST.max) {
      P.hp++;
      nums.push({ x: P.x, y: P.y - 18, t: 0.6, s: "+1", c: "#7be07b" });
    }
    if (elHas(e, "fire") && e.fcd <= 0 && Math.random() < 0.35) {
      e.fcd = 1.2;
      warns.push({ x: e.x, y: e.y, r: 28, t: 0.55, max: 0.55, dmg: 1, c: ELITE.fire.c, fire: 1 });
    }
    if (!proc) return;
    engrProc(e, dx, dy);
    blessProc(e);
    if (ST.skill === "fire") ignite(e, 2);
    if (ST.skill === "chain") {
      foes
        .filter((o) => o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) < 60)
        .sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))
        .slice(0, 2)
        .forEach((o) => {
          bolts.push({ x1: e.x, y1: e.y - 4, x2: o.x, y2: o.y - 4, t: 0.18 });
          deal(o, ST.atk * 0.5, 0, 0, false);
        });
      sfx(1400, 0.1, "sawtooth", 0.02, -1000);
    }
  }
  const chance = (v) => v > 0 && Math.random() * 100 < v;
  // 攻撃が当たったときの刻印の効果
  function engrProc(e, dx, dy) {
    if (chance(ST.poison)) {
      e.poison = 3;
      e.pt = 0.5;
      e.pd = Math.max(1, Math.round(ST.atk * 0.2));
    }
    if (chance(ST.slow)) e.slow = 2;
    if (chance(ST.weak)) e.weak = 3;
    if (!e.b.boss && chance(ST.stun)) {
      e.stun = 1;
      nums.push({ x: e.x, y: e.y - 20, t: 0.5, s: "+", c: "#ffe14a" });
    }
    if (chance(ST.follow))
      setTimeout(() => {
        if (e.dead || e.hp <= 0 || mode !== "play") return;
        sparks.push({ x: e.x + R(7) - 3, y: e.y - 6, t: 0.14 });
        deal(e, ST.atk * 0.6, dx, dy, false);
        sfx(700, 0.05, "square", 0.03, -300);
        reap();
      }, 110);
    if (chance(ST.thunder)) {
      const o = foes
        .filter((f) => !f.dead && f.hp > 0 && Math.hypot(f.x - P.x, f.y - P.y) < 90)
        .sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0];
      if (o) zap(o, 1.2, null);
    }
  }
  // 燃やす（残り火・火種・延焼・炎の足跡）。業火で時間とダメージが増える
  function ignite(e, t) {
    const g = has("gouka");
    e.burn = Math.max(e.burn || 0, t + (g ? 2 : 0));
    if (!(e.bt > 0)) e.bt = 0.5;
    e.bd = Math.max(1, Math.round(ST.atk * 0.25 * (g ? 2 : 1)));
  }
  // 凍らせる。ふつうの敵は止まり、ボスは遅くなるだけ
  function freeze(e, t) {
    e.frz = Math.max(e.frz || 0, t);
    if (e.b.boss) e.slow = Math.max(e.slow || 0, t);
    else e.stun = Math.max(e.stun || 0, t);
  }
  // 雷（落雷の刻印・帯電・静電気）。from が null なら空から落ちる。枝分かれでもう1体へ、雷の共鳴で気絶
  function zap(e, mult, from) {
    const hit = (o, m, fx, fy) => {
      bolts.push({ x1: fx, y1: fy, x2: o.x, y2: o.y - 4, t: 0.22, c: "#fff6a8" });
      burst(o.x, o.y - 2, "#fff6a8", 8, 80);
      deal(o, ST.atk * m, 0, 0, false);
      if (res("thunder") && !o.b.boss) o.stun = Math.max(o.stun || 0, 0.3);
    };
    hit(e, mult, from ? from.x : e.x + R(9) - 4, from ? from.y : e.y - 70);
    if (has("edawakare")) {
      const o = foes
        .filter((f) => f !== e && !f.dead && f.hp > 0 && Math.hypot(f.x - e.x, f.y - e.y) < 60)
        .sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0];
      if (o) hit(o, 0.6, e.x, e.y - 4);
    }
    sfx(1600, 0.14, "sawtooth", 0.03, -1400);
  }
  // 攻撃が当たったときの祝福の効果
  function blessProc(e) {
    if (has("hidane") && chance(15)) ignite(e, 2);
    if (has("saihyou") && e.frz > 0) {
      e.frz = 0;
      if (!e.b.boss) e.stun = 0;
      burst(e.x, e.y - 6, "#d8f4ff", 18, 120);
      sfx(1800, 0.12, "square", 0.04, -1200);
      // ボスは凍らず遅くなるだけなので、何度でも砕ける。ボスには半分（攻撃力の150%）
      deal(e, ST.atk * (e.b.boss ? 1.5 : 3), 0, 0, false);
    } else if (has("shimo") && chance(20)) {
      if (e.slow > 0) freeze(e, 1);
      e.slow = Math.max(e.slow || 0, 2);
    }
    if (has("taiden") && ++P.hits % 5 === 0) {
      const o = foes
        .filter((f) => !f.dead && f.hp > 0 && Math.hypot(f.x - P.x, f.y - P.y) < 90)
        .sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0];
      if (o) zap(o, 1, null);
    }
  }
  // 敵の攻撃力。弱体の刻印がかかっている間は1下がる（最低1）
  const edmg = (e) => (e.weak > 0 ? Math.max(1, e.dmg - 1) : e.dmg);
  function reap() {
    for (const e of foes)
      if (e.hp <= 0 && !e.dead) {
        e.dead = true;
        kill(e);
      }
    foes = foes.filter((e) => !e.dead);
  }
  function kill(e) {
    if (e.burn > 0 && has("enshou"))
      for (const o of foes)
        if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) < 36) {
          ignite(o, 2);
          burst(o.x, o.y - 4, "#ff8a3a", 6, 60);
        }
    if (ST.kheal && Math.random() * 100 < ST.kheal && P.hp < ST.max) {
      P.hp++;
      nums.push({ x: P.x, y: P.y - 18, t: 0.6, s: "+1", c: "#7be07b" });
    }
    if (chance(ST.burst) && !e.b.boss) {
      burst(e.x, e.y - 4, "#ff9a3a", 18, 130);
      rings.push({ x: e.x, y: e.y, t: 0, T: 0.35, r: 30, c: "#ff9a3a" });
      sfx(120, 0.2, "sawtooth", 0.05, -60);
      for (const o of foes)
        if (o !== e && !o.dead && o.hp > 0 && Math.hypot(o.x - e.x, o.y - e.y) < 32) deal(o, ST.atk * 0.8, 0, 0, false);
    }
    if (e.b.boss) return bossDown(e);
    burst(e.x, e.y - 4, e.b.c, 16, 110);
    sfx(90, 0.18, "sawtooth", 0.04, -50);
    const c = Math.min(5, 2 + R(3));
    for (let i = 0; i < c; i++) {
      const a = Math.random() * 6.28;
      coins.push({
        x: e.x,
        y: e.y,
        v: Math.max(1, Math.round(e.gold / c)),
        vx: Math.cos(a) * 70,
        vy: Math.sin(a) * 70,
        t: 0,
      });
    }
    if (e.elite) {
      // エリート: 希少以上の武器が必ず出る。4分の1で祭壇
      dropWeapon(e.x, e.y, makeWeapon(floor, Math.max(2, rollRar(floor, 1))));
      burst(e.x, e.y - 6, elC(e), 24, 140);
      rings.push({ x: e.x, y: e.y, t: 0, T: 0.5, r: 30, c: elC(e) });
      log(`エリート「${e.ename}」を倒した`, elC(e));
      // 祭壇はその階にまだなく、授かれる祝福が残っているときだけ
      if (Math.random() < 0.25 && !altars.length && blessLeft())
        altars.push({ kind: "altar", tier: "normal", ...nearSpot(e.x, e.y, 16) });
      if (elHas(e, "bomb")) warns.push({ x: e.x, y: e.y, r: 34, t: 0.8, max: 0.8, dmg: 2, c: ELITE.bomb.c, fire: 1 });
    } else if (Math.random() < (e.b.big ? 0.16 : 0.06)) dropWeapon(e.x, e.y, makeWeapon(floor, rollRar(floor)));
    if (e.b.split)
      for (let k = 0; k < 2; k++) {
        const m = mkFoe("mini", e.x + (k ? 6 : -6), e.y, floor);
        m.aware = true;
        m.kx = (k ? 1 : -1) * 120;
        foes.push(m);
      }
  }
  function dropWeapon(x, y, w) {
    const a = Math.random() * 6.28;
    items.push({ x, y, w, vx: Math.cos(a) * 35, vy: Math.sin(a) * 35, t: 0 });
    if (w.rar >= 4) legendFx(x, y, w);
    else if (w.rar === 3) {
      // 秘宝: 澄んだ音を2つ重ね、紫の輪を広げる
      sfx(1100, 0.3, "triangle", 0.045, 500);
      setTimeout(() => sfx(1650, 0.35, "triangle", 0.035, 300), 110);
      rings.push({ x, y, t: 0, T: 0.7, r: 30, c: RCOL[3] });
      burst(x, y - 6, RCOL[3], 14, 90);
    } else if (w.rar >= 2) sfx(700 + w.rar * 200, 0.3, "triangle", 0.04, 600);
  }
  // 伝説の武器が出た瞬間。時間を一瞬止め、画面を金色に光らせ、光の輪を3つ広げて、ファンファーレと帯で知らせる
  function legendFx(x, y, w) {
    hitstop = Math.max(hitstop, 0.3);
    shake = Math.max(shake, 8);
    glowT = 1;
    for (let i = 0; i < 3; i++)
      rings.push({ x, y, t: -i * 0.18, T: 0.9, r: 46 + i * 14, c: i % 2 ? "#fff2c4" : RCOL[4] });
    burst(x, y - 6, RCOL[4], 30, 160);
    burst(x, y - 6, "#fff2c4", 16, 110);
    sfx(98, 0.9, "sawtooth", 0.04, 30);
    [523, 659, 784, 1047, 1319].forEach((f, i) =>
      setTimeout(() => sfx(f, i === 4 ? 0.5 : 0.16, "triangle", 0.05), 120 + i * 85),
    );
    log(`伝説の武器「${w.name}」が現れた`, RCOL[4]);
    const say = () => banner(`<span style="color:${RCOL[4]}">伝説の武器が現れた</span>`, w.name);
    if (time - bannerAt < 1.8) setTimeout(say, 1800);
    else say();
  }
  // 確認用モードのチート。確認用モードが ON のときだけ効く
  const CHEATS = [
    ["god", "無敵", "当たっても減らない。受けるはずだったダメージを灰色で出す", "無敵"],
    ["oneshot", "一撃で倒す", "ふつうの敵は1撃。ボスはダメージ8倍", "一撃"],
    ["speed", "移動が2倍", "", "2倍速"],
    [
      "fullmap",
      "地図をすべて見る",
      "M で開く大きな地図に、歩いていない所と敵も出す（常に出す地図は探索した所だけのまま）",
      "地図",
    ],
    [
      "keys",
      "確認用のキー",
      "N ですぐ下の階へ・G で無敵の切り替え・L で伝説の武器を落とす・H で近くに敵を出す・B で近くに祭壇を出す・U で近くにエリートを出す・V で近くに部屋の出来事を出す・Y で持ち帰る金 +500",
      "キー",
    ],
    ["info", "敵の情報を出す", "敵の上に体力・攻撃力・次の攻撃までの秒数を出す", "情報"],
    ["slow", "ゆっくり（0.5倍）", "敵の攻撃の速さを見るため。全体の時間がゆっくりになる", "ゆっくり"],
  ];
  const DEFAULT_CHEATS = { god: true, oneshot: true, speed: true, fullmap: true, keys: true, info: false, slow: false };
  const cheat = (k) => !!(save.debug && save.cheats && save.cheats[k]);
  const god = () => cheat("god");
  function hurt(dmg, ux, uy) {
    if (bossRec && bossOn) bossRec.hurt += ST.guard && dmg >= 2 ? dmg - 1 : dmg;
    if (P.ret > 0) {
      // 帰還の札は攻撃を受けると止まる（札は戻らない）
      P.ret = 0;
      log("帰還が止まった", "#ff6b6b");
    }
    if (ST.guard && dmg >= 2) dmg -= 1;
    if (chance(ST.ward)) {
      // 守護の刻印: ダメージを受けず、短い無敵だけ付く
      P.inv = 0.5;
      rings.push({ x: P.x, y: P.y, t: 0, T: 0.35, r: 16, c: "#8fe0c8" });
      sfx(1200, 0.1, "triangle", 0.04, 400);
      return;
    }
    if (has("yoroi")) {
      rings.push({ x: P.x, y: P.y, t: 0, T: 0.4, r: 40, c: "#9fd8ff" });
      for (const o of foes) if (!o.dead && Math.hypot(o.x - P.x, o.y - P.y) < 40) freeze(o, 1);
    }
    if (god()) {
      // 無敵でも、受けるはずだったダメージを灰色で出す（敵の攻撃力を確かめるため）
      P.inv = 0.3;
      nums.push({ x: P.x, y: P.y - 16, t: 0.6, s: String(dmg), c: "#9a9aa8" });
      return;
    }
    // 満タンからの一撃では倒れない（最後の1つは残る）
    const full = P.hp >= ST.max;
    P.hp -= dmg;
    if (full && P.hp <= 0) P.hp = 1;
    if (P.hp <= 0 && has("fukutsu") && !P.fuku) {
      // 不屈: 1回だけハート1で耐える
      P.fuku = true;
      P.hp = 1;
      P.inv = 2;
      glowT = 0.6;
      rings.push({ x: P.x, y: P.y, t: 0, T: 0.6, r: 34, c: "#ff5f6f" });
      banner("不屈", "ハート1で踏みとどまった");
      log("祝福「不屈」でハート1で耐えた", "#ff5f6f");
      sfx(160, 0.5, "sawtooth", 0.05, 200);
      return;
    }
    P.inv = 1 * (1 + ST.ifr / 100);
    P.kx = ux * 190;
    P.ky = uy * 190;
    shake = 7;
    hurtT = 0.35;
    hitstop = 0.07;
    nums.push({ x: P.x, y: P.y - 16, t: 0.8, s: String(dmg), c: "#ff6b6b" });
    burst(P.x, P.y - 4, "#ff6b6b", 8, 80);
    sfx(110, 0.2, "sawtooth", 0.06, -60);
    tip("dodge");
    if (P.hp <= 0) {
      P.hp = 0;
      die();
    }
  }
  function dash() {
    if (P.dashT > 0 || mode !== "play") return;
    if (P.dashCd > 0) {
      // 二段回避: 間隔の途中でも、もう1回だけ出せる
      if (!(has("nidan") && P.dch > 0)) return;
      P.dch = 0;
    } else P.dch = has("nidan") ? 1 : 0;
    P.zapped = [];
    P.ft = 0;
    if (has("zanzou")) {
      decoy = { x: P.x, y: P.y, t: 1.5, face: P.face, dir: P.dir };
      for (const o of foes) if (!o.b.boss && !o.dead && Math.hypot(o.x - P.x, o.y - P.y) < 90) o.lure = 1.5;
    }
    if (res("wind")) P.haste = 0.5;
    P.dashT = 0.17;
    P.dashCd = 0.75 * (1 - ST.dash / 100);
    sfx(300, 0.08, "triangle", 0.03, 200);
  }
  function potion() {
    if (mode !== "play" || P.pot <= 0 || P.hp >= ST.max) return;
    P.pot--;
    if (bossRec && bossOn) bossRec.pot++;
    const hv = 3 + (has("kusushi") ? 1 : 0);
    P.hp = Math.min(ST.max, P.hp + hv);
    burst(P.x, P.y - 6, "#ff8fb0", 12, 50);
    sfx(520, 0.25, "triangle", 0.05, 400);
    log(`回復薬を飲んだ（体力 +${hv}）`);
  }
  function useTool(k) {
    if (mode !== "play") return;
    const d = TOOLS.find((t) => t.k === k);
    if (!P.tools[k]) {
      log(`${d.name}を持っていない`, "#a397ad");
      return;
    }
    if (k === "map") {
      for (const row of seen) row.fill(1);
      log("地図の巻物を広げた。この階の地図がすべて見える", "#8fd3ff");
      sfx(700, 0.2, "triangle", 0.04, 300);
    } else if (k === "torch") {
      if (torchOn) return log("たいまつはもう灯っている", "#a397ad");
      torchOn = true;
      burst(P.x, P.y - 8, "#ffb347", 12, 40);
      log("たいまつを灯した。この階のあいだ明かりが広がる", "#ffb347");
      sfx(240, 0.3, "sawtooth", 0.03, 120);
    } else {
      if (P.ret > 0) return;
      if (boss && bossOn && !boss.dead) return log("ボスと戦っている間は帰還の札を使えない", "#ff6b6b");
      P.ret = RET_T;
      log("帰還の札を唱えはじめた（攻撃を受けると止まる）", "#8fd3ff");
      sfx(520, 0.4, "sine", 0.04, 300);
    }
    P.tools[k]--;
  }
  function nearest() {
    let best = null,
      bd = 20;
    for (const o of [
      stairs,
      portal,
      ...tombs,
      ...chests.filter((c) => !c.open),
      ...altars.filter((a) => !a.used),
      ...evs.filter((v) => !v.used),
    ]) {
      if (!o) continue;
      const d = Math.hypot(o.x - P.x, o.y - P.y);
      if (d < bd) {
        bd = d;
        best = o;
      }
    }
    return best;
  }
  // ゲームの中の確認（階段を降りる・地上へ戻る）。出している間はゲームを止める。E / Enter ではい、Esc でいいえ
  let askYes = null;
  function ask(q, note, yes) {
    mode = "confirm";
    for (const k in K) K[k] = false;
    askYes = yes;
    const c = $("#confirm");
    c.innerHTML = `<p class="q" id="confirm-q">${q}</p>${note ? `<p class="n">${note}</p>` : ""}<div class="btns"><button type="button" data-c="yes">はい<kbd>E</kbd></button><button type="button" data-c="no">いいえ<kbd>Esc</kbd></button></div>`;
    c.style.display = "block";
    c.querySelector('[data-c="yes"]').focus();
  }
  function answer(ok) {
    if (mode !== "confirm") return;
    const f = askYes;
    askYes = null;
    $("#confirm").style.display = "none";
    mode = "play";
    if (ok && f) f();
  }
  function interact() {
    if (mode !== "play") return;
    const o = nearest();
    if (!o) return;
    if (o.kind === "stairs") {
      if (floor >= MAX_FLOOR) return descend();
      ask(`地下 ${floor + 1} 階へ降りますか？`, "降りると、この階には戻れない", descend);
    } else if (o.kind === "portal")
      ask("地上へ戻りますか？", `今回の分（金 ${P.gold}・武器 ${P.bag.length} 本）を持ち帰って、拠点に戻る`, goHome);
    else if (o.kind === "altar") openAltar(o);
    else if (o.kind === "ev") useEv(o);
    else if (o.kind === "chest") {
      o.open = true;
      sfx(520, 0.12, "square", 0.03, 300);
      burst(o.x, o.y - 6, "#ffd36b", 14, 70);
      const w = makeWeapon(floor, rollRar(floor, 1));
      dropWeapon(o.x, o.y + 4, w);
      for (let c = 0; c < 4; c++) {
        const a = Math.random() * 6.28;
        coins.push({
          x: o.x,
          y: o.y,
          v: Math.max(1, Math.round(gf(floor) * (1 + R(3)))),
          vx: Math.cos(a) * 60,
          vy: Math.sin(a) * 60,
          t: 0,
        });
      }
    } else readTomb(o);
  }
  function descend() {
    if (floor >= MAX_FLOOR) {
      log("この先は準備中", "#ff9a3a");
      return;
    }
    floor++;
    const old = area;
    genFloor(floor);
    if (has("megumi") && P.hp < ST.max) {
      P.hp++;
      log("祝福「階の恵み」で体力 +1", "#7be07b");
    }
    if (areaOf(floor) !== areaOf(floor - 1) && !save.gates.includes(floor)) {
      save.gates.push(floor);
      save.gates.sort((a, b) => a - b);
      setTimeout(() => log(`近道が開いた：次からは地上から地下${floor}階へ行ける`, "#8fd3ff"), 400);
    }
    banner(`地下 ${floor} 階`, area !== old ? AREAS[area].name : fmod ? fmod.t : "");
    if (fmod) log(fmod.t, "#ffb347");
    sfx(200, 0.4, "triangle", 0.05, -120);
    log(`この階には墓標が ${tombs.filter((t) => !t.own).length} 個ある`);
    if (tombs.some((t) => t.own)) log("あなたの墓標がこの階にある", "#ffb347");
    save.deepest = Math.max(save.deepest, floor);
    persist();
  }
  // 確認用: そのエリアを遊ぶときの標準の強さにそろえる。
  // 拠点の強化（体力・攻撃・移動・攻撃の速さ・会心率・会心のダメージ）はすべてそのエリアに入るときの上限。
  // 武器はエリアの真ん中の階で拾う希少の剣を +5 にしたもの（攻撃力 +19%・刻印 攻撃力 +8%・会心率 +5%。強化の平均）、回復薬は3つ。
  // 2026-12-20 に、拠点の強化が4つ増え、エリートから希少以上が必ず出るようになったので、良品の剣から変えた
  function standardGear(f) {
    const ar = areaOf(f),
      cap = 2 + 2 * ar;
    save.hpLv = cap;
    save.atkLv = cap;
    for (const u of UPS) save[u.k] = cap;
    save.potions = 3;
    if (save.store.length < storeMax()) save.store.push(save.equip);
    save.equip = makeWeapon(ar * 10 + 5, 2, "sword");
    save.equip.aff = [];
    save.equip.atk = Math.round(save.equip.atk * 1.19);
    save.equip.lv = 5;
    save.equip.en = [
      { k: "atkP", v: 8 },
      { k: "crit", v: 5 },
    ];
    save.equip.name = `標準の剣（地下${ar * 10 + 1}〜${ar * 10 + 10}階用）`;
  }
  function stockWeapons() {
    const out = [];
    for (const ty of Object.keys(TYPES)) for (let r = 0; r < 4; r++) out.push(makeWeapon(10, r, ty));
    for (const [ty, sk] of [
      ["sword", "fire"],
      ["spear", "chain"],
      ["sword", "double"],
      ["bow", "pierce"],
      ["spear", "grave"],
      ["bow", "fire"],
      ["sword", "chain"],
    ])
      out.push(makeWeapon(10, 4, ty, sk));
    save.store = out;
  }
  /* ---------- 初めての人へのヒント ---------- */
  // その場面に初めて出会ったときに1回だけ、画面の上に短く出す。出したものは保存に残し、二度と出さない。
  // 拠点でのヒント（base）は、拠点の知らせの欄に出す
  const TIPS = {
    move: "<kbd>WASD</kbd>・<kbd>矢印</kbd>で歩く。<kbd>J</kbd>・<kbd>Space</kbd>・クリックで攻撃",
    dodge: "<kbd>Shift</kbd>・<kbd>K</kbd>で回避。回避している間は攻撃を受けない",
    potion: "<kbd>Q</kbd>で回復薬を飲む（ハートが戻る）",
    tomb: "墓標は、ほかの冒険者が倒れた跡。青く光るものには遺品が残っていて、<kbd>E</kbd>で拾える",
    portal: "帰還の輪から地上へ帰ると、拾った金と武器が自分の物になる。倒れると墓標に残る",
    stairs: "深く潜るほど、金も武器も良くなる。そのぶん敵も強い。帰るか進むかは自分で決める",
    base: "持ち帰った金は「強化・道具」タブで使える。体力や攻撃を上げると、もっと深く潜れる",
  };
  let tipQ = [],
    tipTimer = 0;
  function tip(k) {
    if (save.tips.includes(k) || tipQ.includes(k)) return;
    save.tips.push(k);
    persist();
    if (k === "base") {
      homeNote = homeNote ? `${homeNote}<br>ヒント：${TIPS.base}` : `ヒント：${TIPS.base}`;
      return;
    }
    tipQ.push(k);
    if (tipTimer <= 0) nextTip();
  }
  function nextTip() {
    const el = $("#tip"),
      k = tipQ.shift();
    if (!k) {
      el.style.display = "none";
      tipTimer = 0;
      return;
    }
    el.innerHTML = `<b>ヒント</b>${TIPS[k]}`;
    el.style.display = "block";
    tipTimer = k === "move" ? 7 : 6;
  }
  let cardTimer = 0;
  function showCard(html, sec = 4.5) {
    const c = $("#card");
    c.innerHTML = html;
    c.style.display = "block";
    cardTimer = sec;
  }
  // 遺品の金と武器を手に入れる。手に入れた物の説明を返す
  function gainLoot(L, got) {
    if (L.gold) {
      const g = L.gold * (has("hakaasari") ? 2 : 1);
      P.gold += g;
      got.push(`金 ${g}`);
    }
    if (L.weapon) {
      P.bag.push(L.weapon);
      got.push(`<span style="color:${RCOL[L.weapon.rar]}">${L.weapon.name}</span>`);
    }
    if (L.weps && L.weps.length) {
      P.bag.push(...L.weps);
      got.push(`武器 ${L.weps.length} 本`);
    }
    return got;
  }
  function readTomb(t) {
    t.read = true;
    const where = `地下${floor}階`;
    const who = t.own
      ? `あなたの墓標・${where}`
      : t.real
        ? `${esc(t.name)} の墓標・${where}`
        : t.old
          ? `昔の冒険者の墓標・${where}`
          : `${esc(t.name)}・${where}`;
    const card = (lt) =>
      showCard(`<div class="who">${who}</div><div class="msg">「${esc(t.msg)}」</div><div class="loot">${lt}</div>`);
    // サーバーにある墓標（ほかの人の墓標・送れた自分の墓標）は、サーバーで早い者勝ちを確かめてから拾う
    const sid = t.real ? t.sid : t.own && t.own.sid;
    if (sid && !t.taken) {
      if (t.busy) return card("拾っている…");
      if (!net) return card("通信できない。あとでもう一度調べて");
      t.busy = true;
      card("拾っている…");
      net.take(sid, save.pid).then(
        (r) => {
          t.busy = false;
          t.taken = true;
          const got = gainLoot({ gold: r.gold, weps: r.weapons }, []);
          if (got.length) sfx(880, 0.12, "square", 0.03, 300);
          if (t.own) {
            save.graves = save.graves.filter((g) => g !== t.own);
            persist();
          }
          card(
            (got.length ? `遺品：${got.join("、")} を拾った` : "遺品は何もなかった") +
              (t.own ? "（自分の落とし物を取り戻した）" : ""),
          );
        },
        (e) => {
          t.busy = false;
          if (e && (e.status === 409 || e.status === 404)) {
            t.taken = true;
            if (t.own) {
              save.graves = save.graves.filter((g) => g !== t.own);
              persist();
            }
            return card(e.status === 409 ? esc(e.message) : "遺品はもう残っていない");
          }
          card("うまく拾えなかった。もう一度調べて");
        },
      );
      return;
    }
    let lt = t.real
      ? t.takenBy
        ? `遺品は <em>${esc(t.takenBy)}</em> さんが拾っていった`
        : "遺品は何もなかった"
      : "遺品はもう拾われている";
    if (!t.taken) {
      t.taken = true;
      const L = t.loot || {};
      const got = gainLoot(L, []);
      // 回復薬がいっぱいなら、回復薬だけ墓標に残す（あとで減ってから拾える）
      let left = 0;
      if (L.potion && P.pot >= POT_MAX) {
        left = L.potion;
        got.push(`回復薬は持てる数（${POT_MAX}）がいっぱいで、墓標に残した`);
      } else if (L.potion) {
        P.pot += L.potion;
        got.push("回復薬");
      }
      lt = got.length ? `遺品：${got.join("、")} を拾った` : "遺品は何もなかった";
      if (left) {
        t.loot = { potion: left };
        t.taken = false;
        lt = got.length > 1 ? `遺品：${got.slice(0, -1).join("、")} を拾った。${got.at(-1)}` : got[0];
      }
      if (got.length) sfx(880, 0.12, "square", 0.03, 300);
      if (t.own) {
        save.graves = save.graves.filter((g) => g !== t.own);
        persist();
        lt += "（自分の落とし物を取り戻した）";
      }
    }
    card(lt);
  }
  function pickItem(it) {
    P.bag.push(it.w);
    const w = it.w;
    sfx(1000, 0.08, "square", 0.03, 500);
    log(`${RAR[w.rar]}の ${w.name} を拾った`, RCOL[w.rar]);
    if (w.rar >= 3) {
      rings.push({ x: P.x, y: P.y, t: 0, T: 0.5, r: 22, c: RCOL[w.rar] });
      burst(P.x, P.y - 8, RCOL[w.rar], w.rar >= 4 ? 26 : 12, 100);
      if (w.rar >= 4) [784, 1047, 1568].forEach((f, i) => setTimeout(() => sfx(f, 0.14, "triangle", 0.045), i * 70));
    }
    showCard(
      `${wcard(w, P.w)}<div class="hint">I で持ち物を開くと装備できる。持ち帰るまでは、倒れると墓標に残る</div>`,
      w.rar >= 4 ? 7 : w.rar >= 2 ? 5 : 3,
    );
  }

  /* ---------- screens ---------- */
  const ov = $("#ov"),
    panel = $("#panel");
  // 強化の上限: 初めは2段、エリアのボスを1体倒すごとに +2段（5エリアで12段）
  const cleared = () => Math.max(save.cleared || 0, ...save.gates.map((g) => Math.floor((g - 1) / 10)));
  const upCap = () => 2 + 2 * cleared();
  // 拠点の強化（体力・攻撃のほか）。上限は体力・攻撃と同じ upCap
  const UPS = [
    { k: "moveLv", t: "移動の速さ", step: 3, c0: 30, ci: 40, cur: (n) => `+${n * 3}%` },
    { k: "spdLv", t: "攻撃の速さ", step: 3, c0: 40, ci: 50, cur: (n) => `+${n * 3}%` },
    { k: "critLv", t: "会心率", step: 2, c0: 40, ci: 50, cur: (n) => `${5 + n * 2}%` },
    { k: "critDLv", t: "会心のダメージ", step: 10, c0: 40, ci: 50, cur: (n) => `${200 + n * 10}%` },
  ];
  const upCost = (u) => u.c0 + (save[u.k] || 0) * u.ci;
  const costHp = () => 30 + save.hpLv * 40,
    costAtk = () => 40 + save.atkLv * 60,
    COST_POT = 25,
    STORE_BASE = 30;
  // 倉庫を広げる。1段ごとに +10本、3段まで（30→60本）。値段は段ごとに上がる
  const STORE_UP = [150, 300, 600],
    storeMax = () => STORE_BASE + 10 * Math.min(STORE_UP.length, save.storeLv || 0);
  // 鍛冶屋の引き直し。値段はレア度で決まり、同じ武器を引き直すたびに半分ずつ上がる（w.rr が回数）
  const FORGE_BASE = [0, 60, 120, 200, 300];
  const forgeCost = (w) => Math.round(FORGE_BASE[w.rar] * (1 + 0.5 * (w.rr || 0)));
  // 引き直した結果。新しいほうにするか、今のままにするかを選ぶまで持っておく
  let forge = null;
  const baseW = (id) => (save.equip.id === id ? save.equip : save.store.find((w) => w.id === id));
  // 強化した結果。同じ武器のカードの下に出す
  let enhRes = null;
  const enhBtn = (w) =>
    (w.lv || 0) < ENH_MAX
      ? `<button class="act2" data-a="enh" data-id="${w.id}" ${save.bank < enhCost(w) ? "disabled" : ""}><b>強化する</b><small>+${w.lv || 0} → +${(w.lv || 0) + 1}・金 ${enhCost(w)}</small></button>`
      : '<span class="capped act2">強化は最大（+10）</span>';
  const enhView = (w) =>
    enhRes && enhRes.id === w.id
      ? `<div class="enhres ${enhRes.great ? "great" : enhRes.mile ? "mile" : ""}" role="status"><b>${enhRes.great ? "大成功！ " : enhRes.mile ? "節目の強化！ " : ""}+${enhRes.lv}</b>${enhRes.out.map((t) => `<span>${t}</span>`).join("")}</div>`
      : "";
  const forgeBtn = (w) =>
    w.aff.length && !forge
      ? `<button class="act2" data-a="forge" data-id="${w.id}" ${save.bank < forgeCost(w) ? "disabled" : ""}><b>鍛冶屋で引き直す</b><small>付加効果・金 ${forgeCost(w)}</small></button>`
      : "";
  function forgePanel() {
    const w = forge && baseW(forge.id);
    if (!w) return "";
    const ul = (aff) => `<ul>${aff.map((f) => `<li>${affText(f)}</li>`).join("")}</ul>`;
    return `<div class="forge"><h3>鍛冶屋：<span style="color:${RCOL[w.rar]}">${wname(w)}</span></h3>
    <div class="fcols"><div><b>今の付加効果</b>${ul(w.aff)}</div><div><b>引き直した付加効果</b>${ul(forge.aff)}</div></div>
    <div class="btns"><button data-a="fpick" data-v="new">引き直したほうにする</button><button data-a="fpick" data-v="old">今のままにする</button></div>
    <p class="capnote">どちらを選んでも、払った金は戻らない。次に引き直すと金 ${forgeCost(w)}</p></div>`;
  }
  // 持ち込みの道具。合わせて TOOL_MAX 個まで。生きて帰れば使わなかった分は拠点に戻り、倒れると失う
  const TOOLS = [
    { k: "map", key: "1", name: "地図の巻物", short: "地図", cost: 40, desc: "この階の地図がすべて見える" },
    { k: "torch", key: "2", name: "たいまつ", short: "灯", cost: 30, desc: "この階のあいだ、明かりが広がる（+30%）" },
    {
      k: "ret",
      key: "3",
      name: "帰還の札",
      short: "札",
      cost: 80,
      desc: "2秒唱えると、拾った物を持って地上へ戻る。攻撃を受けると止まる。ボスと戦っている間は使えない",
    },
  ];
  const TOOL_MAX = 3,
    RET_T = 2;
  const toolCount = (t) => TOOLS.reduce((n, d) => n + (t[d.k] || 0), 0);
  const wrow = (w, sel, act) =>
    `<button class="wrow ${sel ? "sel" : ""}" data-a="${act}" data-id="${w.id}" style="border-left-color:${RCOL[w.rar]}"><img src="${wicon(w)}" alt="" width="32" height="32"><span style="color:${RCOL[w.rar]}">${wname(w)}</span><small>攻${w.atk}</small></button>`;
  // まとめて売るときの一覧の行。押すたびに選ぶ・外す
  const sellRow = (w) =>
    `<button class="wrow ${sellIds.has(w.id) ? "sel" : ""}" data-a="spick" data-id="${w.id}" aria-pressed="${sellIds.has(w.id)}" style="border-left-color:${RCOL[w.rar]}"><span class="chk" aria-hidden="true">${sellIds.has(w.id) ? "■" : "□"}</span><img src="${wicon(w)}" alt="" width="32" height="32"><span style="color:${RCOL[w.rar]}">${wname(w)}</span><small>攻${w.atk}・金${w.value}</small></button>`;
  // まとめて売るときの右の欄: 選んだ本数と合計、レア度ごとにまとめて選ぶボタン、売る（確認つき）
  function sellPanel() {
    const picked = save.store.filter((w) => sellIds.has(w.id)),
      sum = picked.reduce((a, w) => a + w.value, 0),
      // まとめて選ぶのは、強化していない武器だけ（強化した武器をうっかり売らないように）
      rars = RAR.map((n, r) => ({ n, r, ws: save.store.filter((w) => w.rar === r && !(w.lv > 0)) })).filter(
        (x) => x.ws.length,
      );
    return `<h3 style="margin-top:0">まとめて売る</h3>
    <p>左の一覧で売る武器を押して選ぶ。もう一度押すと外れる。</p>
    <div class="row"><span>選んだ武器</span><span><b>${picked.length}</b> 本・合計 金 <b style="color:var(--fire)">${sum}</b></span></div>
    ${
      rars.length
        ? `<h3>まとめて選ぶ<small>（強化していない武器だけ）</small></h3><div class="btns">${rars
            .map(
              (x) =>
                `<button data-a="srar" data-r="${x.r}" style="color:${RCOL[x.r]}">${x.n}を全部（${x.ws.length}）</button>`,
            )
            .join("")}</div>`
        : ""
    }
    <div class="btns"><button data-a="snone" ${picked.length ? "" : "disabled"}>選んだのを全部外す</button></div>
    ${
      sellAsk && picked.length
        ? `<div class="sellask" role="alertdialog" aria-label="売る前の確認"><p>${picked.length} 本を売って、金 ${sum} を受け取る。売った武器は戻らない。</p>
      <div class="wacts"><button class="act2" data-a="sdo"><b>売る</b></button><button class="act2" data-a="sno"><b>やめる</b></button></div></div>`
        : `<div class="wacts"><button class="act2" data-a="sask" ${picked.length ? "" : "disabled"}><b>${picked.length ? `${picked.length} 本を売る` : "売る武器を選ぶ"}</b><small>${picked.length ? `金 ${sum}` : "左の一覧から"}</small></button></div>`
    }`;
  }
  // 週が変わったら、拾われなかった自分の墓標から、武器は全部・金は半分を倉庫に戻す。
  // サーバーに送れた墓標は、サーバーで「まだ拾われていなければ自分の物にする」を通してから戻す（ほかの人が拾っていれば戻らない）
  const backing = new Set();
  function rollover() {
    const now = weekNow();
    for (const g of save.graves.filter((g) => (g.week ?? -1) < now)) {
      if (!g.sid) returnGrave(g);
      else if (net && !backing.has(g)) {
        backing.add(g);
        net
          .take(g.sid, save.pid)
          .then(
            () => returnGrave(g),
            (e) => {
              if (!e || (e.status !== 409 && e.status !== 404)) return;
              save.graves = save.graves.filter((x) => x !== g);
              persist();
              addNote(`地下${g.floor}階のあなたの遺品は、ほかの冒険者が拾っていった。`);
            },
          )
          .finally(() => backing.delete(g));
      }
    }
  }
  function returnGrave(g) {
    if (!save.graves.includes(g)) return;
    let sold = 0;
    const gd = Math.floor((g.gold || 0) / 2);
    for (const w of g.weps || []) {
      if (save.store.length < storeMax()) save.store.push(w);
      else {
        save.bank += w.value;
        sold++;
      }
    }
    save.bank += gd;
    save.graves = save.graves.filter((x) => x !== g);
    persist();
    const t = `深淵が作り直され、拾われなかったあなたの墓標（地下${g.floor}階）から 武器 ${(g.weps || []).length} 本と金 ${gd}（半分）が戻ってきた。${sold ? `倉庫がいっぱいで ${sold} 本を売った。` : ""}`;
    if (mode === "base") addNote(t);
    else homeNote = homeNote ? `${homeNote}<br>${t}` : t;
  }
  // 拠点に出すスキンの絵（下向き・止まった形）
  const skinImgs = {};
  const skinImg = (k) => (skinImgs[k] ||= PLS[k].d[0].n.toDataURL());
  const graveImg = (k) => (skinImgs["g-" + k] ||= graveOf(k).toDataURL());
  // 拠点の画面のタブ。いま開いているものを覚えておき、戻ってきたときも同じタブを出す
  const BASE_TABS = [
    ["dive", "潜る"],
    ["up", "強化・道具"],
    ["weapon", "武器・倉庫"],
    ["look", "見た目"],
  ];
  let baseTab = "dive";
  // 墓標に刻む名前。defaultName はログインしている人のアカウントの名前（欄に最初に入れておく）。nameNote は欄の下の知らせ
  let defaultName = "",
    nameNote = "";
  function setGraveName(raw) {
    const v = String(raw || "").trim();
    if (!v || [...v].length > 12) {
      nameNote = "名前は1〜12文字で入れてください";
      return showBase();
    }
    if (!net) {
      save.name = v;
      save.nameSent = false;
      persist();
      nameNote = `「${esc(v)}」に決めた`;
      return showBase();
    }
    nameNote = "確かめている…";
    showBase();
    net.setName(save.pid, v).then(
      () => {
        save.name = v;
        save.nameSent = true;
        persist();
        nameNote = `「${esc(v)}」に決めた。これから建てる墓標に刻まれる`;
        if (mode === "base") showBase();
      },
      (e) => {
        if (e && e.status === 400) nameNote = esc(e.message || "この名前は使えません");
        else {
          // 通信できないときは決めておき、あとで送り直す
          save.name = v;
          save.nameSent = false;
          persist();
          nameNote = `「${esc(v)}」に決めた（通信できなかったので、あとで送る）`;
        }
        if (mode === "base") showBase();
      },
    );
  }
  function showBase() {
    rollover();
    uploadGraves();
    checkMyGraves();
    mode = "base";
    // 祝福は潜っている間だけ
    P.bl = [];
    P.mpen = 0;
    $("#card").style.display = "none";
    $("#prompt").style.display = "none";
    tipQ = [];
    tipTimer = 0;
    $("#tip").style.display = "none";
    if (save.bank > 0) tip("base");
    const sel = save.store.find((w) => w.id === storeSel);
    const tabs = {
      dive: `<div>
    <p>深く潜るほど金も武器も良くなる。倒れたら、その回に拾った物は墓標に残る。</p>
    <button class="go" data-a="dive">地下1階から潜る（Enter）</button>
    ${save.gates.length ? `<div class="btns">${save.gates.map((f) => `<button data-a="dive" data-f="${f}">近道：地下${f}階（${AREAS[areaOf(f)].name}）から</button>`).join("")}</div>` : ""}
    <div class="row"><span>最も深く潜った階</span><span>地下 ${save.deepest} 階・${save.runs} 回</span></div>
    <div class="row"><span>今週の深淵</span><span>${weekLabel(weekNow())}・作り直しまで あと${remain()}</span></div>
    ${homeNote ? `<p style="color:var(--ghost);margin-top:8px">${homeNote}</p>` : ""}
    ${
      save.debug
        ? `<div class="dbg"><div><b>確認用モード：ON</b>（スタート画面の設定で切り替える）</div>
        <div class="cheats">${CHEATS.map(([k, t, d]) => `<button data-a="cheat" data-k="${k}" aria-pressed="${cheat(k)}" title="${d}">${cheat(k) ? "■" : "□"} ${t}</button>`).join("")}</div>
        <div class="btns"><span style="align-self:center">マップの週：</span>${[
          [-1, "先週"],
          [0, "今週"],
          [1, "来週"],
        ]
          .map(
            ([v, l]) =>
              `<button data-a="woff" data-v="${v}" style="${(save.wOff || 0) === v ? "border-color:var(--fire)" : ""}">${l}</button>`,
          )
          .join("")}</div>
        <div class="btns"><span style="align-self:center">この階から潜る：</span>${AREAS.map((A, i) => `<button data-a="dive" data-f="${i * 10 + 1}">地下${i * 10 + 1}階（${A.short}）</button>`).join("")}</div>
        <div class="btns"><span style="align-self:center">標準の強さにそろえる：</span>${AREAS.map((A, i) => `<button data-a="std" data-f="${i * 10 + 1}">${A.short}用</button>`).join("")}</div>
        ${
          (save.bossLog || []).length
            ? `<div class="blog"><b>ボス戦の記録</b>（新しい順。受けたダメージは無敵でも数える）<table><thead><tr><th>ボス</th><th>結果</th><th>時間</th><th>受けた</th><th>回復薬</th><th>残り体力</th><th>武器</th></tr></thead><tbody>${save.bossLog
                .map(
                  (r) =>
                    `<tr><td>${r.name}（${r.floor}階）</td><td>${r.won ? "倒した" : `負け（残り${r.left}%）`}${r.god ? "・チート" : ""}</td><td>${r.sec}秒</td><td>${r.hurt}</td><td>${r.pot}</td><td>${r.hp}</td><td>${r.w}</td></tr>`,
                )
                .join("")}</tbody></table><button data-a="blogclear">記録を消す</button></div>`
            : ""
        }
        <div class="btns"><button data-a="gold">持ち帰った金 +1000</button><button data-a="stock">倉庫を見本の武器19本にする（今の倉庫は消える）</button></div></div>`
        : ""
    }
  </div>`,
      up: `<div>
    <h3 style="margin-top:0">強化</h3>
    <div class="row"><span>体力 ハート${6 + save.hpLv}（+1）<small class="cap">強化 ${save.hpLv}／${upCap()}</small></span>${save.hpLv < upCap() ? `<button data-a="hp" ${save.bank < costHp() ? "disabled" : ""}>金 ${costHp()}</button>` : '<span class="capped">上限</span>'}</div>
    <div class="row"><span>攻撃 +${save.atkLv * ATK_UP}%（+${ATK_UP}%）<small class="cap">強化 ${save.atkLv}／${upCap()}</small></span>${save.atkLv < upCap() ? `<button data-a="atk" ${save.bank < costAtk() ? "disabled" : ""}>金 ${costAtk()}</button>` : '<span class="capped">上限</span>'}</div>
    ${UPS.map((u) => {
      const n = save[u.k] || 0;
      return `<div class="row"><span>${u.t} ${u.cur(n)}（+${u.step}%）<small class="cap">強化 ${n}／${upCap()}</small></span>${n < upCap() ? `<button data-a="up" data-k="${u.k}" ${save.bank < upCost(u) ? "disabled" : ""}>金 ${upCost(u)}</button>` : '<span class="capped">上限</span>'}</div>`;
    }).join("")}
    ${save.hpLv >= upCap() || save.atkLv >= upCap() || UPS.some((u) => (save[u.k] || 0) >= upCap()) ? `<p class="capnote">強化の上限は、エリアのボスを倒すと2段ずつ上がる${cleared() >= AREAS.length ? "（今は最大）" : ""}</p>` : ""}
    <div class="row"><span>回復薬を持っていく（今 ${save.potions}／3）</span><button data-a="pot" ${save.bank < COST_POT || save.potions >= 3 ? "disabled" : ""}>金 ${COST_POT}</button></div>
  </div>
  <div>
    <h3 style="margin-top:0">持ち込みの道具（合わせて ${toolCount(save.tools)}／${TOOL_MAX}）</h3>
    ${TOOLS.map((d) => `<div class="row trow"><img class="ticon" src="${toolImg(d.k)}" alt="" width="48" height="48"><span>${d.name}<kbd>${d.key}</kbd> ×${save.tools[d.k]}<small class="tdesc">${d.desc}</small></span><button data-a="tool" data-k="${d.k}" ${save.bank < d.cost || toolCount(save.tools) >= TOOL_MAX ? "disabled" : ""}>金 ${d.cost}</button></div>`).join("")}
    <p class="capnote">生きて帰れば、使わなかった道具は戻る。倒れると失う</p>
  </div>`,
      // 左に一覧（いちばん上に装備中）、右に選んだ武器（初めは装備中）のカードと操作
      weapon: `<div class="wside">
    <div class="storeh" style="margin-top:0"><h3>倉庫（${save.store.length}／${storeMax()}）</h3>${
      (save.storeLv || 0) < STORE_UP.length
        ? `<button class="small" data-a="storeup" ${save.bank < STORE_UP[save.storeLv || 0] ? "disabled" : ""}>広げる（+10本・金 ${STORE_UP[save.storeLv || 0]}）</button>`
        : '<span class="capped">最大</span>'
    }${
      save.store.length
        ? `<button class="small" data-a="smode" aria-pressed="${sellMode}">${sellMode ? "選ぶのをやめる" : "まとめて売る"}</button>`
        : ""
    }</div>
    <div class="wlist tall">
      ${sellMode ? "" : `<div class="wgrp">装備中</div>${wrow(save.equip, !sel, "ssel")}`}
      <div class="wgrp">倉庫${sellMode ? "（押して売る武器を選ぶ）" : ""}</div>${
        save.store.length
          ? save.store
              .slice()
              .sort((a, b) => b.rar - a.rar || b.atk - a.atk)
              .map((w) => (sellMode ? sellRow(w) : wrow(w, w.id === storeSel, "ssel")))
              .join("")
          : '<div class="empty">まだ何もない。ダンジョンで拾った武器は、持ち帰るとここに入る。</div>'
      }
    </div>
  </div>
  <div class="wdetail">
    ${
      sellMode
        ? sellPanel()
        : sel
          ? `<h3 style="margin-top:0">選んだ武器<small>（▲▼は装備中と比べて）</small></h3>${wcard(sel, save.equip)}${enhView(sel)}
    <div class="wacts"><button class="act2" data-a="sequip"><b>装備する</b><small>今の装備は倉庫へ</small></button><button class="act2" data-a="ssell"><b>売る</b><small>金 ${sel.value}</small></button>${enhBtn(sel)}${forgeBtn(sel)}</div>`
          : `<h3 style="margin-top:0">装備中</h3>${wcard(save.equip)}${enhView(save.equip)}
    <div class="wacts">${enhBtn(save.equip)}${forgeBtn(save.equip)}</div>`
    }
    ${forgePanel()}
  </div>`,
      look: `<div>
    <h3 style="margin-top:0">墓標に刻む名前</h3>
    <div class="namebox"><input id="gname" maxlength="12" autocomplete="off" aria-label="墓標に刻む名前" value="${esc(save.name || defaultName)}" placeholder="名もなき冒険者"><button data-a="gname">決める</button></div>
    <p class="namenote" role="status">${nameNote || (save.name ? `いまの名前：${esc(save.name)}` : "決めていないと「名もなき冒険者」と刻まれる。12文字まで")}</p>
    <h3>スキン（冒険者の見た目）</h3>
    <div class="skins">${SKINS.map((sk) => {
      const own = save.skins.includes(sk.k),
        on = save.skin === sk.k;
      return `<div class="skin${on ? " on" : ""}"><img src="${skinImg(sk.k)}" alt="" width="48" height="48"><div><b>${sk.name}</b><small>${sk.desc}</small></div>${on ? '<span class="capped">着ている</span>' : `<button data-a="skin" data-k="${sk.k}" ${!own && save.bank < sk.cost ? "disabled" : ""}>${own ? "着る" : `金 ${sk.cost}`}</button>`}</div>`;
    }).join("")}</div>
  </div>
  <div>
    <h3 style="margin-top:0">墓標の形</h3>
    <div class="skins">${GRAVES.map((g) => {
      const own = save.graveStyles.includes(g.k),
        on = save.graveStyle === g.k;
      return `<div class="skin${on ? " on" : ""}"><img src="${graveImg(g.k)}" alt="" width="48" height="48"><div><b>${g.name}</b><small>${g.desc}</small></div>${on ? '<span class="capped">使っている</span>' : `<button data-a="gstyle" data-k="${g.k}" ${!own && save.bank < g.cost ? "disabled" : ""}>${own ? "使う" : `金 ${g.cost}`}</button>`}</div>`;
    }).join("")}</div>
    <h3>墓に刻む言葉を増やす</h3>
    <div class="skins">${WORDS.map((p) => {
      const own = save.words.includes(p.k);
      return `<div class="skin"><div><b>${p.name}</b><small>${p.w.map((l) => l.join("・")).join("／")}</small></div>${own ? '<span class="capped">持っている</span>' : `<button data-a="words" data-k="${p.k}" ${save.bank < p.cost ? "disabled" : ""}>金 ${p.cost}</button>`}</div>`;
    }).join("")}</div>
  </div>`,
    };
    // 同じタブのまま描き直すときは、一覧と画面のスクロールの位置を残す（倉庫の下のほうの武器を選ぶたびに、一番上へ戻らないように）
    const prev = panel.querySelector("#bpanel"),
      same = prev && prev.getAttribute("aria-labelledby") === `btab-${baseTab}`,
      listTop = same ? (panel.querySelector(".wlist") || {}).scrollTop || 0 : 0,
      ovTop = same ? ov.scrollTop : 0;
    panel.innerHTML = `<div class="basehead"><h2>地上の拠点</h2><div class="baseside"><div class="bankbox">持ち帰った金 <span class="big" style="color:var(--ghost)">${save.bank}</span></div>${opts.onTitle ? '<button class="totitle" data-a="title">スタート画面へ</button>' : ""}</div></div>
  <div class="btabs" role="tablist" aria-label="拠点">${BASE_TABS.map(
    ([k, t]) =>
      `<button role="tab" id="btab-${k}" aria-selected="${baseTab === k}" aria-controls="bpanel" tabindex="${baseTab === k ? 0 : -1}" data-a="btab" data-t="${k}">${t}${k === "weapon" ? `<small>${save.store.length}</small>` : ""}</button>`,
  ).join("")}</div>
  <div class="base${baseTab === "dive" ? " solo" : ""}" id="bpanel" role="tabpanel" aria-labelledby="btab-${baseTab}">${tabs[baseTab]}</div>`;
    ov.classList.add("on");
    if (same) {
      const list = panel.querySelector(".wlist");
      if (list) list.scrollTop = listTop;
      ov.scrollTop = ovTop;
    }
    hud();
  }
  // 祭壇で出す3つ。格の出やすさ（小・中・大）は祭壇で変わる。代償の祭壇は大だけ（足りなければ中）
  const TIER_W = { normal: [60, 32, 8], boss: [20, 50, 30], curse: [0, 1, 100] };
  function rollBless(tier) {
    const pool = BLESS.filter((b) => !P.bl.includes(b.k) && (!b.only || b.only === P.w.type)),
      out = [];
    while (out.length < 3 && pool.length) {
      const w = pool.map((b) => TIER_W[tier][b.tier]);
      let r = Math.random() * w.reduce((a, b) => a + b, 0),
        i = 0;
      while (i < pool.length - 1 && (r -= w[i]) >= 0) i++;
      out.push(pool.splice(i, 1)[0].k);
    }
    return out;
  }
  const rrCost = () => 50 * Math.pow(2, P.rr);
  let altar = null;
  function openAltar(o) {
    if (o.tier === "curse" && ST.max <= 2) return log("体力の器が小さすぎて、代償を払えない", "#ff6b6b");
    altar = o;
    if (!o.opts) o.opts = rollBless(o.tier);
    if (!o.opts.length) {
      // 祝福を取りきったときは、そのことを知らせて閉じるだけ
      o.used = true;
      mode = "bless";
      for (const k in K) K[k] = false;
      panel.innerHTML = `<h2>祭壇</h2><p>授かれる祝福は、もう残っていない（今の武器で選べる祝福を、すべて持っている）。</p><button class="go" data-a="bleave">閉じる（Esc）</button>`;
      ov.classList.add("on");
      panel.querySelector("button").focus();
      return;
    }
    for (const k in K) K[k] = false;
    showAltar();
  }
  const blessCard = (k, i) => {
    const b = BL[k],
      sy = SYS[b.sys],
      reso = b.sys !== "weapon" && b.sys !== "any" && sysN(b.sys) === 1;
    return `<button class="bcard" data-a="bpick" data-k="${k}" style="border-color:${TCOL[b.tier]}"><span class="bhead"><img src="${blessImg(b)}" alt="" width="48" height="48" style="border-color:${sy.c}"><span class="bsys" style="color:${sy.c}">${sy.n}</span></span><span class="btier" style="color:${TCOL[b.tier]}">${TIER[b.tier]}</span><b>${b.t}</b><small>${b.d}</small>${reso ? `<em style="color:${sy.c}">共鳴：${sy.r}</em>` : ""}<kbd>${i + 1}</kbd></button>`;
  };
  function showAltar() {
    mode = "bless";
    const o = altar,
      c = rrCost();
    panel.innerHTML = `<h2>${o.tier === "curse" ? '<span style="color:#ff5f6f">代償の祭壇</span>' : o.tier === "boss" ? '<span style="color:#ffa62b">ボスの祭壇</span>' : "祭壇"}</h2>
  <p>${o.tier === "curse" ? '選ぶと、この回のあいだ<b style="color:#ff5f6f">最大ハートが1つ減る</b>。' : ""}祝福を1つ選ぶ。潜っている間だけ効き、地上に戻る・倒れると消える。同じ系統を2つ集めると共鳴する。</p>
  <div class="bcards">${o.opts.map(blessCard).join("")}</div>
  <div class="btns"><button data-a="breroll" ${P.gold < c ? "disabled" : ""}>引き直す（所持金 ${c}・今 ${P.gold}）</button><button data-a="bleave">今は選ばない（Esc）</button></div>
  ${P.bl.length ? `<p class="bown">持っている祝福：${P.bl.map((k) => `<span style="color:${SYS[BL[k].sys].c}">${BL[k].t}</span>`).join("・")}</p>` : ""}`;
    ov.classList.add("on");
    const f = panel.querySelector(".bcard");
    if (f) f.focus();
  }
  function closeAltar() {
    ov.classList.remove("on");
    mode = "play";
    altar = null;
  }
  function pickBless(k) {
    const o = altar;
    if (!o || !o.opts.includes(k)) return;
    const sy = BL[k].sys,
      before = res(sy);
    P.bl.push(k);
    o.used = true;
    if (o.tier === "curse") P.mpen++;
    if (k === "kusushi") P.pot = Math.min(POT_MAX, P.pot + 1);
    applyWeapon(P.w);
    closeAltar();
    const c = SYS[sy].c;
    rings.push({ x: P.x, y: P.y, t: 0, T: 0.6, r: 30, c });
    for (let i = 0; i < 18; i++)
      parts.push({ x: P.x + R(15) - 7, y: P.y - R(6), vx: 0, vy: -30 - Math.random() * 40, l: 0.7, c, g: 0 });
    [660, 880, 1320].forEach((f, i) => setTimeout(() => sfx(f, 0.14, "triangle", 0.045), i * 80));
    log(`祝福「${BL[k].t}」を授かった`, c);
    if (!before && res(sy)) {
      banner(`<span style="color:${c}">共鳴：${SYS[sy].n}</span>`, SYS[sy].r);
      log(`共鳴：${SYS[sy].n}（${SYS[sy].r}）`, c);
      glowT = 0.4;
    }
  }
  // 持ち物の画面のタブ（武器・道具 ／ 祝福）。前に開いていたタブを覚えておく
  const BAG_TABS = [
    ["items", "武器・道具"],
    ["bless", "祝福"],
  ];
  let bagTab = "items";
  // 祝福のタブ: 左に持っている祝福、右に共鳴（している系統・あと1つの系統）と代償
  function blessTab() {
    if (!P.bl.length)
      return '<p class="empty">まだ祝福を持っていない。祭壇で選ぶと、潜っている間だけ効く。同じ系統を2つ集めると共鳴する。</p>';
    const rows = P.bl
      .map((k) => {
        const b = BL[k],
          sy = SYS[b.sys],
          on = has(k);
        return `<li class="${on ? "" : "off"}"><img src="${blessImg(b)}" alt="" width="32" height="32" style="border-color:${sy.c}"><div><span class="bsys2"><span style="color:${sy.c}">${sy.n}</span>・<span style="color:${TCOL[b.tier]}">${TIER[b.tier]}</span></span><b>${b.t}</b><small>${b.d}${on ? "" : "（今の武器では効かない）"}</small></div></li>`;
      })
      .join("");
    const sys = Object.keys(SYS).filter((sy) => sy !== "weapon" && sy !== "any" && sysN(sy) > 0),
      resoRow = (sy, done) =>
        `<li class="${done ? "on" : ""}"><img src="${SYS_URL(sy)}" alt="" width="32" height="32" style="border-color:${SYS[sy].c}"><div><span class="bsys2" style="color:${SYS[sy].c}">${SYS[sy].n} ${Math.min(2, sysN(sy))}/2${done ? "・共鳴している" : "・あと1つで共鳴"}</span><small>${SYS[sy].r}</small></div></li>`,
      done = sys.filter((sy) => res(sy)),
      near = sys.filter((sy) => !res(sy));
    return `<div class="two"><div><h3 style="margin-top:0">持っている祝福（${P.bl.length}）</h3><ul class="blist">${rows}</ul></div>
  <div><h3 style="margin-top:0">共鳴</h3>${
    done.length || near.length
      ? `<ul class="blist reso">${done.map((sy) => resoRow(sy, true)).join("")}${near.map((sy) => resoRow(sy, false)).join("")}</ul>`
      : '<p class="empty">同じ系統（炎・雷・氷・血・風・欲）の祝福を2つ集めると共鳴する。</p>'
  }
  ${P.mpen > 0 ? `<p class="bpen">代償の祭壇で、最大ハート −${P.mpen}</p>` : ""}${P.mpen < 0 ? `<p class="bpen good">癒しの泉で、最大ハート +${-P.mpen}</p>` : ""}</div></div>`;
  }
  function showBag() {
    mode = "bag";
    const sel = P.bag.find((w) => w.id === bagSel);
    const tabs = `<div class="btabs" role="tablist" aria-label="持ち物">${BAG_TABS.map(
      ([k, t]) =>
        `<button role="tab" id="bagtab-${k}" aria-selected="${bagTab === k}" aria-controls="bagpanel" tabindex="${bagTab === k ? 0 : -1}" data-a="bagtab" data-t="${k}">${t}${k === "bless" ? `<small>${P.bl.length}</small>` : ""}</button>`,
    ).join("")}</div>`;
    if (bagTab === "bless") {
      panel.innerHTML = `<h2>持ち物</h2>${tabs}<div id="bagpanel" role="tabpanel" aria-labelledby="bagtab-bless">${blessTab()}</div>
  <button class="go" data-a="bclose">閉じる（I / Esc）</button>`;
      ov.classList.add("on");
      return;
    }
    panel.innerHTML = `<h2>持ち物</h2>${tabs}<div id="bagpanel" role="tabpanel" aria-labelledby="bagtab-items"><p>地下 ${floor} 階。倒れると、装備中の武器以外は墓標に残る。地上に帰ると倉庫に入る。</p>
  <div class="two"><div><h3 style="margin-top:0">装備中</h3>${wcard(P.w)}
  <h3>道具</h3><div class="bagtools">${TOOLS.map((d) => {
    const n = P.tools[d.k] || 0,
      busy = (d.k === "torch" && torchOn) || (d.k === "ret" && P.ret > 0);
    return `<div class="row trow${n ? "" : " none"}"><img class="ticon" src="${toolImg(d.k)}" alt="" width="32" height="32"><span>${d.name}<kbd>${d.key}</kbd> ×${n}<small class="tdesc">${d.desc}</small></span><button data-a="buse" data-k="${d.k}" ${!n || busy ? "disabled" : ""}>${busy ? "使っている" : "使う"}</button></div>`;
  }).join("")}</div></div>
  <div><h3 style="margin-top:0">この回に拾った武器（${P.bag.length}）</h3>${P.bag.length ? `<div class="wlist">${P.bag.map((w) => wrow(w, w.id === bagSel, "bsel")).join("")}</div>` : '<div class="empty">まだ拾っていない。敵・宝箱・墓標から手に入る。</div>'}</div></div>
  ${sel ? `<h3>選んだ武器（装備中と比べて）</h3>${wcard(sel, P.w)}<div class="btns"><button data-a="bequip">装備する</button></div>` : ""}</div>
  <button class="go" data-a="bclose">閉じる（I / Esc）</button>`;
    ov.classList.add("on");
  }
  function closeBag() {
    ov.classList.remove("on");
    mode = "play";
    bagSel = null;
    if (equipFx) {
      // 持ち替えた武器の色の輪が足元に広がり、光の粒が立ちのぼる
      equipFx = false;
      const c = P.w.rar ? RCOL[P.w.rar] : "#fff2c4";
      rings.push({ x: P.x, y: P.y, t: 0, T: 0.55, r: 20 + P.w.rar * 4, c });
      for (let i = 0; i < 10 + P.w.rar * 4; i++)
        parts.push({ x: P.x + R(15) - 7, y: P.y - R(6), vx: 0, vy: -30 - Math.random() * 30, l: 0.6, c, g: 0 });
      sfx(330 + P.w.rar * 110, 0.12, "triangle", 0.04, 500);
    }
  }
  function applyWeapon(w) {
    const ratio = P.hp / (ST.max || 6);
    P.w = w;
    ST = calcStats(w);
    P.hp = Math.max(1, Math.min(ST.max, Math.round(ratio * ST.max)));
  }
  let firstAltar = false;
  function dive(sf = 1) {
    forge = null;
    sellMode = false;
    sellIds = new Set();
    sellAsk = false;
    runWeek = weekNow() + (save.debug ? save.wOff || 0 : 0);
    homeNote = "";
    save.runs++;
    P.w = save.equip;
    P.bag = [];
    ST = calcStats(P.w);
    P.hp = ST.max;
    P.pot = save.potions;
    save.potions = 0;
    P.tools = { ...save.tools };
    save.tools = { map: 0, torch: 0, ret: 0 };
    P.ret = 0;
    P.gold = 0;
    P.inv = 0;
    P.dashT = 0;
    Object.assign(P, { bl: [], mpen: 0, hits: 0, fuku: false, haste: 0, dch: 0, rr: 0 });
    ST = calcStats(P.w);
    P.hp = ST.max;
    firstAltar = true;
    persist();
    floor = sf;
    genFloor(sf);
    ov.classList.remove("on");
    mode = "play";
    banner(`地下 ${sf} 階`, AREAS[area].name);
    tip("move");
    if (opts.onDive) opts.onDive({ floor: sf, runs: save.runs });
  }
  function goHome() {
    mode = "home";
    if (opts.onRunEnd) opts.onRunEnd({ result: "return", floor });
    P.ret = 0;
    for (const d of TOOLS) save.tools[d.k] += (P.tools && P.tools[d.k]) || 0;
    save.bank += P.gold;
    save.deepest = Math.max(save.deepest, floor);
    save.equip = P.w;
    let sold = 0;
    for (const w of P.bag) {
      if (save.store.length < storeMax()) save.store.push(w);
      else {
        save.bank += w.value;
        sold++;
      }
    }
    persist();
    sfx(440, 0.5, "triangle", 0.05, 440);
    const best = P.bag.slice().sort((a, b) => b.rar - a.rar)[0];
    panel.innerHTML = `<div style="text-align:center"><h2>生還した</h2><p>地下 ${floor} 階から地上へ戻った。</p><div class="big">金 ${P.gold}・武器 ${P.bag.length} 本</div><p>を持ち帰った。${best ? `いちばん良いのは <span style="color:${RCOL[best.rar]}">${best.name}</span>。` : ""}${sold ? `倉庫がいっぱいで ${sold} 本を売った。` : ""}</p><button class="go" data-a="base">拠点へ</button></div>`;
    ov.classList.add("on");
  }
  let ep = [0, 0, 0];
  function die() {
    if (bossOn && boss && !boss.dead) logBoss(boss, false);
    mode = "dead";
    if (opts.onRunEnd) opts.onRunEnd({ result: "death", floor });
    save.deepest = Math.max(save.deepest, floor);
    save.equip = P.w;
    persist();
    ep = [R(MA.length), R(MB.length), R(MC.length)];
    setTimeout(renderDead, 700);
  }
  function renderDead() {
    const chips = (arr, k) =>
      `<div class="chips">${arr.map((w, i) => `<button data-a="ep" data-k="${k}" data-i="${i}" class="${ep[k] === i ? "sel" : ""}">${w}</button>`).join("")}</div>`;
    panel.innerHTML = `<h2>地下 ${floor} 階で力尽きた</h2><p>持っていた金 <b style="color:var(--fire)">${P.gold}</b> と、拾った武器 <b style="color:var(--fire)">${P.bag.length} 本</b> は、ここに建つ墓標に残る。装備中の <span style="color:${RCOL[P.w.rar]}">${P.w.name}</span> は手元に残る。次にこの階まで来れば取り戻せる。ほかの冒険者が先に拾うこともある。</p>
  <p class="gname">墓標に刻む名前：<b>${esc(save.name || "名もなき冒険者")}</b>（拠点の「見た目」で決められる）</p>
  <h3>墓標に残す一言</h3>${chips(words(0), 0)}${chips(words(1), 1)}${chips(words(2), 2)}
  <div class="epitaph">「${words(0)[ep[0]]}　${words(1)[ep[1]]}　${words(2)[ep[2]]}」</div>
  <button class="go" data-a="grave">墓標を残して地上へ</button>`;
    ov.classList.add("on");
  }
  on(panel, "click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    const a = b.dataset.a;
    sfx(500, 0.05, "square", 0.02);
    if (a !== "enh") enhRes = null;
    if (a === "hp" && save.bank >= costHp() && save.hpLv < upCap()) {
      save.bank -= costHp();
      save.hpLv++;
    } else if (a === "atk" && save.bank >= costAtk() && save.atkLv < upCap()) {
      save.bank -= costAtk();
      save.atkLv++;
    } else if (a === "up") {
      const u = UPS.find((x) => x.k === b.dataset.k);
      if (u && (save[u.k] || 0) < upCap() && save.bank >= upCost(u)) {
        save.bank -= upCost(u);
        save[u.k] = (save[u.k] || 0) + 1;
      }
    } else if (a === "tool") {
      const d = TOOLS.find((t) => t.k === b.dataset.k);
      if (d && save.bank >= d.cost && toolCount(save.tools) < TOOL_MAX) {
        save.bank -= d.cost;
        save.tools[d.k]++;
      }
    } else if (a === "pot" && save.bank >= COST_POT && save.potions < 3) {
      save.bank -= COST_POT;
      save.potions++;
    } else if (a === "ssel") {
      // 装備中の行を押すと、装備中を出す
      storeSel = b.dataset.id === storeSel || b.dataset.id === save.equip.id ? null : b.dataset.id;
    } else if (a === "sequip") {
      const i = save.store.findIndex((w) => w.id === storeSel);
      if (i >= 0) {
        const w = save.store.splice(i, 1)[0];
        save.store.push(save.equip);
        save.equip = w;
        storeSel = null;
      }
    } else if (a === "title") {
      // 拠点では失う物がないので、確かめずにスタート画面へ戻る
      persist();
      if (opts.onTitle) opts.onTitle();
      return;
    } else if (a === "btab") {
      baseTab = b.dataset.t;
      showBase();
      $(`#btab-${baseTab}`).focus();
      return;
    } else if (a === "skin") {
      const sk = SKINS.find((x) => x.k === b.dataset.k);
      if (sk && !save.skins.includes(sk.k) && save.bank >= sk.cost) {
        save.bank -= sk.cost;
        save.skins.push(sk.k);
      }
      if (sk && save.skins.includes(sk.k)) save.skin = sk.k;
    } else if (a === "gstyle") {
      const g = GRAVES.find((x) => x.k === b.dataset.k);
      if (g && !save.graveStyles.includes(g.k) && save.bank >= g.cost) {
        save.bank -= g.cost;
        save.graveStyles.push(g.k);
      }
      if (g && save.graveStyles.includes(g.k)) save.graveStyle = g.k;
    } else if (a === "words") {
      const p = WORDS.find((x) => x.k === b.dataset.k);
      if (p && !save.words.includes(p.k) && save.bank >= p.cost) {
        save.bank -= p.cost;
        save.words.push(p.k);
      }
    } else if (a === "storeup") {
      const lv = save.storeLv || 0;
      if (lv < STORE_UP.length && save.bank >= STORE_UP[lv]) {
        save.bank -= STORE_UP[lv];
        save.storeLv = lv + 1;
      }
    } else if (a === "forge") {
      const w = baseW(b.dataset.id);
      if (w && w.aff.length && !forge && save.bank >= forgeCost(w)) {
        save.bank -= forgeCost(w);
        w.rr = (w.rr || 0) + 1;
        forge = { id: w.id, aff: rollAff(w.rar) };
        sfx(180, 0.15, "square", 0.04, 600);
      }
    } else if (a === "enh") {
      const w = baseW(b.dataset.id);
      if (w && (w.lv || 0) < ENH_MAX && save.bank >= enhCost(w)) {
        save.bank -= enhCost(w);
        enhRes = enhance(w);
        // 槌の音のあとに、結果に合わせた音
        sfx(180, 0.06, "square", 0.05, -60);
        const f = enhRes.great || enhRes.mile ? [784, 1047, 1319, 1568] : [880, 1175];
        f.forEach((h, i) => setTimeout(() => sfx(h, 0.12, "triangle", 0.045), 120 + i * 80));
      }
    } else if (a === "fpick") {
      const w = forge && baseW(forge.id);
      if (w && b.dataset.v === "new") w.aff = forge.aff;
      forge = null;
    } else if (a === "smode") {
      sellMode = !sellMode;
      sellIds = new Set();
      sellAsk = false;
      storeSel = null;
      forge = null;
    } else if (a === "spick") {
      const id = b.dataset.id;
      if (sellIds.has(id)) sellIds.delete(id);
      else if (save.store.some((w) => w.id === id)) sellIds.add(id);
      sellAsk = false;
    } else if (a === "srar") {
      for (const w of save.store) if (w.rar === +b.dataset.r && !(w.lv > 0)) sellIds.add(w.id);
      sellAsk = false;
    } else if (a === "snone") {
      sellIds = new Set();
      sellAsk = false;
    } else if (a === "sask") {
      sellAsk = sellIds.size > 0;
    } else if (a === "sno") {
      sellAsk = false;
    } else if (a === "sdo") {
      const sold = save.store.filter((w) => sellIds.has(w.id));
      save.bank += sold.reduce((t, w) => t + w.value, 0);
      save.store = save.store.filter((w) => !sellIds.has(w.id));
      if (sold.length) sfx(880, 0.12, "triangle", 0.04, 300);
      sellIds = new Set();
      sellAsk = false;
      sellMode = save.store.length > 0;
    } else if (a === "ssell") {
      const i = save.store.findIndex((w) => w.id === storeSel);
      if (i >= 0) {
        save.bank += save.store[i].value;
        if (forge && forge.id === save.store[i].id) forge = null;
        save.store.splice(i, 1);
        storeSel = null;
      }
    } else if (a === "dive") return dive(+(b.dataset.f || 1));
    else if (a === "cheat") {
      save.cheats = { ...(save.cheats || DEFAULT_CHEATS), [b.dataset.k]: !cheat(b.dataset.k) };
    } else if (a === "blogclear") {
      save.bossLog = [];
    } else if (a === "gold") {
      save.bank += 1000;
    } else if (a === "std") {
      standardGear(+b.dataset.f);
    } else if (a === "woff") {
      save.wOff = +b.dataset.v;
    } else if (a === "stock") {
      stockWeapons();
      storeSel = null;
    } else if (a === "base") return showBase();
    else if (a === "bsel") {
      bagSel = b.dataset.id === bagSel ? null : b.dataset.id;
      return showBag();
    } else if (a === "bequip") {
      const i = P.bag.findIndex((w) => w.id === bagSel);
      if (i >= 0) {
        const w = P.bag.splice(i, 1)[0];
        P.bag.push(P.w);
        applyWeapon(w);
        equipFx = true;
        bagSel = null;
        log(`${w.name} を装備した`, RCOL[w.rar]);
      }
      return showBag();
    } else if (a === "bclose") return closeBag();
    else if (a === "bagtab") {
      bagTab = b.dataset.t;
      showBag();
      $(`#bagtab-${bagTab}`).focus();
      return;
    } else if (a === "buse") {
      // 持ち物から道具を使う。閉じてから使う（1・2・3 のキーと同じ）
      closeBag();
      return useTool(b.dataset.k);
    } else if (a === "bpick") return pickBless(b.dataset.k);
    else if (a === "bleave") return closeAltar();
    else if (a === "sbuy") return buy(+b.dataset.i);
    else if (a === "sclose") return closeShop();
    else if (a === "breroll") {
      if (altar && P.gold >= rrCost()) {
        P.gold -= rrCost();
        P.rr++;
        altar.opts = rollBless(altar.tier);
        sfx(300, 0.12, "triangle", 0.04, 500);
      }
      return showAltar();
    } else if (a === "gname") {
      return setGraveName($("#gname").value);
    } else if (a === "ep") {
      ep[+b.dataset.k] = +b.dataset.i;
      return renderDead();
    } else if (a === "grave") {
      save.graves.push({
        floor,
        week: runWeek,
        x: P.x,
        y: P.y,
        gold: P.gold,
        weps: P.bag,
        msg: `${words(0)[ep[0]]}　${words(1)[ep[1]]}　${words(2)[ep[2]]}`,
        style: save.graveStyle,
      });
      save.graves = save.graves.slice(-5);
      persist();
      uploadGraves();
      return showBase();
    }
    persist();
    showBase();
  });

  /* ---------- input ---------- */
  const K = {};
  let dbgEv = 0;
  on(window, "keydown", (e) => {
    if (!inputOn) return;
    if (e.target && e.target.tagName === "INPUT") {
      if (e.key === "Enter" && e.target.id === "gname") setGraveName(e.target.value);
      return;
    }
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (
      (mode === "play" || mode === "bag") &&
      ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Tab"].includes(k)
    )
      e.preventDefault();
    if (e.repeat) {
      K[k] = true;
      return;
    }
    K[k] = true;
    if (mode === "base") {
      const fo = document.activeElement;
      // タブは左右の矢印で切り替える
      if (fo && fo.getAttribute("role") === "tab" && (k === "ArrowLeft" || k === "ArrowRight")) {
        e.preventDefault();
        const i = BASE_TABS.findIndex(([t]) => t === baseTab),
          n = BASE_TABS.length;
        baseTab = BASE_TABS[(i + (k === "ArrowRight" ? 1 : n - 1)) % n][0];
        showBase();
        $(`#btab-${baseTab}`).focus();
        return;
      }
      // ボタンにフォーカスがあるときの Enter はそのボタンを押す。それ以外の Enter で潜る
      if (k === "Enter" && !(fo && fo.closest && fo.closest("#panel button"))) {
        e.preventDefault();
        dive();
        return;
      }
    }
    if (mode === "bag") {
      if (k === "i" || k === "Tab" || k === "Escape") closeBag();
      // タブは左右の矢印で切り替える
      else if (k === "ArrowLeft" || k === "ArrowRight") {
        const i = BAG_TABS.findIndex(([t]) => t === bagTab),
          n = BAG_TABS.length;
        bagTab = BAG_TABS[(i + (k === "ArrowRight" ? 1 : n - 1)) % n][0];
        showBag();
        $(`#bagtab-${bagTab}`).focus();
      }
      return;
    }
    if (mode === "bless") {
      if (k === "Escape") closeAltar();
      else if (altar && "123".includes(k) && altar.opts[+k - 1]) pickBless(altar.opts[+k - 1]);
      return;
    }
    if (mode === "shop") {
      if (k === "Escape") closeShop();
      else if ("1234".includes(k)) buy(+k - 1);
      return;
    }
    if (mode === "confirm") {
      // ボタンにフォーカスがあるときの Enter はそのボタンを押す（ブラウザに任せる）
      const onBtn =
        document.activeElement && document.activeElement.closest && document.activeElement.closest("#confirm button");
      if (k === "Escape" || k === "n") answer(false);
      else if (k === "e" || k === "y" || (k === "Enter" && !onBtn)) answer(true);
      if (k !== "Enter") e.preventDefault();
      return;
    }
    if (mode === "play" && k === "Escape") {
      pause();
      return;
    }
    if (mode !== "play") return;
    if (k === "i" || k === "Tab") {
      bagSel = null;
      showBag();
      return;
    }
    if (k === "j" || k === " ") attack(P.dx, P.dy);
    if (k === "Shift" || k === "k") dash();
    if (k === "e") interact();
    if (k === "q") potion();
    for (const d of TOOLS) if (k === d.key) useTool(d.k);
    if (k === "m") showMap = !showMap;
    if (cheat("keys") && k === "n") descend();
    // 確認用: 足元に伝説の武器を落とす（出たときの演出を見るため）
    if (cheat("keys") && k === "l") dropWeapon(P.x + 14, P.y, makeWeapon(floor, 4));
    // 確認用: 近くにエリートを1体出す
    if (cheat("keys") && k === "u") {
      const pool = AREAS[area].pool.filter((t) => !FOE[t].lurk),
        p = nearSpot(P.x, P.y, 50),
        f = mkFoe(pick(pool), p.x, p.y, floor);
      makeElite(f, floor);
      f.aware = true;
      foes.push(f);
    }
    // 確認用: 持ち帰る金を 500 増やす（行商人を試すため）
    if (cheat("keys") && k === "y") P.gold += 500;
    // 確認用: すぐ近くに部屋の出来事を出す（押すたびに 行商人→試練→泉→呪われた宝箱）
    if (cheat("keys") && k === "v") {
      const ks = Object.keys(EVS);
      evs.push({ kind: "ev", t: ks[dbgEv++ % ks.length], ...nearSpot(P.x, P.y, 16) });
    }
    // 確認用: すぐ近くに祭壇を出す（祝福を試すため）
    if (cheat("keys") && k === "b") altars.push({ kind: "altar", tier: "normal", ...nearSpot(P.x, P.y, 14) });
    // 確認用: 近くに骸骨を3体出す（刻印の効き目を見るため）
    if (cheat("keys") && k === "h")
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * 6.28,
          f = mkFoe("skel", P.x + Math.cos(a) * 40, P.y + Math.sin(a) * 40, floor);
        if (!solid(f.x, f.y)) {
          f.aware = true;
          foes.push(f);
        }
      }
    if (cheat("keys") && k === "g") {
      save.cheats.god = !save.cheats.god;
      persist();
      log(save.cheats.god ? "無敵：ON" : "無敵：OFF", "#ff9a3a");
    }
  });
  on(window, "keyup", (e) => {
    K[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false;
  });
  on(window, "blur", () => {
    for (const k in K) K[k] = false;
    // ほかのウィンドウに移ったら止めておく
    if (inputOn && mode === "play") pause();
  });
  on($("#confirm"), "click", (e) => {
    const b = e.target.closest("button");
    if (b) answer(b.dataset.c === "yes");
  });
  // 一時停止。メニュー（設定など）は React 側が出す。resume() で戻る
  function pause() {
    mode = "pause";
    for (const k in K) K[k] = false;
    if (opts.onPause) opts.onPause();
  }
  on(cv, "mousedown", (e) => {
    if (!inputOn) return;
    const r = cv.getBoundingClientRect();
    const mx = (e.clientX - r.left) / S + cam.x,
      my = (e.clientY - r.top) / S + cam.y;
    attack(mx - P.x, my - (P.y - 4));
  });

  /* ---------- update ---------- */
  function update(dt) {
    time += dt;
    shake = Math.max(0, shake - dt * 25);
    hurtT = Math.max(0, hurtT - dt);
    glowT = Math.max(0, glowT - dt * 1.6);
    if (cardTimer > 0) {
      cardTimer -= dt;
      if (cardTimer <= 0) $("#card").style.display = "none";
    }
    if (tipTimer > 0 && mode === "play") {
      tipTimer -= dt;
      if (tipTimer <= 0) nextTip();
    }
    const A = AREAS[area];
    for (const t of torches)
      if (Math.random() < dt * 3)
        parts.push({
          x: t.x + R(3) - 1,
          y: t.y - 6,
          vx: (Math.random() - 0.5) * 8,
          vy: -18 - Math.random() * 14,
          l: 0.8 + Math.random() * 0.6,
          c:
            A.lamp === "shroom"
              ? Math.random() < 0.5
                ? "#7fe8cf"
                : "#bfffe8"
              : A.lamp === "crystal"
                ? Math.random() < 0.5
                  ? "#8fd3ff"
                  : "#e6f8ff"
                : A.lamp === "void"
                  ? Math.random() < 0.5
                    ? "#b07ae8"
                    : "#6a3aa8"
                  : Math.random() < 0.5
                    ? "#ffb347"
                    : "#ff7a2a",
          g: 0,
        });
    if (portal && Math.random() < dt * 10)
      parts.push({
        x: portal.x + R(17) - 8,
        y: portal.y + 2,
        vx: 0,
        vy: -20 - Math.random() * 20,
        l: 0.8,
        c: "#8fd3ff",
        g: 0,
      });
    {
      // 秘宝・伝説の武器と、+5 以上に強化した武器は、持っているだけで光の粒が立つ
      const wr = P.w.rar,
        wl = P.w.lv || 0,
        n = (wr >= 4 ? 7 : wr >= 3 ? 3 : 0) + (wl >= 10 ? 4 : wl >= 5 ? 1.5 : 0);
      if (n && Math.random() < dt * n)
        parts.push({
          x: P.x + R(13) - 6,
          y: P.y - 2 - R(10),
          vx: 0,
          vy: -16 - Math.random() * 14,
          l: 0.6,
          c: wr >= 3 && !(wl >= 10 && Math.random() < 0.4) ? RCOL[wr] : "#fff2c4",
          g: 0,
        });
    }
    for (const it of items)
      if (it.w.rar >= 4 && Math.random() < dt * 14)
        parts.push({
          x: it.x + R(15) - 7,
          y: it.y - R(8),
          vx: 0,
          vy: -40 - Math.random() * 40,
          l: 0.9,
          c: Math.random() < 0.3 ? "#fff2c4" : RCOL[4],
          g: 0,
        });
    for (const it of items)
      if (it.w.rar >= 2 && it.w.rar < 4 && Math.random() < dt * 6)
        parts.push({ x: it.x + R(7) - 3, y: it.y, vx: 0, vy: -25, l: 0.7, c: RCOL[it.w.rar], g: 0 });
    updFx(dt);
    if (mode !== "play") return;
    if (hitstop > 0) {
      hitstop -= dt;
      return;
    }
    let ix = (K.ArrowRight || K.d ? 1 : 0) - (K.ArrowLeft || K.a ? 1 : 0),
      iy = (K.ArrowDown || K.s ? 1 : 0) - (K.ArrowUp || K.w ? 1 : 0);
    const len = Math.hypot(ix, iy);
    if (len) {
      ix /= len;
      iy /= len;
      P.dx = ix;
      P.dy = iy;
      if (ix) P.face = ix > 0 ? 1 : -1;
      P.dir = faceDir(ix, iy);
    }
    P.atkCd -= dt;
    P.inv -= dt;
    P.dashCd -= dt;
    P.haste -= dt;
    // 炎の足跡: 触れた敵を燃やす。残像: 時間が来たら消える
    for (const f of flames) {
      f.t -= dt;
      for (const o of foes) if (!o.dead && Math.hypot(o.x - f.x, o.y - f.y) < o.r + 4) ignite(o, 2);
    }
    flames = flames.filter((f) => f.t > 0);
    if (decoy && (decoy.t -= dt) <= 0) decoy = null;
    if (P.pend) {
      P.pend.t -= dt;
      if (P.pend.t <= 0) {
        strike(P.pend.dx, P.pend.dy, 0.6, false);
        P.pend = null;
        reap();
      }
    }
    P.chill = Math.max(0, P.chill - dt);
    gloom = Math.max(0, gloom - dt);
    if (P.ret > 0) {
      P.ret -= dt;
      if (Math.random() < dt * 30) {
        const a = Math.random() * 6.28;
        parts.push({
          x: P.x + Math.cos(a) * 10,
          y: P.y - 4 + Math.sin(a) * 6,
          vx: 0,
          vy: -30,
          l: 0.5,
          c: "#8fd3ff",
          g: 0,
        });
      }
      if (P.ret <= 0) {
        P.ret = 0;
        goHome();
        return;
      }
    }
    if (P.chill > 0 && Math.random() < dt * 12)
      parts.push({ x: P.x + R(9) - 4, y: P.y - 4 - R(8), vx: 0, vy: 10, l: 0.5, c: "#bfe8ff", g: 0 });
    const onIce = iceAt(P.x, P.y + 3);
    if (P.dashT > 0) {
      P.dashT -= dt;
      move(P, P.dx * 240 * dt, P.dy * 240 * dt);
      parts.push({ x: P.x + R(5) - 2, y: P.y + 5, vx: 0, vy: -6, l: 0.3, c: "#6b5d7a", g: 0 });
      if (has("ashiato") && (P.ft -= dt) <= 0) {
        P.ft = 0.03;
        flames.push({ x: P.x, y: P.y + 2, t: 1 });
      }
      if (has("seidenki"))
        for (const o of foes)
          if (!o.dead && !P.zapped.includes(o) && Math.hypot(o.x - P.x, o.y - P.y) < o.r + 9) {
            P.zapped.push(o);
            zap(o, 0.8, { x: P.x, y: P.y - 4 });
          }
      // 氷の上では、回避のあとも勢いが残る
      P.vx = P.dx * ST.mv;
      P.vy = P.dy * ST.mv;
    } else {
      const mv = ST.mv * (cheat("speed") ? 2 : 1) * (P.chill > 0 ? 0.6 : 1),
        tx = len ? ix * mv : 0,
        ty = len ? iy * mv : 0;
      if (onIce) {
        // 氷の上では、押した向きへの速さがゆっくりにしか変わらない（滑る）
        const a = 1 - Math.pow(0.1, dt);
        P.vx += (tx - P.vx) * a;
        P.vy += (ty - P.vy) * a;
        if (Math.abs(P.vx) + Math.abs(P.vy) > 30 && Math.random() < dt * 14)
          parts.push({ x: P.x + R(7) - 3, y: P.y + 5, vx: 0, vy: -4, l: 0.35, c: "#d7f1ff", g: 0 });
      } else {
        P.vx = tx;
        P.vy = ty;
      }
      // 止まりかけの小さな速さを0にするのは、何も押していないときだけ。押している間にも0にすると、
      // 氷の上で止まった状態から1コマ目の加速（約3未満）が毎回消えて、動き出せなくなる
      if (!len && Math.abs(P.vx) + Math.abs(P.vy) < 3) P.vx = P.vy = 0;
      if (P.vx || P.vy) {
        const bx = P.x,
          by = P.y;
        move(P, P.vx * dt, P.vy * dt);
        if (P.x === bx) P.vx = 0;
        if (P.y === by) P.vy = 0;
      }
      if (len) P.walk += dt;
      else P.walk = 0;
    }
    if (P.kx || P.ky) {
      move(P, P.kx * dt, P.ky * dt);
      const f = Math.pow(0.0004, dt);
      P.kx *= f;
      P.ky *= f;
      if (Math.abs(P.kx) + Math.abs(P.ky) < 4) P.kx = P.ky = 0;
    }
    {
      const r = Math.floor((lightR() * 0.8) / T),
        ci = Math.floor(P.x / T),
        cj = Math.floor(P.y / T);
      for (let j = Math.max(0, cj - r); j <= Math.min(MH - 1, cj + r); j++)
        for (let i = Math.max(0, ci - r); i <= Math.min(MW - 1, ci + r); i++)
          if ((i - ci) ** 2 + (j - cj) ** 2 <= r * r) seen[j][i] = 1;
    }
    if (tileAt(P.x, P.y + 3) === 3 && P.inv <= 0 && P.dashT <= 0 && !god()) {
      hurt(1, 0, 0);
      log("溶岩で焼けた", "#ff8a3a");
    }
    if (mode !== "play") return;
    if (boss && !bossOn && !boss.dead && door && P.x > 19.5 * T) {
      bossOn = true;
      bossRec = { t: time, hurt: 0, pot: 0 };
      boss.aware = true;
      for (const [x, y] of door) map[y][x] = 1;
      banner(boss.b.name, "扉が閉ざされた");
      shake = 6;
      sfx(90, 0.5, "sawtooth", 0.06, -40);
    }
    for (const w of warns) {
      w.t -= dt;
      if (w.t <= 0) {
        burst(w.x, w.y, w.c, w.fire ? 18 : 12, w.fire ? 110 : 80);
        if (w.ice && ice) {
          // つららが落ちた所は氷の床になる
          const ci = Math.floor(w.x / T),
            cj = Math.floor(w.y / T);
          for (let j = cj - 1; j <= cj + 1; j++)
            for (let i = ci - 1; i <= ci + 1; i++) if (ice[j] && map[j][i] === 0) ice[j][i] = 1;
        }
        if (Math.hypot(P.x - w.x, P.y - w.y) < w.r && P.inv <= 0 && P.dashT <= 0 && mode === "play") {
          const l = Math.hypot(P.x - w.x, P.y - w.y) || 1;
          hurt(w.dmg, (P.x - w.x) / l, (P.y - w.y) / l);
        }
      }
    }
    warns = warns.filter((w) => w.t > 0);
    if (mode !== "play") return;
    for (const n of nocks) {
      n.t -= dt;
      if (n.t > 0) continue;
      shots.push({
        x: P.x,
        y: P.y - 4,
        vx: n.dx * 240,
        vy: n.dy * 240,
        l: 0.75,
        m: n.m,
        pierce: ST.skill === "pierce",
        hit: [],
      });
      sfx(900, 0.07, "triangle", 0.03, -500);
    }
    nocks = nocks.filter((n) => n.t > 0);
    for (const s of shots) {
      s.l -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (tileAt(s.x, s.y) === 1) {
        s.l = 0;
        burst(s.x, s.y, "#e8e2cf", 4, 40);
      }
      for (const e of foes) {
        if (s.l <= 0) break;
        if (e.dead || s.hit.includes(e)) continue;
        if (Math.hypot(e.x - s.x, e.y - 4 - s.y) < e.r + 4) {
          s.hit.push(e);
          const l = Math.hypot(s.vx, s.vy);
          deal(e, ST.atk * s.m, s.vx / l, s.vy / l, true);
          hitstop = 0.04;
          sfx(150, 0.08, "square", 0.04, -70);
          if (!s.pierce) s.l = 0;
        }
      }
    }
    shots = shots.filter((s) => s.l > 0);
    const rdt = dt;
    for (const e of foes) {
      // 刻印の状態。毒は固定ダメージ、鈍足は遅く（ボスは少しだけ）、気絶は止まる（ボスにはかからない）
      if (e.poison > 0) {
        e.poison -= rdt;
        e.pt -= rdt;
        if (Math.random() < rdt * 10)
          parts.push({ x: e.x + R(7) - 3, y: e.y - 4, vx: 0, vy: -18, l: 0.5, c: "#8be04a", g: 0 });
        if (e.pt <= 0) {
          e.pt = 0.5;
          e.hp -= e.pd;
          nums.push({ x: e.x, y: e.y - 14, t: 0.5, s: String(e.pd), c: "#8be04a" });
        }
      }
      if (e.slow > 0) e.slow -= rdt;
      if (e.weak > 0) e.weak -= rdt;
      if (e.stun > 0) e.stun -= rdt;
      if (e.frz > 0) e.frz -= rdt;
      if (e.lure > 0) e.lure -= rdt;
      const dt = rdt * (e.stun > 0 ? 0 : e.slow > 0 ? (e.b.boss ? 0.8 : 0.55) : 1);
      e.flash -= rdt;
      e.t += dt;
      e.cd -= dt;
      const b = e.b;
      if (e.burn > 0) {
        e.burn -= rdt;
        e.bt -= rdt;
        if (Math.random() < dt * 20)
          parts.push({ x: e.x + R(7) - 3, y: e.y - 6, vx: 0, vy: -30, l: 0.4, c: "#ff8a2a", g: 0 });
        if (e.bt <= 0) {
          e.bt = 0.5;
          e.hp -= e.bd;
          nums.push({ x: e.x, y: e.y - 14, t: 0.5, s: String(e.bd), c: "#ff9a3a" });
        }
      }
      if (decoy && e.lure > 0) {
        // 残像に引きつけられている間は、分身のほうへ歩くだけ（攻撃しない）
        const lx = decoy.x - e.x,
          ly = decoy.y - e.y,
          ld = Math.hypot(lx, ly) || 1;
        if (ld > 8 && !(e.stun > 0)) move(e, (lx / ld) * e.spd * dt, (ly / ld) * e.spd * dt);
        continue;
      }
      const vx = P.x - e.x,
        vy = P.y - e.y,
        d = Math.hypot(vx, vy) || 1,
        ux = vx / d,
        uy = vy / d;
      if (d < 115) e.aware = true;
      else if (d > 230) e.aware = false;
      if (e.fleeT > 0) {
        // 臆病: 3秒逃げ、その間に少し回復する
        e.fleeT -= dt;
        move(e, -ux * e.spd * 1.4 * dt, -uy * e.spd * 1.4 * dt);
        e.hp = Math.min(e.max, e.hp + e.max * 0.03 * dt);
        if (Math.random() < dt * 8)
          parts.push({ x: e.x + R(7) - 3, y: e.y - 4, vx: 0, vy: -10, l: 0.4, c: ELITE.flee.c, g: 0 });
      } else if (e.kx || e.ky) {
        move(e, e.kx * dt, e.ky * dt);
        const f = Math.pow(0.0004, dt);
        e.kx *= f;
        e.ky *= f;
        if (Math.abs(e.kx) + Math.abs(e.ky) < 5) e.kx = e.ky = 0;
      } else if (b.ai === "hop") {
        e.hop = e.t % 1 < 0.38;
        if (e.hop)
          move(
            e,
            (e.aware ? ux * e.spd * 2.4 : Math.cos(e.t * 0.7) * 14) * dt,
            (e.aware ? uy * e.spd * 2.4 : Math.sin(e.t * 0.9) * 14) * dt,
          );
      } else if (b.ai === "fly") {
        if (e.aware) {
          e.vx += (ux * e.spd - e.vx) * 2.2 * dt + Math.cos(e.t * 7) * 110 * dt;
          e.vy += (uy * e.spd - e.vy) * 2.2 * dt + Math.sin(e.t * 5) * 110 * dt;
        } else {
          e.vx = Math.cos(e.t) * 14;
          e.vy = Math.sin(e.t * 0.7) * 14;
        }
        move(e, e.vx * dt, e.vy * dt);
      } else if (b.ai === "lunge") {
        if (e.state === 1) {
          e.wt -= dt;
          if (e.wt <= 0) {
            e.state = 2;
            e.wt = b.lt;
            sfx(180, 0.1, "sawtooth", 0.03, 120);
          }
        } else if (e.state === 2) {
          e.wt -= dt;
          move(e, e.lx * b.lv * dt, e.ly * b.lv * dt);
          if (e.wt <= 0) {
            e.state = 0;
            e.cd = 1.3;
          }
        } else if (e.aware) {
          if (d < 52 && e.cd <= 0) {
            e.state = 1;
            e.wt = b.wind;
            e.lx = ux;
            e.ly = uy;
          } else move(e, ux * e.spd * dt, uy * e.spd * dt);
        }
      } else if (b.ai === "shoot") {
        // 撃つ敵は、冒険者が立てない水・穴・溶岩の上には入らない（一方的に撃たれないように）。
        // 押されて入ってしまったら、撃たずに冒険者のほうへ出てくる
        const onHaz = hazAt(e.x, e.y);
        if (b.spd && e.aware) {
          // 近づくのはふつうの速さ。離れるのは近すぎるときだけ、ゆっくり（近い武器でも追いつけるように）
          const want = onHaz ? 1 : d > 90 ? 1 : d < 40 ? -0.35 : 0,
            mx = (ux * want * e.spd + Math.cos(e.t * 2) * 12) * dt,
            my = (uy * want * e.spd + Math.sin(e.t * 2.4) * 12) * dt;
          if (onHaz || !hazAt(e.x + mx, e.y)) move(e, mx, 0);
          if (onHaz || !hazAt(e.x, e.y + my)) move(e, 0, my);
        }
        if (e.aware && !onHaz && d < 140 && e.cd <= 0) {
          if (b.shot === "spore") {
            e.cd = 2.4;
            for (const a of [-0.35, 0, 0.35]) {
              const c = Math.cos(a),
                s = Math.sin(a);
              eshots.push({
                x: e.x,
                y: e.y - 6,
                vx: (ux * c - uy * s) * 55,
                vy: (ux * s + uy * c) * 55,
                l: 2.4,
                dmg: edmg(e),
                c: "#c9e86a",
              });
            }
            sfx(260, 0.15, "triangle", 0.03, -100);
          } else if (b.shot === "ice") {
            e.cd = 1.8;
            eshots.push({ x: e.x, y: e.y - 6, vx: ux * 90, vy: uy * 90, l: 2, dmg: edmg(e), c: "#bfe8ff", ice: 1 });
            sfx(900, 0.12, "triangle", 0.025, -500);
          } else if (b.shot === "gaze") {
            e.cd = 2.4;
            for (const sp of [70, 88, 106])
              eshots.push({ x: e.x, y: e.y - 6, vx: ux * sp, vy: uy * sp, l: 2.2, dmg: edmg(e), c: "#d070ff" });
            sfx(220, 0.2, "sine", 0.04, 180);
          } else if (b.shot === "shard") {
            e.cd = 2.8;
            const o = e.t % 2 < 1 ? 0 : Math.PI / 8;
            for (let i = 0; i < 8; i++) {
              const a = o + (i / 8) * Math.PI * 2;
              eshots.push({
                x: e.x,
                y: e.y - 6,
                vx: Math.cos(a) * 50,
                vy: Math.sin(a) * 50,
                l: 2.6,
                dmg: edmg(e),
                c: "#8fd3ff",
                ice: 1,
              });
            }
            sfx(1300, 0.15, "triangle", 0.02, -700);
          } else {
            e.cd = 1.9;
            eshots.push({ x: e.x, y: e.y - 6, vx: ux * 95, vy: uy * 95, l: 2, dmg: edmg(e), c: "#ff8a2a", fire: 1 });
            sfx(340, 0.12, "sawtooth", 0.025, -150);
          }
          e.flash = 0.08;
        }
      } else if (b.ai === "boss") bossAI(e, dt, ux, uy, d);
      else if (b.ai === "slam") {
        if (e.state === 1) {
          e.wt -= dt;
          if (e.wt <= 0) {
            e.state = 0;
            e.cd = 1.7;
            shake = Math.max(shake, 6);
            burst(e.x, e.y + 2, "#b08a74", 22, 120);
            sfx(70, 0.3, "sawtooth", 0.06, -30);
            if (d < 34 && P.inv <= 0 && P.dashT <= 0) hurt(edmg(e), ux, uy);
          }
        } else if (e.aware) {
          if (d < 38 && e.cd <= 0) {
            e.state = 1;
            e.wt = 0.75;
          } else move(e, ux * e.spd * dt, uy * e.spd * dt);
        }
      }
      if (e.elite) eliteAct(e, dt, d, ux, uy);
      if (Math.abs(vx) > 3 && e.state !== 2) e.face = vx > 0 ? 1 : -1;
      // 触れただけなら1。突進中（ボスは突進の技）だけ、その敵の攻撃力
      if (d < e.r + 5 && !(e.z > 4) && !(e.stun > 0) && P.inv <= 0 && P.dashT <= 0 && mode === "play")
        hurt(e.state === 2 || (b.boss && e.mv === "charge" && e.ph === 1) ? edmg(e) : 1, ux, uy);
    }
    reap();
    evTick(dt);
    for (const s of eshots) {
      s.l -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (tileAt(s.x, s.y) === 1) s.l = 0;
      // 当たったあとの無敵の間に重なった弾は消す（続けて当たり続けないように）。回避中はすり抜ける
      if (s.l > 0 && P.inv > 0 && P.dashT <= 0 && Math.hypot(s.x - P.x, s.y - (P.y - 4)) < 6) {
        s.l = 0;
        burst(s.x, s.y, s.c, 4, 30);
      }
      if (s.l > 0 && Math.hypot(s.x - P.x, s.y - (P.y - 4)) < 6 && P.inv <= 0 && P.dashT <= 0 && mode === "play") {
        s.l = 0;
        const l = Math.hypot(s.vx, s.vy);
        hurt(s.dmg, s.vx / l, s.vy / l);
        if (s.ice && mode === "play") {
          P.chill = 1.6;
          log("体が冷えて、動きが遅くなった", "#bfe8ff");
        }
      }
    }
    eshots = eshots.filter((s) => s.l > 0);
    for (const c of coins) {
      c.t += dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vx *= Math.pow(0.02, dt);
      c.vy *= Math.pow(0.02, dt);
      if (solid(c.x, c.y)) {
        c.x -= c.vx * dt * 2;
        c.y -= c.vy * dt * 2;
        c.vx = c.vy = 0;
      }
      const d = Math.hypot(P.x - c.x, P.y - c.y);
      if (d < 30 && c.t > 0.25) {
        c.x += ((P.x - c.x) / d) * 130 * dt;
        c.y += ((P.y - c.y) / d) * 130 * dt;
      }
      if (d < 7 && c.t > 0.25) {
        c.dead = true;
        const v = Math.round(c.v * (1 + ST.gold / 100));
        P.gold += v;
        nums.push({ x: P.x + R(9) - 4, y: P.y - 18, t: 0.5, s: "+" + v, c: "#ffd36b" });
        sfx(1200 + R(300), 0.05, "square", 0.02, 400);
      }
    }
    coins = coins.filter((c) => !c.dead);
    for (const it of items) {
      it.t += dt;
      it.x += it.vx * dt;
      it.y += it.vy * dt;
      it.vx *= Math.pow(0.02, dt);
      it.vy *= Math.pow(0.02, dt);
      if (solid(it.x, it.y)) {
        it.x -= it.vx * dt * 2;
        it.y -= it.vy * dt * 2;
        it.vx = it.vy = 0;
      }
      if (it.t > 0.5 && Math.hypot(P.x - it.x, P.y - it.y) < 13) {
        it.dead = true;
        pickItem(it);
      }
    }
    items = items.filter((i) => !i.dead);
    const o = nearest(),
      pr = $("#prompt");
    if (o && (o.kind === "tomb" || o.kind === "portal" || o.kind === "stairs")) tip(o.kind);
    if (P.hp <= 2 && P.pot > 0 && P.hp < ST.max) tip("potion");
    if (o) {
      pr.style.display = "block";
      pr.innerHTML =
        o.kind === "stairs"
          ? `<kbd>E</kbd> 金 ${P.gold}・武器 ${P.bag.length} 本を持ったまま 地下${floor + 1}階へ`
          : o.kind === "portal"
            ? `<kbd>E</kbd> 地上へ帰る（金 ${P.gold}・武器 ${P.bag.length} 本を持ち帰る）`
            : o.kind === "altar"
              ? o.tier === "curse"
                ? "<kbd>E</kbd> 代償の祭壇に祈る（最大ハート −1 で大きな祝福）"
                : !o.opts && !blessLeft()
                  ? "<kbd>E</kbd> 祭壇を調べる（授かれる祝福はもう残っていない）"
                  : `<kbd>E</kbd> ${o.tier === "boss" ? "ボスの" : ""}祭壇に祈る（祝福を選ぶ）`
              : o.kind === "ev"
                ? {
                    shop: "<kbd>E</kbd> 行商人と話す（買い物）",
                    trial: "<kbd>E</kbd> 試練の石に触れる（試練を始める）",
                    fount: "<kbd>E</kbd> 癒しの泉の水を飲む",
                    cchest: "<kbd>E</kbd> 呪われた宝箱を開ける（守り手が出る）",
                  }[o.t]
                : o.kind === "chest"
                  ? "<kbd>E</kbd> 宝箱を開ける"
                  : "<kbd>E</kbd> 墓標を調べる";
    } else pr.style.display = "none";
  }
  function updFx(dt) {
    for (const p of parts) {
      p.l -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.g * dt;
    }
    parts = parts.filter((p) => p.l > 0);
    for (const n of nums) {
      n.t -= dt;
      n.y -= 22 * dt;
    }
    nums = nums.filter((n) => n.t > 0);
    for (const b of bolts) b.t -= dt;
    bolts = bolts.filter((b) => b.t > 0);
    if (slash) {
      slash.t -= dt;
      if (slash.t <= 0) slash = null;
    }
    for (const k of sparks) k.t -= dt;
    sparks = sparks.filter((k) => k.t > 0);
    for (const g of rings) g.t += dt;
    rings = rings.filter((g) => g.t < g.T);
    const tx = P.x - VW / 2,
      ty = P.y - VH / 2;
    cam.x += (tx - cam.x) * Math.min(1, dt * 7);
    cam.y += (ty - cam.y) * Math.min(1, dt * 7);
  }

  /* ---------- draw ---------- */
  const DIG = [
    "111101101101111",
    "010110010010111",
    "111001111100111",
    "111001111001111",
    "101101111001001",
    "111100111001111",
    "111100111101111",
    "111001001001001",
    "111101111101111",
    "111101111001111",
  ];
  function drawNum(s, x, y, c) {
    x = Math.round(x - s.length * 2);
    y = Math.round(y);
    for (const pass of [0, 1])
      for (let k = 0; k < s.length; k++) {
        const p = s[k] === "+" ? "000010111010000" : DIG[+s[k]];
        if (!p) continue;
        for (let b = 0; b < 15; b++)
          if (p[b] === "1") {
            const bx = x + k * 4 + (b % 3),
              by = y + ((b / 3) | 0);
            if (pass === 0) {
              ctx.fillStyle = "#000";
              ctx.fillRect(bx - 1, by - 1, 3, 3);
            } else {
              ctx.fillStyle = c;
              ctx.fillRect(bx, by, 1, 1);
            }
          }
      }
  }
  function shadow(x, y, w) {
    ctx.fillStyle = "rgba(0,0,0,.4)";
    ctx.beginPath();
    ctx.ellipse(x, y, w, w * 0.35, 0, 0, 6.3);
    ctx.fill();
  }
  // 1ドットずつ置く。斜めの武器もぼやけずにドット絵のまま描ける
  function dot(c, x, y) {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  function drawSpear(x, y, a, k) {
    // 突き出して（0〜0.3）、止めて、戻す（0.7〜1）。腕を伸ばして槍を持つので、体と槍は離れない
    const ext = (k < 0.3 ? k / 0.3 : k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3) * (has("nagayari") ? 24 : 12),
      c = Math.cos(a),
      s = Math.sin(a),
      L = 24,
      wp = WPS[P.w.rar],
      bx = x + c * (3 + ext),
      by = y + s * (3 + ext);
    wind(x, y, c, s, 0.55 - k);
    arm(x, y, c, s, 3, 3 + ext);
    for (let i = 0; i < L; i++)
      dot(i < L - 3 ? (i % 6 === 5 ? wp.d : wp.h) : i < L - 1 ? wp.s : wp.S, bx - c * 4 + c * i, by - s * 4 + s * i);
    dot(handC(), bx, by + 1);
    const tx = bx + c * (L - 7),
      ty = by + s * (L - 7);
    dot(wp.S, tx - s, ty + c);
    dot(wp.S, tx + s, ty - c);
  }
  // 体の後ろへ流れる風の線（槍・剣・弓で共通）
  function wind(x, y, c, s, al) {
    if (al <= 0) return;
    for (const j of [-3, 0, 3])
      for (let i = 2; i < 9 - Math.abs(j); i++) dot(`rgba(236,228,208,${al})`, x - c * i - s * j, y - s * i + c * j);
  }
  // 体から手までの腕（袖の色）
  function arm(x, y, c, s, from, to) {
    for (let i = from; i <= to; i++) dot(armC(), x + c * i, y + s * i + 1);
  }
  function drawSword(x, y, a, k, sw) {
    // 振りかぶる（0〜0.2）→ 一気に振り抜く（0.2〜0.5）→ 振り抜いた形で止める
    const a0 = a - 1.3 * sw,
      back = a0 - 0.5 * sw,
      q = k < 0.2 ? 0 : Math.min(1, (k - 0.2) / 0.3),
      e = 1 - (1 - q) * (1 - q),
      cur = k < 0.2 ? a0 - (0.5 * sw * k) / 0.2 : back + (2.6 + 0.5) * sw * e,
      fade = 1 - Math.max(0, k - 0.5) * 1.6,
      N = 6,
      wp = WPS[P.w.rar];
    // 振り始めの線（a0）を越えた分だけ軌跡を描く。越える前に描くと弧が逆回りで円になる
    if (k >= 0.2 && (cur - a0) * sw > 0.05) {
      const span = cur - a0;
      for (let n = 0; n < N; n++) {
        const t0 = n / N,
          t1 = (n + 1) / N,
          al = t1 * fade,
          r0 = 15 - t1 * 7;
        if (al <= 0) continue;
        const ring = (ri, ro, col) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(x, y, ro, a0 + span * t0, a0 + span * t1, sw < 0);
          ctx.arc(x, y, ri, a0 + span * t1, a0 + span * t0, sw > 0);
          ctx.closePath();
          ctx.fill();
        };
        ring(r0, 17, `rgba(${wp.tr},${al * 0.45})`);
        ring(17, 19.5, `rgba(255,255,255,${al * 0.9})`);
      }
      wind(x, y, Math.cos(a), Math.sin(a), 0.6 - (k - 0.2) * 1.2);
    }
    const c = Math.cos(cur),
      s = Math.sin(cur),
      reach = k < 0.2 ? 3 : 3 + e * 2;
    arm(x, y, c, s, 2, reach);
    for (let i = 0; i < 16; i++)
      dot(i < 3 ? wp.h : i === 3 ? wp.g : i === 15 ? wp.S : wp.s, x + c * (reach + i), y + s * (reach + i));
    const gx = x + c * (reach + 3),
      gy = y + s * (reach + 3);
    dot(wp.g, gx - s, gy + c);
    dot(wp.g, gx + s, gy - c);
    dot(handC(), x + c * reach, y + s * reach + 1);
    // 振り始めの刃先が光る
    if (k >= 0.2 && k < 0.35) dot("#ffffff", x + c * (reach + 16), y + s * (reach + 16));
  }
  function drawBow(x, y, a, k) {
    // 弦を引き絞る（0〜0.32、矢をつがえる）→ 放す。弦がはね、弓の前が光る
    const c = Math.cos(a),
      s = Math.sin(a),
      rel = 0.32,
      draw = k < rel ? Math.min(1, k / 0.25) : 0,
      pull = k < rel ? 1 + draw * 4 : k < rel + 0.15 ? -2 : k < rel + 0.3 ? 1 : 0,
      bx = x + c * 3,
      by = y + s * 3,
      wp = WPS[P.w.rar];
    for (let t = -1.05; t <= 1.06; t += 0.1)
      dot(Math.abs(t) > 0.85 ? wp.g : wp.h, bx + Math.cos(a + t) * 6, by + Math.sin(a + t) * 6);
    const e1x = bx + Math.cos(a - 1.05) * 6,
      e1y = by + Math.sin(a - 1.05) * 6,
      e2x = bx + Math.cos(a + 1.05) * 6,
      e2y = by + Math.sin(a + 1.05) * 6,
      mx = (e1x + e2x) / 2 - c * pull,
      my = (e1y + e2y) / 2 - s * pull;
    for (let t = 0; t <= 1; t += 0.12) {
      dot(wp.w, e1x + (mx - e1x) * t, e1y + (my - e1y) * t);
      dot(wp.w, e2x + (mx - e2x) * t, e2y + (my - e2y) * t);
    }
    if (k < rel) {
      // つがえた矢と、弦を引く手
      for (let i = 0; i < 11; i++) dot(i > 8 ? wp.s : "#c8a070", mx + c * i, my + s * i);
      dot("#d0483c", mx + c - s, my + s + c);
      dot("#f4f0e0", mx + c + s, my + s - c);
      dot(handC(), mx, my);
      if (draw >= 1) dot("#ffffff", mx + c * 10, my + s * 10);
    } else {
      wind(x, y, c, s, 0.6 - (k - rel) * 1.4);
      if (k < rel + 0.12) {
        const fx = bx + c * 8,
          fy = by + s * 8;
        ctx.fillStyle = "rgba(255,255,255,.85)";
        ctx.fillRect(Math.round(fx - 1), Math.round(fy - 1), 3, 3);
        dot("#ffe08a", fx - s * 3, fy + c * 3);
        dot("#ffe08a", fx + s * 3, fy - c * 3);
      }
    }
  }
  // 攻撃中の体の動き：剣と槍は前へ踏み込み、弓は放した反動で少し下がる
  function lunge(atk) {
    const k = 1 - atk.t / ATK_T[atk.type];
    if (atk.type === "bow") return k > 0.32 && k < 0.6 ? -1 : 0;
    if (atk.type === "sword") return k < 0.2 ? -1 : k < 0.7 ? 2 : 1;
    return k < 0.7 ? 2 : 1;
  }
  function drawAtk(atk, x, y) {
    const k = 1 - atk.t / ATK_T[atk.type],
      hy = y - 5;
    if (atk.type === "spear") drawSpear(x, hy, atk.a, k);
    else if (atk.type === "sword") drawSword(x, hy, atk.a, k, atk.sw);
    else drawBow(x, hy, atk.a, k);
  }
  // 祭壇: 石の台と、上に浮かぶ光の玉（ふつうは白青・ボスは金・代償は赤）。使ったら玉が消える
  const ALT_C = { normal: "#bfe0ff", boss: "#ffd36b", curse: "#ff5f6f" };
  function drawAltar(o, x, y) {
    x = Math.round(x);
    y = Math.round(y);
    shadow(x, y + 4, 8);
    ctx.fillStyle = "#3a3448";
    ctx.fillRect(x - 7, y - 2, 14, 6);
    ctx.fillStyle = "#5a5268";
    ctx.fillRect(x - 6, y - 6, 12, 4);
    ctx.fillRect(x - 4, y - 2, 8, 5);
    ctx.fillStyle = "#7a7090";
    ctx.fillRect(x - 6, y - 6, 12, 1);
    ctx.fillStyle = o.tier === "curse" ? "#6a2030" : "#2a2438";
    ctx.fillRect(x - 2, y - 1, 4, 3);
    if (o.used) return;
    const c = ALT_C[o.tier],
      b = Math.round(Math.sin(time * 3) * 1.5);
    ctx.fillStyle = c;
    ctx.fillRect(x - 2, y - 13 + b, 5, 5);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x - 1, y - 12 + b, 2, 2);
    if (Math.random() < 0.15) parts.push({ x: o.x + R(9) - 4, y: o.y - 10, vx: 0, vy: -20, l: 0.6, c, g: 0 });
  }
  // 部屋の出来事の見た目
  function drawEv(o, x, y) {
    x = Math.round(x);
    y = Math.round(y);
    const c = EVS[o.t].c;
    if (o.t === "shop") {
      // 行商人: 緑の外套と頭巾、背中の荷、手に提げたランタン
      shadow(x, y + 4, 7);
      ctx.fillStyle = "#5a4030";
      ctx.fillRect(x + 2, y - 11, 6, 9);
      ctx.fillStyle = "#7a5a40";
      ctx.fillRect(x + 3, y - 10, 4, 3);
      ctx.fillStyle = "#3a5a4a";
      ctx.fillRect(x - 5, y - 8, 9, 11);
      ctx.fillRect(x - 4, y - 14, 7, 7);
      ctx.fillStyle = "#4e7560";
      ctx.fillRect(x - 4, y - 8, 2, 10);
      ctx.fillRect(x - 4, y - 14, 7, 1);
      ctx.fillStyle = "#151018";
      ctx.fillRect(x - 3, y - 12, 5, 4);
      ctx.fillStyle = "#ffe08a";
      ctx.fillRect(x - 2, y - 11, 1, 1);
      ctx.fillRect(x + 1, y - 11, 1, 1);
      const b = Math.round(Math.sin(time * 2) * 0.6);
      ctx.fillStyle = "#3a3448";
      ctx.fillRect(x - 8, y - 4 + b, 3, 1);
      ctx.fillStyle = c;
      ctx.fillRect(x - 8, y - 3 + b, 3, 3);
      return;
    }
    if (o.t === "fount") {
      // 癒しの泉: 石の水盤。飲むと水が消える
      shadow(x, y + 5, 10);
      ctx.fillStyle = "#3a3448";
      ctx.fillRect(x - 9, y - 3, 18, 7);
      ctx.fillStyle = "#5a5268";
      ctx.fillRect(x - 8, y - 4, 16, 2);
      ctx.fillStyle = o.used ? "#2a2438" : "#2f8f86";
      ctx.fillRect(x - 7, y - 2, 14, 4);
      if (!o.used) {
        ctx.fillStyle = c;
        ctx.fillRect(x - 6 + Math.round((Math.sin(time * 2) + 1) * 4), y - 2, 2, 1);
        ctx.fillRect(x + 3 - Math.round((Math.sin(time * 1.6) + 1) * 3), y, 2, 1);
        if (Math.random() < 0.12) parts.push({ x: o.x + R(13) - 6, y: o.y - 3, vx: 0, vy: -16, l: 0.6, c, g: 0 });
      }
      return;
    }
    if (o.t === "trial") {
      // 試練の石: 赤い印の刻まれた石柱。試練の間は足元に赤い輪
      if (o.on) {
        ctx.strokeStyle = c;
        ctx.globalAlpha = 0.35 + Math.sin(time * 6) * 0.2;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(x, y + 2, 64, 30, 0, 0, 6.3);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      shadow(x, y + 4, 6);
      ctx.fillStyle = "#3a3448";
      ctx.fillRect(x - 5, y - 1, 10, 5);
      ctx.fillStyle = "#4a4458";
      ctx.fillRect(x - 3, y - 16, 6, 16);
      ctx.fillStyle = "#5e5870";
      ctx.fillRect(x - 3, y - 16, 2, 16);
      ctx.fillStyle = o.done
        ? "#ffd36b"
        : o.used && !o.on
          ? "#2a2438"
          : o.on && Math.floor(time * 8) % 2
            ? "#ffffff"
            : c;
      ctx.fillRect(x - 1, y - 13, 2, 2);
      ctx.fillRect(x - 1, y - 9, 2, 4);
      if (!o.used && Math.random() < 0.1)
        parts.push({ x: o.x + R(7) - 3, y: o.y - 12, vx: 0, vy: -14, l: 0.6, c, g: 0 });
      return;
    }
    // 呪われた宝箱: 紫の鎖を巻いた宝箱。守り手を倒しきると開く
    shadow(x, y + 4, 7);
    ctx.drawImage(o.done ? CHO : CH, x - 8, y - 12);
    if (!o.done) {
      ctx.fillStyle = o.on && Math.floor(time * 8) % 2 ? "#ffffff" : c;
      ctx.fillRect(x - 7, y - 6, 14, 1);
      ctx.fillRect(x - 1, y - 10, 2, 10);
      ctx.fillStyle = "#2a1a3a";
      ctx.fillRect(x - 1, y - 6, 2, 2);
      if (Math.random() < 0.1) parts.push({ x: o.x + R(13) - 6, y: o.y - 6, vx: 0, vy: -14, l: 0.6, c, g: 0 });
    }
  }
  // 刻印の状態の印。気絶は頭の上を回る星、弱体は紫の下向きの印、鈍足は足元の青い線
  function foeMarks(o, x, y) {
    const top = y - (o.b.boss ? o.b.size : o.b.big ? 24 : 16) - 1;
    if (o.stun > 0)
      for (let i = 0; i < 2; i++) {
        const a = time * 8 + i * Math.PI;
        dot("#ffe14a", x + Math.cos(a) * 5, top + Math.sin(a) * 1.5);
      }
    if (!o.elite && foes.some((g) => elHas(g, "guard") && !g.dead && Math.hypot(g.x - o.x, g.y - o.y) < 50)) {
      // 守りのエリートに守られている印（青い小さな盾）
      ctx.fillStyle = ELITE.guard.c;
      ctx.fillRect(Math.round(x + 5), Math.round(top + 2), 3, 2);
      ctx.fillRect(Math.round(x + 6), Math.round(top + 4), 1, 1);
    }
    if (o.frz > 0) {
      ctx.fillStyle = "rgba(170,220,255,.38)";
      ctx.fillRect(Math.round(x - 6), Math.round(top + 3), 12, Math.round(y - top));
    }
    if (o.weak > 0) {
      dot("#c77dff", x - 1, top - 3);
      dot("#c77dff", x + 1, top - 3);
      dot("#c77dff", x, top - 2);
    }
    if (o.slow > 0) {
      ctx.fillStyle = "rgba(120,190,255,.8)";
      ctx.fillRect(Math.round(x - 4), Math.round(y + 5), 3, 1);
      ctx.fillRect(Math.round(x + 1), Math.round(y + 5), 3, 1);
    }
  }
  function blit(s, x, y, face, white, w = 16, h = 16) {
    const img = white ? (face < 0 ? s.wf : s.w) : face < 0 ? s.f : s.n;
    ctx.drawImage(img, Math.round(x - w / 2), Math.round(y - h + 4), w, h);
  }
  function drawTile(i, j, x, y, A) {
    const t = map[j][i];
    if (t === 1) {
      if (j + 1 < MH && map[j + 1][i] !== 1) {
        ctx.drawImage(A.tiles.wall[hash(i, j) % 6 === 0 ? 1 : 0], x, y);
        return;
      }
      ctx.fillStyle = A.top;
      ctx.fillRect(x, y, T, T);
      ctx.fillStyle = A.edge;
      if (j + 2 < MH && map[j + 1][i] === 1 && map[j + 2][i] !== 1) ctx.fillRect(x, y + 14, T, 2);
      if (i > 0 && map[j][i - 1] !== 1) ctx.fillRect(x, y, 2, T);
      if (i + 1 < MW && map[j][i + 1] !== 1) ctx.fillRect(x + 14, y, 2, T);
      if (j > 0 && map[j - 1][i] !== 1) ctx.fillRect(x, y, T, 2);
      return;
    }
    if (t === 0 && ice && ice[j][i]) {
      // 氷の床。斜めの光の筋がゆっくり流れる
      ctx.fillStyle = "#3d6a8c";
      ctx.fillRect(x, y, T, T);
      ctx.fillStyle = "#4f80a4";
      ctx.fillRect(x + 1, y + 1, T - 2, T - 2);
      const h = hash(i, j);
      ctx.fillStyle = "#86bde0";
      ctx.fillRect(x + (h % 9) + 2, y + 3, 4, 1);
      ctx.fillRect(x + ((h >> 4) % 7) + 3, y + 10, 3, 1);
      const sh = ((time * 6 + i * 4 + j * 4) | 0) % 40;
      if (sh < 12) {
        ctx.fillStyle = "rgba(230,248,255,.35)";
        ctx.fillRect(x + sh, y + 12 - sh, 2, 2);
      }
      if (j > 0 && !(map[j - 1][i] === 0 && ice[j - 1][i])) {
        ctx.fillStyle = "#a9d8f0";
        ctx.fillRect(x, y, T, 1);
      }
    } else if (t === 0) {
      const h = hash(i, j) % 10;
      ctx.drawImage(A.tiles.floor[h < 6 ? 0 : h < 8 ? 1 : h < 9 ? 2 : 3], x, y);
    } else if (t === 2 && A.chasm) {
      // 底の見えない裂け目
      ctx.fillStyle = "#020104";
      ctx.fillRect(x, y, T, T);
      const h = hash(i, j),
        o = (time * 3 + (h % 40)) % 40;
      if (o < 16) {
        ctx.fillStyle = "#2a1840";
        ctx.fillRect(x + (h % 13), y + o, 1, 1);
      }
      if (j > 0 && map[j - 1][i] !== 2) {
        ctx.fillStyle = "#3c2e56";
        ctx.fillRect(x, y, T, 1);
        ctx.fillStyle = "#14101b";
        ctx.fillRect(x, y + 1, T, 3);
      }
    } else if (t === 2) {
      ctx.fillStyle = "#0f3044";
      ctx.fillRect(x, y, T, T);
      const o = (time * 5 + i * 5 + j * 3) | 0;
      ctx.fillStyle = "#1d5577";
      ctx.fillRect(x + ((o + j * 4) % 13), y + 4, 3, 1);
      ctx.fillRect(x + ((o * 2 + i * 7) % 13), y + 11, 3, 1);
      ctx.fillStyle = "#2f7fa0";
      ctx.fillRect(x + ((o * 3 + i) % 15), y + 8, 1, 1);
      if (j > 0 && map[j - 1][i] !== 2) {
        ctx.fillStyle = "#3a8aa8";
        ctx.fillRect(x, y, T, 1);
      }
    } else {
      ctx.fillStyle = "#a8300c";
      ctx.fillRect(x, y, T, T);
      const h = hash(i, j);
      for (let k = 0; k < 3; k++) {
        const bx = (h >> (k * 4)) % 12,
          by = (h >> (k * 4 + 2)) % 12,
          p = Math.sin(time * 2 + k + i) > 0;
        ctx.fillStyle = p ? "#ff7a1a" : "#e8551a";
        ctx.fillRect(x + bx, y + by, 4, 3);
        ctx.fillStyle = "#ffd36b";
        ctx.fillRect(x + bx + 1, y + by + 1, p ? 2 : 1, 1);
      }
      if (j > 0 && map[j - 1][i] !== 3) {
        ctx.fillStyle = "#4a1608";
        ctx.fillRect(x, y, T, 2);
      }
    }
    if (j > 0 && map[j - 1][i] === 1) {
      ctx.fillStyle = "rgba(0,0,0,.45)";
      ctx.fillRect(x, y, T, 5);
    }
  }
  function drawLamp(t, ox, oy, A) {
    const x = Math.round(t.x - ox),
      y = Math.round(t.y - oy),
      f = Math.sin(time * 13 + t.p) > 0 ? 1 : 0;
    if (A.lamp === "shroom") {
      ctx.fillStyle = "#d8f0e6";
      ctx.fillRect(x - 3, y + 1, 1, 4);
      ctx.fillRect(x + 2, y - 1, 1, 5);
      ctx.fillStyle = "#4fd8b8";
      ctx.fillRect(x - 5, y - 1, 5, 2);
      ctx.fillRect(x, y - 3, 5, 2);
      ctx.fillStyle = "#bfffe8";
      ctx.fillRect(x - 4, y - 1, 1, 1);
      ctx.fillRect(x + 1, y - 3, 1, 1);
      return;
    }
    if (A.lamp === "void") {
      // 黒い石柱に紫の炎
      ctx.fillStyle = "#120a1c";
      ctx.fillRect(x - 2, y, 5, 5);
      ctx.fillStyle = "#3c2e56";
      ctx.fillRect(x - 2, y, 5, 1);
      ctx.fillStyle = "#6a3aa8";
      ctx.fillRect(x - 2, y - 4 - f, 5, 4 + f);
      ctx.fillStyle = "#d070ff";
      ctx.fillRect(x - 1, y - 3 - f, 3, 3);
      ctx.fillStyle = "#f4dcff";
      ctx.fillRect(x, y - 2, 1, 1);
      return;
    }
    if (A.lamp === "crystal") {
      // 燭台に青い炎のろうそく
      ctx.fillStyle = "#4a5068";
      ctx.fillRect(x - 3, y + 3, 7, 2);
      ctx.fillRect(x, y, 1, 3);
      ctx.fillStyle = "#dfe9f2";
      ctx.fillRect(x - 1, y - 2, 3, 3);
      ctx.fillStyle = "#5ab4ff";
      ctx.fillRect(x - 1, y - 5 - f, 3, 3 + f);
      ctx.fillStyle = "#e6f8ff";
      ctx.fillRect(x, y - 4 - f, 1, 2);
      return;
    }
    const big = A.lamp === "brazier";
    ctx.fillStyle = "#3b2a1e";
    ctx.fillRect(x - 1, y, 3, 5);
    ctx.fillStyle = big ? "#2a1a14" : "#5a3f2a";
    ctx.fillRect(x - (big ? 3 : 2), y, big ? 7 : 5, big ? 2 : 1);
    ctx.fillStyle = big ? "#ff4a1a" : "#ff7a2a";
    ctx.fillRect(x - 2, y - 4 - f - (big ? 2 : 0), 5, 4 + f + (big ? 2 : 0));
    ctx.fillStyle = "#ffd36b";
    ctx.fillRect(x - 1, y - 3 - f, 3, 3);
    ctx.fillStyle = "#fff6d8";
    ctx.fillRect(x, y - 2, 1, 1);
  }
  function draw() {
    const A = AREAS[area];
    const sk = calm ? 0 : shake;
    const ox = Math.round(cam.x + (Math.random() - 0.5) * sk),
      oy = Math.round(cam.y + (Math.random() - 0.5) * sk);
    ctx.fillStyle = "#07050a";
    ctx.fillRect(0, 0, VW, VH);
    const i0 = Math.max(0, Math.floor(ox / T)),
      i1 = Math.min(MW - 1, Math.floor((ox + VW) / T)),
      j0 = Math.max(0, Math.floor(oy / T)),
      j1 = Math.min(MH - 1, Math.floor((oy + VH) / T));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) drawTile(i, j, i * T - ox, j * T - oy, A);
    if (stairs) {
      const x = stairs.x - 8 - ox,
        y = stairs.y - 8 - oy;
      ctx.fillStyle = "#5a4c6a";
      ctx.fillRect(x, y, 16, 16);
      ctx.fillStyle = "#08060b";
      ctx.fillRect(x + 2, y + 2, 12, 12);
      for (let k = 0; k < 4; k++) {
        ctx.fillStyle = k % 2 ? "#2a2235" : "#3a3046";
        ctx.fillRect(x + 2 + k, y + 3 + k * 3, 12 - k * 2, 2);
      }
    }
    if (portal) {
      const x = portal.x - ox,
        y = portal.y - oy,
        p = Math.sin(time * 4);
      ctx.fillStyle = "rgba(60,140,210,.35)";
      ctx.beginPath();
      ctx.ellipse(x, y + 2, 10, 4, 0, 0, 6.3);
      ctx.fill();
      ctx.strokeStyle = "#8fd3ff";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(x, y + 2, 9 + p, 3.5 + p * 0.4, 0, 0, 6.3);
      ctx.stroke();
      ctx.fillStyle = "#d7f1ff";
      ctx.fillRect(x - 1, y - 6 + Math.round(p * 2), 2, 2);
    }
    for (const w of warns) {
      const x = w.x - ox,
        y = w.y - oy,
        p = 1 - w.t / w.max;
      ctx.fillStyle = `rgba(255,50,30,${0.12 + p * 0.18})`;
      ctx.beginPath();
      ctx.ellipse(x, y, w.r, w.r * 0.6, 0, 0, 6.3);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,90,60,.8)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(x, y, w.r * p, w.r * 0.6 * p, 0, 0, 6.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x, y, w.r, w.r * 0.6, 0, 0, 6.3);
      ctx.stroke();
      if (w.ice && p > 0.45) {
        // 落ちてくるつらら
        const fy = Math.round(y - (1 - p) * 90);
        ctx.fillStyle = "#bfe8ff";
        ctx.fillRect(x - 2, fy - 10, 5, 6);
        ctx.fillRect(x - 1, fy - 4, 3, 3);
        ctx.fillStyle = "#e6f8ff";
        ctx.fillRect(x, fy - 1, 1, 2);
      }
    }
    for (const g of decor) {
      ctx.globalAlpha = 0.75;
      ctx.drawImage(TB, Math.round(g.x - 5 - ox), Math.round(g.y - 8 - oy), 10, 10);
      ctx.globalAlpha = 1;
    }
    for (const t of torches) drawLamp(t, ox, oy, A);
    for (const it of items) {
      const x = Math.round(it.x - ox),
        y = Math.round(it.y - oy);
      if (it.w.rar >= 2) {
        // 光の柱。秘宝は太く高く、伝説は画面の上まで届く
        const b = it.w.rar - 2,
          h = [40, 70, 220][b],
          wd = [3, 5, 9][b];
        ctx.fillStyle = RCOL[it.w.rar];
        ctx.globalAlpha = 0.25 + Math.sin(time * 5) * 0.1 + b * 0.05;
        ctx.fillRect(x - (wd >> 1), y - h, wd, h);
        if (b) ctx.fillRect(x - (wd >> 2), y - h, (wd >> 1) | 1, h);
        ctx.globalAlpha = 1;
        if (b === 2) {
          // 足元で回る金の輪
          ctx.strokeStyle = RCOL[4];
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(x, y + 3, 10 + Math.sin(time * 4) * 2, 4, 0, time * 3, time * 3 + 4.5);
          ctx.stroke();
        }
      }
      shadow(x, y + 3, 5);
      ctx.drawImage(iconOf(it.w).n, x - 8, y - 14 + Math.round(Math.sin(time * 4 + it.x) * 1.5));
    }
    const list = [
      ...tombs.map((o) => ({ o, k: "t" })),
      ...chests.map((o) => ({ o, k: "h" })),
      ...altars.map((o) => ({ o, k: "a" })),
      ...evs.map((o) => ({ o, k: "v" })),
      ...(decoy ? [{ o: decoy, k: "d" }] : []),
      ...coins.map((o) => ({ o, k: "c" })),
      ...foes.map((o) => ({ o, k: "e" })),
      { o: P, k: "p" },
    ].sort((a, b) => a.o.y - b.o.y);
    for (const { o, k } of list) {
      let x = o.x - ox,
        y = o.y - oy;
      ctx.globalAlpha = 1;
      if (k === "t") {
        ctx.drawImage(
          o.own ? graveOf(o.own.style) : o.real ? otherGraveOf(o.style) : TB,
          Math.round(x - 8),
          Math.round(y - 12),
        );
        if (!o.taken) {
          ctx.fillStyle = o.own ? "#ffb347" : "#8fd3ff";
          ctx.fillRect(Math.round(x), Math.round(y - 16 + Math.sin(time * 3 + o.x) * 2), 2, 2);
        }
      } else if (k === "a") {
        drawAltar(o, x, y);
      } else if (k === "v") {
        drawEv(o, x, y);
      } else if (k === "d") {
        // 残像の分身（半透明で点滅）
        ctx.globalAlpha = 0.35 + Math.sin(time * 20) * 0.15;
        blit(PLS[skinOf().k][o.dir][0], x, y, o.dir === "s" ? o.face : 1, false);
        ctx.globalAlpha = 1;
      } else if (k === "h") {
        shadow(x, y + 4, 7);
        ctx.drawImage(o.open ? CHO : CH, Math.round(x - 8), Math.round(y - 12));
      } else if (k === "c") {
        const b = Math.round(Math.abs(Math.sin(o.t * 5)) * 1.5);
        ctx.fillStyle = "#8a5f1d";
        ctx.fillRect(Math.round(x - 2), Math.round(y - 3 - b), 4, 4);
        ctx.fillStyle = "#ffd36b";
        ctx.fillRect(Math.round(x - 2), Math.round(y - 3 - b), 3, 3);
        ctx.fillStyle = "#fff6d8";
        ctx.fillRect(Math.round(x - 1), Math.round(y - 2 - b), 1, 1);
      } else if (k === "e") {
        const b = o.b,
          wh =
            o.flash > 0 ||
            (o.state === 1 && Math.floor(time * 16) % 2 === 0) ||
            (b.boss && o.mv !== "walk" && o.ph === 0 && o.wt < 0.3 && Math.floor(time * 16) % 2 === 0);
        foeMarks(o, x, y);
        if (o.elite) {
          // エリート: 足元に特性の色の輪がゆっくり脈打ち、体を1.3倍で描く
          const c = elC(o);
          ctx.strokeStyle = c;
          ctx.globalAlpha = 0.5 + Math.sin(time * 5) * 0.25;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(x, y + 4, 10, 4, 0, 0, 6.3);
          ctx.stroke();
          ctx.globalAlpha = 1;
          if (Math.random() < 0.2) parts.push({ x: o.x + R(13) - 6, y: o.y - R(14), vx: 0, vy: -14, l: 0.5, c, g: 0 });
          ctx.save();
          ctx.translate(x, y + 4);
          ctx.scale(1.3, 1.3);
          ctx.translate(-x, -(y + 4));
        }
        if (b.boss) {
          if (o.mv === "charge" && o.ph === 0) {
            ctx.strokeStyle = `rgba(255,60,40,${0.3 + Math.sin(time * 30) * 0.2})`;
            ctx.lineWidth = o.r;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + o.lx * 150, y + o.ly * 150);
            ctx.stroke();
          }
          shadow(x, y + 4, b.size * (o.z > 4 ? 0.22 : 0.32));
          // 消えて現れる技の間は、薄く見せる
          if (o.mv === "blink" && o.ph === 0) ctx.globalAlpha = 0.3;
          blit(b.s, x, y - (o.z || 0), o.face, wh, b.size, b.size);
          ctx.globalAlpha = 1;
          continue;
        }
        if (b.lurk && o.state === 0 && o.flash <= 0) {
          // 潜んでいる間は、床の穴と目だけ
          ctx.fillStyle = "#05030a";
          ctx.beginPath();
          ctx.ellipse(x, y + 2, 7, 3, 0, 0, 6.3);
          ctx.fill();
          if (Math.floor(o.t * 1.3) % 4 !== 0) {
            ctx.fillStyle = "#d070ff";
            ctx.fillRect(Math.round(x - 3), Math.round(y), 1, 1);
            ctx.fillRect(Math.round(x + 2), Math.round(y), 1, 1);
          }
          continue;
        }
        // 影は、近づかないとほとんど見えない
        if (b.shade) ctx.globalAlpha = Math.max(0.12, Math.min(1, 1 - (Math.hypot(o.x - P.x, o.y - P.y) - 28) / 45));
        if (b.ai === "slam" && o.state === 1) {
          const pr = 1 - o.wt / 0.75;
          ctx.strokeStyle = `rgba(255,80,40,${0.4 + pr * 0.5})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(x, y + 2, 34 * pr, 34 * pr * 0.5, 0, 0, 6.3);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(x, y + 2, 34, 17, 0, 0, 6.3);
          ctx.strokeStyle = "rgba(255,80,40,.3)";
          ctx.stroke();
        }
        if (b.ai === "hop") {
          const sq = o.hop ? Math.sin(((o.t % 1) / 0.38) * Math.PI) : 0,
            sc = b.small ? 0.65 : 1;
          shadow(x, y + 4, 6 * sc);
          blit(b.s, x, y - sq * 6 * sc, o.face, wh, 16 * sc * (1 - sq * 0.15), 16 * sc * (1 + sq * 0.2));
        } else if (b.ai === "fly") {
          shadow(x, y + 4, 4);
          blit(b.s[Math.floor(o.t * 10) % 2], x, y - 7 + Math.sin(o.t * 6) * 2, o.face, wh);
        } else if (b.float) {
          shadow(x, y + 4, 4);
          blit(b.s, x, y - 6 + Math.sin(o.t * 4) * 2, Math.floor(o.t * 7) % 2 ? 1 : -1, wh);
        } else if (b.big) {
          shadow(x, y + 4, 10);
          blit(b.s, x, y, o.face, wh, 24, 24);
        } else {
          shadow(x, y + 4, 6);
          blit(b.s, x, y, o.face, wh);
        }
        if (o.elite) {
          ctx.restore();
          // 頭の上の体力の帯（特性の色）
          const top = Math.round(y - (b.big ? 24 : 16) * 1.3 - 4),
            w = 16,
            f = Math.max(0, o.hp / o.max);
          ctx.fillStyle = "rgba(0,0,0,.7)";
          ctx.fillRect(Math.round(x - w / 2) - 1, top - 1, w + 2, 4);
          ctx.fillStyle = elC(o);
          ctx.fillRect(Math.round(x - w / 2), top, Math.round(w * f), 2);
        }
      } else {
        if (mode === "dead") ctx.globalAlpha = 0.4;
        shadow(x, y + 4, 6);
        const fr = PLS[skinOf().k][P.dir][P.walk > 0 && Math.floor(P.walk * 8) % 2 ? 1 : 0],
          atk = mode === "dead" ? null : slash,
          back = atk && Math.sin(atk.a) < -0.5;
        if (atk) {
          const l = lunge(atk);
          x = Math.round(x + Math.cos(atk.a) * l);
          y = Math.round(y + Math.sin(atk.a) * l);
        }
        // 奥へ向けた攻撃は体のうしろに描く
        if (back) drawAtk(atk, x, y);
        if (!(P.inv > 0 && Math.floor(time * 14) % 2 === 0)) {
          // 攻撃している間は、手に持つ武器の絵を出さない（武器そのものを攻撃の絵で描く）
          const ic = iconOf(P.w);
          if (!atk && P.dir === "u") ctx.drawImage(ic.n, Math.round(x - 1), Math.round(y - 13), 10, 10);
          blit(fr, x, y, P.dir === "s" ? P.face : 1, false);
          if (!atk && P.dir === "s")
            ctx.drawImage(P.face < 0 ? ic.f : ic.n, Math.round(x - 5 + P.face * 6), Math.round(y - 12), 10, 10);
          if (!atk && P.dir === "d") ctx.drawImage(ic.n, Math.round(x + 1), Math.round(y - 11), 10, 10);
        }
        if (atk && !back) drawAtk(atk, x, y);
        if (P.ret > 0) {
          // 帰還の札を唱えている間、頭の上に進み具合の輪
          ctx.strokeStyle = "#8fd3ff";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(x, y - 18, 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - P.ret / RET_T));
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
    ctx.globalAlpha = 1;
    for (const s of shots) {
      const l = Math.hypot(s.vx, s.vy),
        c = s.vx / l,
        n = s.vy / l,
        x = s.x - ox,
        y = s.y - oy;
      const wp = WPS[P.w.rar];
      if (s.wave) {
        // 飛ぶ斬撃: 進む向きに開いた三日月
        const a = Math.atan2(n, c);
        ctx.strokeStyle = `rgba(${wp.tr},${Math.min(1, s.l * 4)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x - c * 4, y - n * 4, 7, a - 1.1, a + 1.1);
        ctx.stroke();
        continue;
      }
      for (let i = 9; i < 14; i++) dot(`rgba(${wp.tr},${P.w.rar >= 2 ? 0.55 : 0.3})`, x - c * i, y - n * i);
      for (let i = 0; i < 9; i++) dot(i < 2 ? wp.s : "#c8a070", x - c * i, y - n * i);
      dot("#9aa6ba", x - c * 2 - n, y - n * 2 + c);
      dot("#9aa6ba", x - c * 2 + n, y - n * 2 - c);
      for (const j of [6, 7]) {
        dot("#d0483c", x - c * j - n, y - n * j + c);
        dot("#f4f0e0", x - c * j + n, y - n * j - c);
      }
    }
    for (const k of sparks) {
      const x = Math.round(k.x - ox),
        y = Math.round(k.y - oy),
        r = k.t > 0.09 ? 2 : 3;
      ctx.fillStyle = WPS[P.w.rar].k;
      ctx.fillRect(x - r, y, r * 2 + 1, 1);
      ctx.fillRect(x, y - r, 1, r * 2 + 1);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x - r + 1, y, r * 2 - 1, 1);
      ctx.fillRect(x, y - r + 1, 1, r * 2 - 1);
    }
    for (const s of eshots) {
      const x = Math.round(s.x - ox),
        y = Math.round(s.y - oy);
      ctx.fillStyle = s.c;
      ctx.fillRect(x - 2, y - 2, 4, 4);
      ctx.fillStyle = s.fire ? "#fff3b0" : s.ice ? "#ffffff" : "#f4ffd0";
      ctx.fillRect(x - 1, y - 1, 2, 2);
    }
    for (const b of bolts) {
      ctx.strokeStyle = b.c || "#bfe8ff";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(b.x1 - ox, b.y1 - oy);
      for (let k = 1; k < 4; k++) {
        const f = k / 4;
        ctx.lineTo(b.x1 + (b.x2 - b.x1) * f - ox + R(7) - 3, b.y1 + (b.y2 - b.y1) * f - oy + R(7) - 3);
      }
      ctx.lineTo(b.x2 - ox, b.y2 - oy);
      ctx.stroke();
    }
    for (const f of flames) {
      const x = Math.round(f.x - ox),
        y = Math.round(f.y - oy),
        h = 1 + (((time * 20 + f.x) % 3) | 0);
      ctx.globalAlpha = Math.min(1, f.t * 2);
      ctx.fillStyle = "#ff6a1a";
      ctx.fillRect(x - 1, y - h, 3, h);
      ctx.fillStyle = "#ffd36b";
      ctx.fillRect(x, y - h + 1, 1, h - 1 || 1);
    }
    ctx.globalAlpha = 1;
    for (const g of rings) {
      if (g.t < 0) continue;
      const k = g.t / g.T;
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = g.c;
      ctx.lineWidth = k < 0.5 ? 2 : 1;
      ctx.beginPath();
      ctx.ellipse(
        Math.round(g.x - ox),
        Math.round(g.y - oy + 3),
        g.r * (0.2 + 0.8 * Math.sqrt(k)),
        g.r * 0.4 * (0.2 + 0.8 * Math.sqrt(k)),
        0,
        0,
        6.3,
      );
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const p of parts) {
      ctx.globalAlpha = Math.min(1, p.l * 2);
      ctx.fillStyle = p.c;
      ctx.fillRect(Math.round(p.x - ox), Math.round(p.y - oy), 1, 1);
    }
    ctx.globalAlpha = 1;
    light(ox, oy, A, i0, i1, j0, j1);
    // こちらに気づいた敵は、明かりの外でも目が光る（どこから来るかわかるように）。影と潜む手は光らない
    {
      const lr = lightR() * 0.75;
      for (const e of foes) {
        if (e.dead || !e.aware || e.b.shade || e.b.lurk || e.b.boss) continue;
        if (Math.hypot(e.x - P.x, e.y - P.y) < lr) continue;
        const x = Math.round(e.x - ox),
          y = Math.round(e.y - oy - (e.b.fly || e.b.float ? 12 : 7));
        ctx.fillStyle = Math.floor(time * 3 + e.x) % 5 === 0 ? "#7a1f1f" : "#ff4d4d";
        ctx.fillRect(x - 2, y, 1, 1);
        ctx.fillRect(x + 1, y, 1, 1);
      }
    }
    for (const n of nums) drawNum(n.s, n.x - ox, n.y - oy, n.c);
    // 試練の残り秒数（画面の上のまん中）
    for (const o of evs)
      if (o.on && o.t === "trial")
        drawNum(String(Math.max(0, Math.ceil(o.tl))), VW / 2, 6, o.tl < 10 ? "#ff5f5f" : "#ffe08a");
    if (glowT > 0) {
      ctx.fillStyle = `rgba(255,200,90,${glowT * (calm ? 0.12 : 0.4)})`;
      ctx.fillRect(0, 0, VW, VH);
    }
    if (hurtT > 0) {
      ctx.fillStyle = `rgba(255,40,40,${hurtT * (calm ? 0.15 : 0.5)})`;
      ctx.fillRect(0, 0, VW, VH);
    }
    if (cheat("info")) {
      // 確認用: 敵の体力・攻撃力（突進や技のとき。触れただけなら1）・次の攻撃までの秒数
      ctx.font = "7px sans-serif";
      ctx.textAlign = "center";
      for (const e of foes) {
        if (e.dead) continue;
        const x = Math.round(e.x - ox),
          y = Math.round(e.y - oy - (e.b.boss ? e.b.size * 0.75 : 16));
        const next = e.b.boss
          ? `${e.mv} ${Math.max(0, e.wt).toFixed(1)}s`
          : ["shoot", "lunge", "slam"].includes(e.b.ai)
            ? `次 ${Math.max(0, e.cd).toFixed(1)}s`
            : "";
        const lines = [`HP ${Math.max(0, Math.ceil(e.hp))}/${e.max}`, `攻 ${edmg(e)}${next ? ` ${next}` : ""}`];
        ctx.fillStyle = "rgba(0,0,0,.65)";
        ctx.fillRect(x - 28, y - 16, 56, 17);
        ctx.fillStyle = "#ffe08a";
        lines.forEach((l, i) => ctx.fillText(l, x, y - 9 + i * 8));
      }
      ctx.textAlign = "left";
    }
  }
  // 自分の明かりの半径（画面は 320×200）。1階で約139、50階で96まで狭くなる。深淵は ×0.8、暗い階は ×0.75
  const lightR = () =>
    Math.max(96, 140 - floor * 0.9) *
    (fmod && fmod.k === "dark" ? 0.75 : 1) *
    (AREAS[area].lightK || 1) *
    (gloom > 0 ? 0.6 : 1) *
    (torchOn ? 1.3 : 1) *
    (1 + (ST.light || 0) / 100);
  function light(ox, oy, A, i0, i1, j0, j1) {
    dg.globalCompositeOperation = "source-over";
    dg.fillStyle = A.dark;
    dg.fillRect(0, 0, VW, VH);
    dg.globalCompositeOperation = "destination-out";
    // flat: 冒険者の明かり。中心から7割ほどまでは明るさを保ち、縁で暗くなる（はっきり見える範囲を広くする）
    const L = (x, y, r, a, flat) => {
      x -= ox;
      y -= oy;
      if (x < -r || y < -r || x > VW + r || y > VH + r) return;
      const g = dg.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(0,0,0,${a})`);
      if (flat) {
        g.addColorStop(0.7, `rgba(0,0,0,${a * 0.95})`);
        g.addColorStop(0.88, `rgba(0,0,0,${a * 0.55})`);
      } else g.addColorStop(0.5, `rgba(0,0,0,${a * 0.75})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      dg.fillStyle = g;
      dg.fillRect(x - r, y - r, r * 2, r * 2);
    };
    const lr = lightR() + Math.sin(time * 9) * 1.5;
    L(P.x, P.y - 4, lr, 1, true);
    for (const t of torches) L(t.x, t.y + 6, 62 + Math.sin(time * 11 + t.p) * 3, 0.95);
    if (portal) L(portal.x, portal.y, 46, 0.9);
    for (const a of altars) if (!a.used) L(a.x, a.y - 10, 30, 0.8);
    for (const v of evs) if (!v.used || v.on) L(v.x, v.y - 6, 30, 0.8);
    for (const t of tombs) if (!t.taken) L(t.x, t.y - 4, 24, 0.55);
    for (const c of coins) L(c.x, c.y, 9, 0.4);
    for (const it of items) L(it.x, it.y - 6, [16, 16, 30, 40, 56][it.w.rar], it.w.rar >= 4 ? 0.9 : 0.7);
    for (const s of eshots) L(s.x, s.y, 14, 0.7);
    // 戦っている間のボスは、暗いエリアでも見えるように周りを少し照らす
    if (boss && bossOn && !boss.dead) L(boss.x, boss.y - 10, boss.b.size * 1.3, 0.75);
    if (A.haz === 3)
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) if (map[j][i] === 3 && (i + j) % 2 === 0) L(i * T + 8, j * T + 8, 26, 0.6);
    ctx.drawImage(dark, 0, 0);
    ctx.globalCompositeOperation = "lighter";
    const G = (x, y, r, c) => {
      x -= ox;
      y -= oy;
      if (x < -r || y < -r || x > VW + r || y > VH + r) return;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, c);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    for (const t of torches) G(t.x, t.y, 44, A.glow);
    G(P.x, P.y - 4, 70, "rgba(255,190,110,.07)");
    if (portal) G(portal.x, portal.y, 40, "rgba(100,180,255,.25)");
    for (const a of altars) if (!a.used) G(a.x, a.y - 10, 26, ALT_C[a.tier] + "44");
    for (const v of evs) if (!v.used || v.on) G(v.x, v.y - 6, 26, EVS[v.t].c + "44");
    for (const e of foes) if (e.elite && !e.dead) G(e.x, e.y - 8, 30, elC(e) + "44");
    for (const t of tombs) if (!t.taken) G(t.x, t.y - 6, 22, t.own ? "rgba(255,150,60,.25)" : "rgba(110,190,255,.22)");
    for (const it of items)
      if (it.w.rar >= 1) G(it.x, it.y - 6, it.w.rar >= 4 ? 44 : 24, RCOL[it.w.rar] + (it.w.rar >= 4 ? "88" : "55"));
    // 秘宝と伝説の光の柱は、暗いエリアでも遠くから見えるように明かりの上にも重ねる
    for (const it of items)
      if (it.w.rar >= 3) {
        const x = it.x - ox,
          y = it.y - oy,
          wd = it.w.rar >= 4 ? 9 : 5,
          h = it.w.rar >= 4 ? 220 : 70,
          g = ctx.createLinearGradient(0, y - h, 0, y);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, RCOL[it.w.rar] + (it.w.rar >= 4 ? "70" : "40"));
        ctx.fillStyle = g;
        ctx.fillRect(Math.round(x - wd / 2), y - h, wd, h);
      }
    if (A.haz === 3)
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++)
          if (map[j][i] === 3 && (i + j) % 2 === 0) G(i * T + 8, j * T + 8, 22, "rgba(255,90,20,.16)");
    ctx.globalCompositeOperation = "source-over";
  }

  /* ---------- HUD & loop ---------- */
  let hudKey = "";
  function hud() {
    {
      const bb = $("#bossbar"),
        on = bossOn && boss && !boss.dead && mode === "play";
      bb.style.display = on ? "block" : "none";
      if (on) {
        bb.querySelector(".bn").textContent = boss.b.name;
        bb.querySelector(".bm div").style.width = Math.max(0, (boss.hp / boss.max) * 100) + "%";
      }
    }
    const playing = mode !== "base";
    const w = playing ? P.w : save.equip;
    const k = [
      P.hp,
      ST.max,
      floor,
      P.gold,
      P.pot,
      save.bank,
      mode,
      w.id,
      JSON.stringify(w.aff),
      w.lv,
      w.atk,
      save.hpLv,
      save.potions,
      JSON.stringify(playing ? P.tools : save.tools),
      save.debug,
      JSON.stringify(save.cheats),
      showMap,
      P.bl.join("."),
    ].join();
    if (k === hudKey) return;
    hudKey = k;
    const mx = playing ? ST.max : calcStats(save.equip).max;
    // ハートは横1列・10枠まで。11個目からは、1つ目の枠から順に金のハートが重なる（2段目。最大は20なので2段で足りる）。
    // 減るときは金が右から赤に戻り、そのあと赤が減る。横に「今/最大」を小さく出す
    const hp = playing ? Math.max(0, P.hp) : mx;
    let hs = "";
    for (let i = 0; i < Math.min(10, mx); i++) {
      const two = mx > 10 + i;
      const cls = hp > 10 + i ? "gold" : hp > i ? (two ? "red cap2" : "red") : two ? "lost cap2" : "lost";
      hs += `<span class="${cls}">♥</span>`;
    }
    $("#hearts").innerHTML = `${hs}<small>${hp}/${mx}</small>`;
    $("#hFloor").textContent = playing ? floor : "-";
    $("#hGold").textContent = playing ? P.gold : 0;
    // 回復薬の数の前にアイコン（初めの1回だけ入れる）
    if (!$("#hPotIc"))
      $("#hPot").insertAdjacentHTML(
        "beforebegin",
        `<img id="hPotIc" src="${toolImg("pot")}" alt="" width="32" height="32">`,
      );
    $("#hPot").textContent = playing ? `${P.pot}/${POT_MAX}` : save.potions;
    const tl = (playing && P.tools) || save.tools;
    // 道具はアイコンと数（持っていない道具は薄く）
    $("#hTool").innerHTML = TOOLS.map(
      (d) =>
        `<span class="hti${tl[d.k] ? "" : " none"}"><img src="${toolImg(d.k)}" alt="${d.name}" width="32" height="32">${tl[d.k] || 0}</span>`,
    ).join("");
    $("#hBank").textContent = save.bank;
    const dt = $("#dbgTag");
    dt.style.display = save.debug ? "inline" : "none";
    const on = CHEATS.filter(([k]) => cheat(k)).map((c) => c[3]);
    dt.textContent = on.length ? `確認用：${on.join("・")}` : "確認用モード";
    $("#dbgKeys").style.display = cheat("keys") ? "inline" : "none";
    $("#maphint").style.display = showMap && mode === "play" ? "block" : "none";
    $("#mapTitle").textContent = cheat("fullmap")
      ? "全体マップ（確認用・M で閉じる）"
      : "地図・歩いた所だけ（M で閉じる）";
    $("#mapFoe").style.display = cheat("fullmap") ? "inline" : "none";
    // 祝福は系統ごとの数。共鳴している系統は太字
    const bs = $("#hBless"),
      sys = [...new Set(P.bl.map((k) => BL[k].sys))];
    bs.style.display = playing && P.bl.length ? "inline-flex" : "none";
    // 系統ごとにアイコンと数。共鳴している系統は、アイコンを系統の色で光らせ、数を太くする
    bs.innerHTML = `祝福 ${sys
      .map((sy) => {
        const ks = P.bl.filter((k) => BL[k].sys === sy);
        return `<b class="hbs${res(sy) ? " res" : ""}" title="${SYS[sy].n}${res(sy) ? "（共鳴）" : ""}" style="color:${SYS[sy].c};--c:${SYS[sy].c}"><img src="${blessImg(BL[ks[0]])}" alt="${SYS[sy].n}" width="32" height="32">${sysN(sy) || ks.length}</b>`;
      })
      .join("")}`;
    const hw = $("#hW");
    hw.textContent = `${wname(w)}（攻${w.atk}）`;
    hw.style.color = RCOL[w.rar];
  }
  function resize() {
    const r = stage.getBoundingClientRect();
    S = r.width < 720 ? 2 : r.width < 1100 ? 3 : 4;
    VW = Math.ceil(r.width / S);
    VH = Math.ceil(r.height / S);
    cv.width = dark.width = VW;
    cv.height = dark.height = VH;
    cv.style.width = VW * S + "px";
    cv.style.height = VH * S + "px";
    ctx.imageSmoothingEnabled = false;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  let last = performance.now();
  // kind: "full"（M で開く大きな地図）・"corner"（右上に小さく常に出す）・"center"（中央に薄く常に出す）
  function drawMap(kind = "full") {
    const s = kind === "corner" ? 1 : Math.max(2, Math.floor(Math.min((VW - 16) / MW, (VH - 16) / MH))),
      W = MW * s,
      H = MH * s,
      x0 = kind === "corner" ? VW - W - 6 : Math.round((VW - W) / 2),
      y0 = kind === "corner" ? 6 : Math.round((VH - H) / 2);
    if (kind === "center") ctx.globalAlpha = 0.3;
    else if (kind === "corner") {
      ctx.fillStyle = "rgba(5,3,10,.6)";
      ctx.fillRect(x0 - 2, y0 - 2, W + 4, H + 4);
      ctx.strokeStyle = "rgba(200,190,230,.25)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x0 - 2.5, y0 - 2.5, W + 5, H + 5);
      ctx.globalAlpha = 0.9;
    } else {
      ctx.fillStyle = "rgba(5,3,10,.88)";
      ctx.fillRect(x0 - 4, y0 - 4, W + 8, H + 8);
    }
    // 常に出す地図は、チートに関係なく探索した所だけ。全体が見えるのは M の大きな地図だけ
    const full = kind === "full" && cheat("fullmap"),
      sn = (o) => full || (seen[Math.floor(o.y / T)] || [])[Math.floor(o.x / T)];
    // 中央に薄く出すときは、ゲームの床に溶けないよう床を明るい色にする
    const C = {
      0: kind === "center" ? "#c9c0e0" : kind === "corner" ? "#6a6080" : "#4a4258",
      2: "#1d5577",
      3: "#c2410c",
    };
    for (let j = 0; j < MH; j++)
      for (let i = 0; i < MW; i++) {
        const c =
          map[j][i] === 0 && ice && ice[j][i]
            ? "#33556e"
            : map[j][i] === 2 && AREAS[area].chasm
              ? "#1a1028"
              : C[map[j][i]];
        if (c && (full || seen[j][i])) {
          ctx.fillStyle = c;
          ctx.fillRect(x0 + i * s, y0 + j * s, s, s);
        }
      }
    const dot = (o, c, z = 1) => {
      ctx.fillStyle = c;
      const q = Math.max(2, s * z);
      ctx.fillRect(Math.round(x0 + (o.x / T) * s - q / 2), Math.round(y0 + (o.y / T) * s - q / 2), q, q);
    };
    for (const t of tombs) if (sn(t)) dot(t, "#9ac8e8");
    for (const c of chests) if (!c.open && sn(c)) dot(c, "#ffd36b", 1.5);
    for (const a of altars) if (!a.used && sn(a)) dot(a, "#c9a8ff", 1.5);
    for (const v of evs) if ((!v.used || v.on) && sn(v)) dot(v, EVS[v.t].c, 1.5);
    for (const it of items) if (sn(it)) dot(it, RCOL[it.w.rar]);
    if (full) for (const e of foes) dot(e, "#ff5f5f");
    for (const e of foes) if (e.elite && (e.spotted || full)) dot(e, elC(e), 1.8);
    if (stairs && sn(stairs)) dot(stairs, "#ffffff", 2);
    if (sn(portal)) dot(portal, "#8fd3ff", 2);
    // 常に出す地図では、自分の点を点滅させない（目が疲れないように）
    if (kind !== "full" || Math.floor(time * 4) % 2 === 0) dot(P, "#7be07b", kind === "corner" ? 2.5 : 2);
    ctx.globalAlpha = 1;
  }
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000) * (cheat("slow") ? 0.5 : 1);
    last = now;
    update(dt);
    draw();
    bgmTick();
    if (mode === "play") {
      if (showMap) drawMap("full");
      else if (mapMode !== "off") drawMap(mapMode);
    }
    hud();
    if (!stopped) raf = requestAnimationFrame(loop);
  }
  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(save));
    } catch (e) {}
    // ログインしている人は、AbyssGame.tsx がサーバーにも保存する
    if (opts.onPersist) opts.onPersist();
  }
  function start(data) {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "null");
      if (s) save = Object.assign(save, s);
    } catch (e) {}
    if (data && data.save) save = Object.assign(save, data.save);
    if (!save.equip || !save.equip.type) save.equip = STARTER;
    if (!Array.isArray(save.store)) save.store = [];
    if (!Array.isArray(save.gates)) save.gates = [];
    save.tools = { map: 0, torch: 0, ret: 0, ...(save.tools || {}) };
    if (!Array.isArray(save.skins)) save.skins = ["hood"];
    if (!save.skins.includes(save.skin)) save.skin = "hood";
    if (!Array.isArray(save.graveStyles)) save.graveStyles = ["stone"];
    if (!save.graveStyles.includes(save.graveStyle)) save.graveStyle = "stone";
    if (!Array.isArray(save.words)) save.words = [];
    if (!Array.isArray(save.graves)) save.graves = [];
    // ヒントは初めての人だけ。前から遊んでいる人（ヒントを足す前の保存）には出さない
    if (!Array.isArray(save.tips)) save.tips = save.runs > 0 ? [...Object.keys(TIPS)] : [];
    if (!save.pid) {
      save.pid =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
              (+c ^ ((Math.random() * 16) >> (+c / 4))).toString(16),
            );
      // 開いただけでは保存しない（初めての人に「はじめる」を出すため）。次に保存するときに一緒に残る
    }
    // 確認用モードは、環境変数 NEXT_PUBLIC_ABYSS_DEBUG=true で起動したときだけ（AbyssGame.tsx が allowDebug で渡す）
    if (!opts.allowDebug) save.debug = false;
    if (save.debug && !save.cheats) save.cheats = { ...DEFAULT_CHEATS, god: save.god !== false };
    ST = calcStats(save.equip);
    P.w = save.equip;
    resize();
    genFloor(1);
    foes.push(mkFoe("slime", P.x + 44, P.y - 10, 1));
    showBase();
    raf = requestAnimationFrame(loop);
  }
  start({});

  return {
    stop() {
      stopped = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      for (const off of offs) off();
      try {
        ac && ac.close();
      } catch (e) {}
    },
    // スタート画面の間は false。キーの押しっぱなしが残らないように消す
    setInput(b) {
      inputOn = b;
      for (const k in K) K[k] = false;
    },
    setVolume(n) {
      vol = n / 100;
    },
    setBgm(n) {
      musVol = n / 100;
    },
    setCalm(b) {
      calm = b;
    },
    // 常に出す地図: "corner"・"center"・"off"
    setMapMode(m) {
      mapMode = m;
    },
    // 一時停止から拠点に戻る（あきらめる）。この回に拾った金と武器、持ち込んだ道具はなくなる。墓標は建たない。
    // 装備中の武器は手元に残る（倒れたときと同じ）
    abandon() {
      if (mode !== "pause") return;
      if (opts.onRunEnd) opts.onRunEnd({ result: "abandon", floor });
      save.deepest = Math.max(save.deepest, floor);
      save.equip = P.w;
      P.gold = 0;
      P.bag = [];
      P.tools = { map: 0, torch: 0, ret: 0 };
      P.ret = 0;
      bossOn = false;
      bossRec = null;
      $("#card").style.display = "none";
      persist();
      homeNote = "潜るのをやめて拠点に戻った。この回に拾った物は持ち帰れなかった。";
      showBase();
    },
    // 一時停止から戻る
    resume() {
      if (mode === "pause") mode = "play";
      for (const k in K) K[k] = false;
    },
    isDebug: () => !!save.debug,
    setDebug(b) {
      if (!opts.allowDebug) return;
      save.debug = b;
      if (b && !save.cheats) save.cheats = { ...DEFAULT_CHEATS, god: save.god !== false };
      if (b && !save.store.length) stockWeapons();
      persist();
      if (mode === "base") showBase();
    },
    // ログインしている人のアカウントの名前（墓標の名前の欄に最初に入れておく）
    setDefaultName(n) {
      defaultName = String(n || "").slice(0, 12);
      if (mode === "base" && baseTab === "look") showBase();
    },
    // サーバーに保存する進み具合（localStorage と同じ JSON）
    saveData: () => JSON.parse(JSON.stringify(save)),
    // スタート画面の下に出す、今週の深淵の期間
    weekText: () => `${weekLabel(weekNow())}・作り直しまで あと${remain()}`,
  };
}
