export type SkillKey = "strike" | "pulse" | "overdrive";

export type SkillType = {
  name: string;
  text: string;
  // もう一度使えるまでの時間（秒）
  cooldown: number;
  // 場所を選んで使うか
  aimed: boolean;
};

export const SKILL_KEYS: readonly SkillKey[] = ["strike", "pulse", "overdrive"];

// 基地から出す必殺技。使うと、しばらく待つまで使えない
export const SKILLS: Record<SkillKey, SkillType> = {
  strike: { name: "軌道砲撃", text: "選んだ場所に、空から大きな一撃", cooldown: 55, aimed: true },
  pulse: { name: "電磁パルス", text: "すべての敵をしばらく止め、バリアを消す", cooldown: 70, aimed: false },
  overdrive: { name: "過給", text: "しばらくの間、すべての砲台が2倍の速さで撃つ", cooldown: 80, aimed: false },
};

// 軌道砲撃の広さ（マス）と、敵の体力の基準に対するダメージ
export const STRIKE_RADIUS = 1.35;
export const STRIKE_DAMAGE = 130;
export const PULSE_TIME = 3;
export const OVERDRIVE_TIME = 8;
export const OVERDRIVE_RATE = 2;
