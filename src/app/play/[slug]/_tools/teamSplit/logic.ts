// チーム分けの計算（React 非依存）
import { TEAM_NAMES } from "@/app/play/[slug]/_tools/teamSplit/constants";

// teams: チーム数を指定する / size: 1チームの人数を指定する
export type SplitMode = "teams" | "size";

// 作るチームの数。人数を指定したときは、指定より少ない人数のチームを作らない（10人を3人ずつ → 3チーム）。
// チームの数はメンバーの人数を超えない
export function teamCountFor(memberCount: number, mode: SplitMode, value: number): number {
  if (memberCount <= 0) return 0;
  const count = mode === "teams" ? value : Math.floor(memberCount / Math.max(1, value));
  return Math.max(1, Math.min(count, memberCount));
}

// 各チームの人数（多いチームから順に。差は最大1人）
export function teamSizes(memberCount: number, count: number): number[] {
  return Array.from({ length: count }, (_, i) => Math.floor(memberCount / count) + (i < memberCount % count ? 1 : 0));
}

export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// ランダムに並べ替えてから、トランプを配るように順にチームへ入れる（人数の差は最大1人）
export function splitTeams(members: string[], count: number, random: () => number = Math.random): string[][] {
  const teams: string[][] = Array.from({ length: count }, () => []);
  shuffle(members, random).forEach((member, i) => teams[i % count].push(member));
  return teams;
}

// くじの束（引く順に並んだチームの番号）。チームごとの人数ぶんのくじを混ぜるので、誰がどの順で引いても人数がそろう
export function createDeck(people: number, count: number, random: () => number = Math.random): number[] {
  const deck = teamSizes(people, count).flatMap((size, team) => Array<number>(size).fill(team));
  return shuffle(deck, random);
}

// 配る順番（チーム A の1人目、B の1人目、…、A の2人目、…）
export function dealOrder(teams: string[][]): { team: number; position: number }[] {
  const order: { team: number; position: number }[] = [];
  const longest = Math.max(0, ...teams.map((team) => team.length));
  for (let position = 0; position < longest; position++) {
    teams.forEach((team, i) => {
      if (position < team.length) order.push({ team: i, position });
    });
  }
  return order;
}

export function teamName(index: number): string {
  return `チーム ${TEAM_NAMES[index] ?? index + 1}`;
}

// コピー用のテキスト（LINE などに貼れる形）
export function resultText(teams: string[][], leader: boolean): string {
  return teams
    .map((team, i) => {
      const names = team.map((name, j) => (leader && j === 0 ? `${name}（リーダー）` : name));
      return `【${teamName(i)}】${names.join("、")}`;
    })
    .join("\n");
}
