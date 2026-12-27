import { Text } from "@/components/ui/Text";
import { DetailCard } from "@/app/contents/[slug]/_components/DetailCard";
import { eto, TABLE_FROM, toWareki } from "@/utils/wareki";

// 日本の今の年。サーバーの時計は UTC のため、日本時間で決める（年が変わったら、ISR で遅くとも1時間で新しくなる）
function currentYearInJapan(): number {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tokyo", year: "numeric" }).format(new Date()));
}

// 和暦・西暦・年齢の早見表。検索から早見表を見に来た人が、ツールを開かなくても見られるように、詳細画面にも出す
// （ツールの画面は noindex で、検索結果に載るのはこの画面だけ）。中身はツールの早見表と同じ
export function WarekiChartCard() {
  const currentYear = currentYearInJapan();
  const years = Array.from({ length: currentYear - TABLE_FROM + 1 }, (_, i) => currentYear - i);

  return (
    <DetailCard>
      <Text variant="heading">{currentYear}年の和暦・西暦・年齢早見表</Text>
      <Text tone="muted">
        {TABLE_FROM}年（昭和元年）から{currentYear}年（{toWareki(currentYear).join(" / ")}
        ）までの一覧です。年齢は、今年の誕生日を迎えたあとの年齢です。
      </Text>
      {/* 100行以上あるため、枠の中でスクロールする（キーボードでも動かせるように tabIndex を付ける） */}
      <div
        role="region"
        aria-label="和暦・西暦・年齢早見表"
        tabIndex={0}
        className="max-h-[480px] overflow-y-auto rounded-2xl border border-border"
      >
        <table className="w-full text-sm tabular-nums">
          <thead className="sticky top-0 bg-muted text-xs whitespace-nowrap text-muted-foreground">
            <tr>
              <th scope="col" className="px-3 py-2 text-left font-bold">
                西暦
              </th>
              <th scope="col" className="px-3 py-2 text-left font-bold">
                和暦
              </th>
              <th scope="col" className="px-3 py-2 text-right font-bold">
                年齢
              </th>
              <th scope="col" className="px-3 py-2 text-left font-bold">
                干支
              </th>
            </tr>
          </thead>
          <tbody>
            {years.map((year) => (
              <tr key={year} className="border-t border-border">
                <td className="px-3 py-1.5 whitespace-nowrap">{year}年</td>
                <td className="px-3 py-1.5">{toWareki(year).join(" / ")}</td>
                <td className="px-3 py-1.5 text-right whitespace-nowrap">{currentYear - year}歳</td>
                <td className="px-3 py-1.5 whitespace-nowrap">
                  {/* 狭い幅では、読み（うま など）を省いて1行に収める */}
                  {eto(year).slice(0, 1)}
                  <span className="max-sm:hidden">{eto(year).slice(1)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DetailCard>
  );
}
