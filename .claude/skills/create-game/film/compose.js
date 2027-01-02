// 場面の絵に、字幕・数字・説明・切りかえの光・サイト名を重ねる。render-film.mjs がブラウザの中で使う
// 540×960（横向きは 960×540）で組み、2倍で書き出す。何を出すかは、films.mjs の動画ごとの設定で決まる
window.compose = (film, parts, fps) => {
  const [W, H] = film.size ?? [540, 960];
  const wide = W > H;
  const canvas = document.createElement("canvas");
  canvas.width = W * 2;
  canvas.height = H * 2;
  const c = canvas.getContext("2d");
  const DELA = '"Dela Gothic One"';
  const ZEN = '"Zen Kaku Gothic New"';
  const HOT = "#ffb020";
  const DARK = "rgba(20, 10, 6, 0.84)";
  const out = (k) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;
  // 行きすぎてから戻る動き
  const pop = (k) => {
    const x = Math.min(1, Math.max(0, k)) - 1;
    return 1 + 2.7 * x ** 3 + 1.7 * x ** 2;
  };
  const split = (text) => text.split("*").map((value, i) => ({ value, hot: i % 2 === 1 }));
  const widthOf = (text, size, font = DELA, weight = 400) => {
    c.font = `${weight} ${size}px ${font}`;
    return split(text).reduce((sum, { value }) => sum + c.measureText(value).width, 0);
  };
  const write = (text, x, y, size, { font = DELA, color = "#fff", hot: bright = HOT, edge = size * 0.2, weight = 400, align = "center" } = {}) => {
    const words = split(text);
    const width = widthOf(text, size, font, weight);
    c.textBaseline = "middle";
    c.lineJoin = "round";
    const left = align === "left" ? x : x - width / 2;
    for (const pass of edge ? [0, 1] : [1]) {
      let at = left;
      for (const { value, hot } of words) {
        if (pass === 0) {
          c.strokeStyle = "#170c08";
          c.lineWidth = edge;
          c.strokeText(value, at, y);
        } else {
          c.fillStyle = hot ? bright : color;
          c.fillText(value, at, y);
        }
        at += c.measureText(value).width;
      }
    }
  };
  const box = (x, y, w, h, r, fill) => {
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  };
  const pill = (text, y, size, { fill, color, font = ZEN, pad = 0.9, height = 2 }) => {
    const w = widthOf(text, size, font, 900) + size * pad * 2;
    box(W / 2 - w / 2, y - (size * height) / 2, w, size * height, size * height, fill);
    write(text, W / 2, y + size * 0.03, size, { font, color, edge: 0, weight: 900 });
  };

  const starts = {};
  let total = 0;
  for (const part of parts) {
    for (const { name } of part) starts[name] = total / fps;
    total += part[0].frames;
  }
  const play = total / fps;

  const brand = (where) => {
    if (where === "none") return;
    c.globalAlpha = 1;
    // ショートでは、上の検索やメニューの下に置く
    const y = where === "top" ? (film.banner || film.hud ? 62 : 92) : H - 46;
    pill("無料・登録なし｜ピコプラ pikopla.com", y, where === "top" ? 19 : 22, { fill: "rgba(20, 10, 6, 0.78)", color: "#fff" });
  };
  const caption = ({ scene, at, to, lines, sub, size, note, still, x = W / 2, y }, t, home) => {
    const from = starts[scene] + at * film.beat;
    const until = starts[scene] + to * film.beat;
    if (t < from - 1e-6 || t >= until) return;
    c.save();
    if (sub) {
      // 帯の字幕。動かさずに出し、読みやすさを優先する
      const [font, height] = [30, 42];
      c.globalAlpha = out((t - from) / 0.12);
      const w = Math.max(...sub.map((line) => widthOf(line, font, ZEN, 900))) + 44;
      box(W / 2 - w / 2, film.subtitle - (sub.length * height) / 2 - 10, w, sub.length * height + 20, 12, DARK);
      sub.forEach((line, i) =>
        write(line, W / 2, film.subtitle + (i - (sub.length - 1) / 2) * height + 1, font, { font: ZEN, weight: 900, edge: 0 }),
      );
    } else {
      const k = still ? 1 : pop((t - from) / 0.22);
      const gone = still ? 0 : out((t - until + 0.12) / 0.12);
      c.globalAlpha = (still ? 1 : Math.min(1, (t - from + 0.04) / 0.08)) * (1 - gone);
      c.translate(x, y ?? home);
      c.scale(1.5 - 0.5 * k, 1.5 - 0.5 * k);
      lines.forEach((line, i) => write(line, 0, (i - (lines.length - 1) / 2) * size * 1.24, size));
      if (note) write(note, 0, size * 1.05, 34);
    }
    c.restore();
  };

  // 波の数と、基地の残り耐久
  const battleHud = (hud, x, y, size, align = "center") => {
    const low = hud.lives <= hud.max * 0.3;
    const text = `波 ${hud.wave}/${hud.waves}　基地の耐久 *${hud.lives}*/${hud.max}`;
    const w = widthOf(text, size, ZEN, 900) + size * 1.4;
    const left = align === "left" ? x : x - w / 2;
    box(left, y - size * 0.95, w, size * 1.9, 8, DARK);
    write(text, left + size * 0.7, y + 1, size, { font: ZEN, weight: 900, edge: 0, align: "left", hot: low ? "#ff6a4d" : "#9be36c" });
  };
  const stamp = (text, good, t, x, y, size) => {
    const k = 1.7 - 0.7 * pop(t / 0.25);
    c.save();
    c.globalAlpha = Math.min(1, t / 0.08);
    c.translate(x, y);
    c.scale(k, k);
    write(text, 0, 0, size, { color: good ? "#fff1a8" : "#ff7a62", edge: size * 0.22 });
    c.restore();
  };
  // 決着してからの秒数（まだなら null）
  const settled = (part, i) => {
    const at = part.hud.findIndex(({ result }) => result);
    return at >= 0 && i >= at ? (i - at) / fps : null;
  };

  // マスの名札。まだ置いていないマスには、置く場所の印を出す
  const marks = (list, t) => {
    for (const { x, y, unit, label, on } of list) {
      const word = label.length > 1;
      if (!on) {
        const beat = 0.5 + 0.5 * Math.sin(t * 6);
        c.strokeStyle = `rgba(255, 176, 32, ${0.65 + 0.35 * beat})`;
        c.lineWidth = 3;
        c.beginPath();
        c.roundRect(x - unit * 0.44, y - unit * 0.4, unit * 0.88, unit * 0.8, 6);
        c.stroke();
      }
      const [w, h] = word ? [widthOf(label, 15, ZEN, 900) + 14, 21] : [25, 25];
      const top = on ? y + unit * 0.36 : y;
      box(x - w / 2, top - h / 2, w, h, h / 2, word ? "#ffe08a" : HOT);
      // 丸付きの数字は、丸を重ねずに数字だけで書く
      const text = word ? label : String(label.charCodeAt(0) - 0x245f);
      write(text, x, top + 1, 15, { font: ZEN, weight: 900, color: "#1c0b05", edge: 0 });
    }
  };

  // 横向きの攻略の、右の説明
  const panel = (name, t) => {
    const item = film.cards?.find(({ scene }) => scene === name);
    if (!item) return;
    const [x, y, w] = [664, 36, W - 664];
    const h = H - y;
    box(x, y, w, h, 0, "#1a0d08");
    const shift = (1 - out(t / 0.3)) * 26;
    c.save();
    c.globalAlpha = out(t / 0.25);
    c.translate(shift, 0);
    box(x + 10, y + 18, 5, 66, 3, "#ff7a2c");
    write(item.step, x + 24, y + 32, 17, { font: ZEN, weight: 900, color: "#ffb98a", edge: 0, align: "left" });
    write(item.title, x + 24, y + 68, 28, { edge: 0, align: "left" });
    let at = y + 128;
    for (const line of item.lines) {
      // 長い行は、幅に収まる大きさまで下げる
      let size = 22;
      while (widthOf(line, size, ZEN, 900) > w - 40) size -= 0.5;
      write(line, x + 24, at, size, { font: ZEN, weight: 900, color: "#f8e7d8", edge: 0, align: "left" });
      at += line ? 41 : 20;
    }
    c.restore();
  };
  const header = ({ tag, text, note }) => {
    box(0, 0, W, 36, 0, "rgba(22, 11, 7, 0.9)");
    box(0, 0, 64, 36, 0, "#ff7a2c");
    write(tag, 32, 19, 18, { font: ZEN, weight: 900, color: "#1c0b05", edge: 0 });
    write(text, 78, 19, 18, { edge: 0, align: "left" });
    write(note, 78 + widthOf(text, 18) + 16, 19, 14, { font: ZEN, weight: 900, color: "#e8c9b2", edge: 0, align: "left" });
    write("無料・登録なし｜ピコプラ pikopla.com", W - 160, 19, 14, { font: ZEN, weight: 900, color: "#ffd9a0", edge: 0 });
  };
  const banner = ({ tag, text }) => {
    // 上の帯。白地に黒の字で、ほかの動画と見分けがつくようにする
    box(18, 92, W - 36, 62, 8, "#fff6ea");
    box(18, 92, 76, 62, [8, 0, 0, 8], "#d8391c");
    write(tag, 56, 124, 26, { font: ZEN, weight: 900, edge: 0 });
    let size = 29;
    while (widthOf(text, size) > W - 36 - 76 - 20) size -= 0.5;
    write(text, 94 + (W - 18 - 94) / 2, 124, size, { color: "#1c0b05", hot: "#d8391c", edge: 0 });
  };

  // クイズの選択肢と、残り秒数
  const choices = (t) => {
    const { scene, from, to, count, items } = film.choices;
    const at = t - starts[scene];
    if (at < 0 || at >= to) return;
    items.forEach(([letter, name, amount], i) => {
      const k = out((at - from - i * 0.35) / 0.25);
      if (k <= 0) return;
      const y = 548 + i * 82;
      c.save();
      c.globalAlpha = k;
      c.translate((1 - k) * 60, 0);
      box(46, y, W - 130, 70, 14, "rgba(255, 246, 234, 0.96)");
      box(46, y, 70, 70, [14, 0, 0, 14], ["#2f7fd6", "#2f9e5b", "#d8391c"][i]);
      write(letter, 81, y + 37, 36, { edge: 0 });
      write(name, 136, y + 37, 32, { edge: 0, color: "#1c0b05", align: "left" });
      write(amount, 340, y + 37, 26, { edge: 0, color: "#7a4a30", align: "left" });
      c.restore();
    });
    const left = to - at;
    if (left < count) {
      const [x, y] = [W / 2, 440];
      c.fillStyle = DARK;
      c.beginPath();
      c.arc(x, y, 52, 0, 7);
      c.fill();
      c.strokeStyle = HOT;
      c.lineWidth = 8;
      c.beginPath();
      c.arc(x, y, 48, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (left % 1 || 1));
      c.stroke();
      write(String(Math.ceil(left)), x, y + 2, 54, { edge: 0 });
    }
  };
  const tally = (name, hud) => {
    const all = film.tally?.[name];
    if (!all) return;
    box(W / 2 - 170, 706, 340, 92, 16, DARK);
    write("倒した数", W / 2 - 88, 753, 26, { font: ZEN, weight: 900, edge: 0, color: "#f5d9c0" });
    write(`*${hud.kills}*/${all}`, W / 2 + 72, 754, 54, { edge: 0 });
  };
  let counted = { kills: 0, t: -9 };
  const counter = ({ goal }, kills, t) => {
    if (kills !== counted.kills) counted = { kills, t };
    const k = 1 + 0.16 * (1 - out((t - counted.t) / 0.2));
    c.save();
    c.translate(W / 2, 745);
    c.scale(k, k);
    write(String(kills), 0, 0, kills >= goal ? 124 : 104, { color: kills >= goal ? "#ffd24a" : "#fff" });
    c.restore();
    write(kills >= goal ? "体 撃破！" : `/ ${goal}体`, W / 2, kills >= goal ? 836 : 825, 32);
  };

  const ending = (t, art, { brand: where }) => {
    const scale = Math.max(W / art.width, H / art.height) * (1.12 + t * 0.03);
    c.drawImage(art, (W - art.width * scale) / 2, (H - art.height * scale) / 2, art.width * scale, art.height * scale);
    // 文字のうしろだけを、しっかり暗くする
    const shade = c.createLinearGradient(0, 0, 0, H);
    for (const [at, dark] of wide
      ? [[0, 0.72], [1, 0.78]]
      : [[0, 0.3], [0.2, 0.74], [0.62, 0.78], [0.85, 0.3], [1, 0.25]])
      shade.addColorStop(at, `rgba(28, 11, 5, ${dark})`);
    c.fillStyle = shade;
    c.fillRect(0, 0, W, H);
    const k = 1.25 - 0.25 * pop(t / 0.25);
    const top = wide ? 96 : where === "top" ? 250 : 290;
    write("本格3Dタワーディフェンス", W / 2, top, 30, { font: ZEN, weight: 900, color: "#ffd9a0", edge: 0 });
    c.save();
    c.translate(W / 2, top + 72);
    c.scale(k, k);
    write("第七採掘基地", 0, 0, 78, { edge: 14, color: "#fff4e4" });
    c.restore();
    pill("無料・登録なしで、すぐ遊べる", top + 168, 27, { fill: "#ff7a2c", color: "#1c0b05" });
    write("スマホでもPCでも", W / 2, top + 222, 22, { font: ZEN, weight: 900, color: "#f5d9c0", edge: 0 });
    write("ピコプラ", W / 2, top + 305, 46, { edge: 0 });
    write("pikopla.com", W / 2, top + 352, 27, { font: ZEN, weight: 900, edge: 0, color: "#ffd9a0" });
    if (film.credit) write(film.credit, W / 2, H - 28, 17, { font: ZEN, weight: 900, edge: 0, color: "#e8c9b2" });
  };

  // 実況: 下に話している人と字幕、右に波・耐久・速さ・説明
  const wrap = (text, size, most) => {
    if (widthOf(text, size, ZEN, 900) <= most) return [text];
    // 、や。のあとで、2行の長さがいちばん近くなる所で折る
    const cuts = [...text].map((_, i) => i + 1).filter((i) => "、。！？』".includes(text[i - 1]) && i < text.length && !"』！？。、".includes(text[i]));
    const best = cuts
      .map((i) => [text.slice(0, i), text.slice(i)])
      .sort((a, b) => Math.max(...a.map((s) => s.length)) - Math.max(...b.map((s) => s.length)))[0];
    return best ?? [text.slice(0, Math.ceil(text.length / 2)), text.slice(Math.ceil(text.length / 2))];
  };
  const talk = (scene, hud, i) => {
    const t = i / fps;
    const { voices } = film.talk;
    const info = film.talk.scenes.find(({ name }) => name === scene);
    if (!info.close) {
      const [x, w] = [664, W - 664];
      box(x, 0, w, 456, 0, "#1a0d08");
      box(x + 14, 18, 62, 24, 4, "#ff7a2c");
      write("1章", x + 45, 31, 15, { font: ZEN, weight: 900, color: "#1c0b05", edge: 0 });
      if (info.label) write(info.label, x + 88, 31, 16, { font: ZEN, weight: 900, color: "#ffd9a0", edge: 0, align: "left" });
      const title = film.talk.name ? `${film.talk.id} ${film.talk.name}` : "全部クリアに挑戦";
      let size = 25;
      while (widthOf(title, size) > w - 28) size -= 0.5;
      write(title, x + 14, 68, size, { edge: 0, align: "left" });
      // 波の進み
      write(`波 *${hud.wave}*/${hud.waves}`, x + 14, 108, 18, { font: ZEN, weight: 900, edge: 0, align: "left" });
      box(x + 104, 103, 176, 10, 5, "#3c2419");
      if (hud.wave) box(x + 104, 103, (176 * hud.wave) / hud.waves, 10, 5, HOT);
      const color = hud.lives > 12 ? "#9be36c" : hud.lives > 6 ? "#ffd24a" : "#ff6a4d";
      write(`耐久 *${hud.lives}*`, x + 14, 138, 18, { font: ZEN, weight: 900, edge: 0, align: "left", hot: color });
      box(x + 104, 133, 176, 10, 5, "#3c2419");
      if (hud.lives) box(x + 104, 133, (176 * hud.lives) / 20, 10, 5, color);
      const { card, t: since } = info.cards.filter((item) => item.t <= t + 1e-6).at(-1) ?? {};
      if (card) {
        const before = info.cards[info.cards.findIndex((item) => item.t === since) - 1]?.card;
        const fresh = before?.title !== card.title && since > 0 ? out((t - since) / 0.3) : 1;
        c.save();
        c.globalAlpha = fresh;
        c.translate((1 - fresh) * 22, 0);
        box(x + 14, 160, w - 28, 228, 10, "#2b170e");
        write(card.title, x + 28, 187, 23, { edge: 0, align: "left", color: "#ffd9a0" });
        let at = 226;
        for (const line of card.lines) {
          let size = 19;
          while (widthOf(line, size, ZEN, 900) > w - 52) size -= 0.5;
          write(line, x + 28, at, size, { font: ZEN, weight: 900, edge: 0, align: "left", color: "#f8e7d8" });
          at += line ? 31 : 13;
        }
        c.restore();
      }
      // いま何ステージ目か
      const stages = ["1-1", "1-2", "1-3", "1-4", "1-5"];
      const now = stages.indexOf(film.talk.id);
      stages.forEach((stage, n) => {
        const done = n < now || (n === now && hud.result === "won");
        const left = x + 14 + n * 54.5;
        box(left, 397, 50, 25, 5, done ? "#4f7a35" : n === now ? "#ff7a2c" : "#34201a");
        write(stage, left + (done ? 19 : 25), 410, 15, { font: ZEN, weight: 900, edge: 0, color: done ? "#eaffdc" : n === now ? "#1c0b05" : "#a98c7c" });
        if (!done) return;
        c.strokeStyle = "#b9f58d";
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(left + 35, 410);
        c.lineTo(left + 38.5, 414);
        c.lineTo(left + 45, 405);
        c.stroke();
      });
      write("無料・登録なし｜ピコプラ pikopla.com", x + w / 2, 441, 13.5, { font: ZEN, weight: 900, edge: 0, color: "#c9a88f" });
      const { rate } = info.runs.find(({ until }) => t < until - 1e-6) ?? info.runs.at(-1);
      if (rate >= 1.75 && !hud.result) {
        box(12, 12, 108, 30, 15, DARK);
        // 早送りの三角
        c.fillStyle = HOT;
        for (const left of [24, 34]) {
          c.beginPath();
          c.moveTo(left, 20);
          c.lineTo(left + 10, 27);
          c.lineTo(left, 34);
          c.fill();
        }
        write(`${Math.round(rate)}倍速`, 83, 28, 16, { font: ZEN, weight: 900, edge: 0 });
      }
    }
    if (info.headline) {
      const [small, large] = info.headline;
      box(0, 340, 664, 104, 0, "rgba(22, 11, 7, 0.86)");
      write(small, 332, 364, 20, { font: ZEN, weight: 900, color: "#ffb98a", edge: 0 });
      write(large, 332, 406, 41, { edge: 0, color: "#fff4e4" });
    }
    // ステージのはじめの題
    if (film.talk.name && scene === film.talk.scenes[0].name && t < 2.6) {
      c.save();
      c.globalAlpha = Math.min(1, (2.6 - t) / 0.3);
      box(0, 160, 664, 130, 0, "rgba(22, 11, 7, 0.86)");
      write(`ステージ ${film.talk.id}`, 332, 192, 22, { font: ZEN, weight: 900, color: "#ffb98a", edge: 0 });
      write(film.talk.name, 332, 240, 50, { edge: 0, color: "#fff4e4" });
      c.restore();
    }
    box(0, 456, W, 84, 0, info.close ? "rgba(18, 9, 5, 0.82)" : "#120905");
    // 次のセリフまでは、いまの字幕を残す
    const line = info.lines.filter((item) => item.t <= t + 0.02).at(-1);
    if (!line || t > line.end + 0.7) return;
    const { name, color } = voices[line.who];
    box(16, 481, 118, 34, 17, color);
    write(name, 75, 499, 18, { font: ZEN, weight: 900, color: "#1c0b05", edge: 0 });
    const rows = wrap(line.text, 27, W - 172);
    rows.forEach((row, n) => write(row, 150, 499 + (n - (rows.length - 1) / 2) * 36, rows.length > 1 ? 25 : 27, { font: ZEN, weight: 900, color, edge: 0, align: "left" }));
  };

  const overlay = (t, frame, images, version) => {
    let first = 0;
    const part = parts.find(([{ frames }]) => frame < first + frames || ((first += frames), false));
    const i = frame - first;
    const [{ name }] = part;
    c.fillStyle = "#1a0d08";
    c.fillRect(0, 0, W, H);
    const bare = film.bare?.includes(name);
    // 攻略は、右を説明の欄にするので、盤を少し縮めて左に寄せる
    const fit = film.fit && !bare ? film.fit : { y: 0, scale: 1 };
    part.forEach(({ y, size }, n) => c.drawImage(images[n], 0, y + fit.y, size[0] * fit.scale, size[1] * fit.scale));
    if (!wide) {
      // 字幕が読めるよう、上だけ少し暗くする
      const shade = c.createLinearGradient(0, 0, 0, 380);
      shade.addColorStop(0, "rgba(20, 9, 5, 0.6)");
      shade.addColorStop(1, "rgba(20, 9, 5, 0)");
      c.fillStyle = shade;
      if (part.length === 1) c.fillRect(0, 0, W, 380);
    }
    for (const item of part) {
      const hud = { ...item.hud[i], max: 20 };
      const over = settled(item, i);
      if (part.length > 1) {
        const color = item.tone === "bad" ? "#d8391c" : "#1f8f55";
        box(10, item.y + 10, widthOf(item.label, 22, ZEN, 900) + 28, 38, 8, color);
        write(item.label, 24, item.y + 30, 22, { font: ZEN, weight: 900, edge: 0, align: "left" });
        if (item.select !== false) {
          const w = 168;
          box(W - w - 10, item.y + 10, w, 38, 8, DARK);
          write(`耐久 *${hud.lives}*/20`, W - w / 2 - 10, item.y + 30, 22, { font: ZEN, weight: 900, edge: 0, hot: hud.lives <= 6 ? "#ff6a4d" : "#9be36c" });
        }
        if (over !== null) stamp(film.results[hud.result], hud.result === "won", over, W / 2, item.y + 165, 84);
      } else {
        if (film.hud && !bare) {
          if (wide) battleHud(hud, 14, H - 32, 21, "left");
          else battleHud(hud, W / 2, film.banner ? 184 : 212, 22);
        }
        if (film.talk) {
          talk(name, hud, i);
          const close = film.talk.scenes.find((scene) => scene.name === name).close;
          if (over !== null && !close) stamp(film.results[hud.result], hud.result === "won", over, 332, 225, 84);
        } else if (over !== null && film.results) stamp(film.results[hud.result], hud.result === "won", over, wide ? 325 : W / 2, wide ? 262 : 470, wide ? 84 : 104);
      }
      if (!bare)
        marks(
          hud.marks.filter(() => !film.talk || !(hud.result || (film.talk.name && name === film.talk.scenes[0].name && i < 2.6 * fps))).map((mark) => ({ ...mark, x: mark.x * fit.scale, y: mark.y * fit.scale + fit.y, unit: mark.unit * fit.scale })),
          t,
        );
    }
    if (film.header && !bare) header(film.header);
    if (film.banner) banner(film.banner);
    panel(name, t - starts[name]);
    if (film.choices) choices(t);
    tally(name, part[0].hud[i]);
    if (film.counter) counter(film.counter, part[0].hud[i].kills, t);
    brand(version.brand);
    for (const item of film.captions) caption(item, t, version.brand === "top" ? 232 : 205);
  };

  return {
    play,
    total,
    draw(frame, images, art, version) {
      const t = frame / fps;
      c.setTransform(2, 0, 0, 2, 0, 0);
      c.globalAlpha = 1;
      if (images) overlay(t, frame, images, version);
      else ending(t - play, art, version);
      // 場面の変わり目の光。はじめのコマには入れない
      const cuts = [...new Set([...Object.values(starts), play])].filter((at) => at > 0);
      const last = cuts.filter((at) => at <= t + 1e-6).at(-1);
      if (last !== undefined && t - last < 0.17) {
        c.globalAlpha = (wide ? 0.22 : 0.5) * (1 - (t - last) / 0.17);
        c.fillStyle = "#fff3dc";
        c.fillRect(0, 0, W, H);
      }
      return canvas.toDataURL("image/jpeg", 0.95);
    },
  };
};
