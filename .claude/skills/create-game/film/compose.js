// 場面の絵に、字幕・切りかえの光・サイト名を重ねる。render-film.mjs がブラウザの中で使う（540×960 で組み、2倍で書き出す）
window.compose = (film, scenes, fps) => {
  const [W, H] = [540, 960];
  const canvas = document.createElement("canvas");
  canvas.width = W * 2;
  canvas.height = H * 2;
  const c = canvas.getContext("2d");
  const DELA = '"Dela Gothic One"';
  const ZEN = '"Zen Kaku Gothic New"';
  const out = (k) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;
  // 行きすぎてから戻る動き
  const pop = (k) => {
    const x = Math.min(1, Math.max(0, k)) - 1;
    return 1 + 2.7 * x ** 3 + 1.7 * x ** 2;
  };
  const write = (text, x, y, size, { font = DELA, color = "#fff", edge = size * 0.2, weight = 400 } = {}) => {
    const parts = text.split("*").map((value, i) => ({ value, hot: i % 2 === 1 }));
    c.font = `${weight} ${size}px ${font}`;
    c.textBaseline = "middle";
    c.lineJoin = "round";
    let left = x - parts.reduce((sum, { value }) => sum + c.measureText(value).width, 0) / 2;
    for (const pass of edge ? [0, 1] : [1]) {
      let at = left;
      for (const { value, hot } of parts) {
        if (pass === 0) {
          c.strokeStyle = "#170c08";
          c.lineWidth = edge;
          c.strokeText(value, at, y);
        } else {
          c.fillStyle = hot ? "#ffb020" : color;
          c.fillText(value, at, y);
        }
        at += c.measureText(value).width;
      }
    }
  };
  const pill = (text, y, size, { fill, color, font = ZEN, pad = 0.9, height = 2 }) => {
    c.font = `900 ${size}px ${font}`;
    const w = c.measureText(text).width + size * pad * 2;
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(W / 2 - w / 2, y - (size * height) / 2, w, size * height, size * height);
    c.fill();
    write(text, W / 2, y + size * 0.03, size, { font, color, edge: 0, weight: 900 });
  };

  const starts = {};
  let total = 0;
  for (const { name, frames } of scenes) {
    starts[name] = total / fps;
    total += frames;
  }
  const play = total / fps;

  const brand = (where) => {
    c.globalAlpha = 1;
    // ショートでは、上の検索やメニューの下に置く
    pill("無料・登録なし｜ピコプラ pikopla.com", where === "top" ? 92 : H - 46, where === "top" ? 19 : 22, {
      fill: "rgba(20, 10, 6, 0.78)",
      color: "#fff",
    });
  };
  const caption = ({ scene, at, to, lines, size, note, still }, t, y) => {
    const from = starts[scene] + at * film.beat;
    const until = starts[scene] + to * film.beat;
    if (t < from - 1e-6 || t >= until) return;
    const k = still ? 1 : pop((t - from) / 0.22);
    const gone = still ? 0 : out((t - until + 0.12) / 0.12);
    c.save();
    c.globalAlpha = (still ? 1 : Math.min(1, (t - from + 0.04) / 0.08)) * (1 - gone);
    c.translate(W / 2, y);
    c.scale(1.5 - 0.5 * k, 1.5 - 0.5 * k);
    lines.forEach((line, i) => write(line, 0, (i - (lines.length - 1) / 2) * size * 1.24, size));
    if (note) write(note, 0, size * 1.05, 34);
    c.restore();
  };

  const ending = (t, art, { brand: where }) => {
    const scale = 1.12 + t * 0.03;
    c.drawImage(art, (W - W * scale) / 2, (H - H * scale) / 2, W * scale, H * scale);
    // 文字のうしろだけを、しっかり暗くする
    const shade = c.createLinearGradient(0, 0, 0, H);
    for (const [at, dark] of [[0, 0.3], [0.2, 0.74], [0.62, 0.78], [0.85, 0.3], [1, 0.25]]) shade.addColorStop(at, `rgba(28, 11, 5, ${dark})`);
    c.fillStyle = shade;
    c.fillRect(0, 0, W, H);
    const k = 1.25 - 0.25 * pop(t / 0.25);
    const top = where === "top" ? 250 : 290;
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
  };

  return {
    play,
    total,
    draw(frame, image, art, version) {
      const t = frame / fps;
      c.setTransform(2, 0, 0, 2, 0, 0);
      c.globalAlpha = 1;
      if (image) {
        c.drawImage(image, 0, 0, W, H);
        // 字幕が読めるよう、上だけ少し暗くする
        const shade = c.createLinearGradient(0, 0, 0, 380);
        shade.addColorStop(0, "rgba(20, 9, 5, 0.6)");
        shade.addColorStop(1, "rgba(20, 9, 5, 0)");
        c.fillStyle = shade;
        c.fillRect(0, 0, W, 380);
        brand(version.brand);
        for (const item of film.captions) caption(item, t, version.brand === "top" ? 232 : 205);
      } else ending(t - play, art, version);
      // 場面の変わり目の光。はじめのコマには入れない
      const cuts = [...Object.values(starts).slice(1), play];
      const last = cuts.filter((at) => at <= t + 1e-6).at(-1);
      if (last !== undefined && t - last < 0.17) {
        c.globalAlpha = 0.5 * (1 - (t - last) / 0.17);
        c.fillStyle = "#fff3dc";
        c.fillRect(0, 0, W, H);
      }
      return canvas.toDataURL("image/jpeg", 0.95);
    },
  };
};
