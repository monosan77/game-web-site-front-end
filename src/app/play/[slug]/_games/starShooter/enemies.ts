// 雑魚の種類。動き方と撃ち方は logic.ts の moveEnemy にある

export type EnemyKind = "drone" | "weaver" | "swooper" | "gunner" | "sprayer" | "tank" | "dasher";

export type EnemyType = {
  label: string;
  hp: number;
  radius: number;
  // 動く速さ（px/s）。突っ込む敵は突っ込むときの速さ
  speed: number;
  points: number;
  // 弾を撃つ間隔（秒）。撃たない敵は 0
  fireInterval: number;
  color: string;
};

export const ENEMY_TYPES: Record<EnemyKind, EnemyType> = {
  // まっすぐ降りてくる。撃たない（数で押してくる）
  drone: { label: "ドローン", hp: 2, radius: 12, speed: 120, points: 100, fireInterval: 0, color: "#fb7185" },
  // 左右に揺れながら降りてきて、ときどき真下に大きな弾を落とす
  weaver: { label: "ウィーバー", hp: 6, radius: 14, speed: 80, points: 150, fireInterval: 1.8, color: "#a78bfa" },
  // 画面の横から弧を描いて入ってきて、途中で1回、自機をねらって3方向に撃つ
  swooper: { label: "スウーパー", hp: 3, radius: 12, speed: 190, points: 120, fireInterval: 0, color: "#22d3ee" },
  // 上のほうで止まり、自機をねらって5連射する。しばらくすると下へ去る
  gunner: { label: "ガンナー", hp: 14, radius: 16, speed: 120, points: 300, fireInterval: 1.6, color: "#fbbf24" },
  // 上のほうで止まり、回しながら輪の形に弾をばらまく
  sprayer: { label: "スプレイヤー", hp: 22, radius: 18, speed: 100, points: 500, fireInterval: 1.2, color: "#e879f9" },
  // 固い大型。ゆっくり降りながら、大きな弾を扇形に撃つ
  tank: { label: "タンク", hp: 50, radius: 26, speed: 38, points: 800, fireInterval: 1.6, color: "#34d399" },
  // 上で一瞬止まってから、自機のいた位置へ突っ込む
  dasher: { label: "ダッシャー", hp: 5, radius: 14, speed: 330, points: 250, fireInterval: 0, color: "#fb923c" },
};
