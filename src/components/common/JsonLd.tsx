// 構造化データ（JSON-LD）。検索エンジンにページの内容（ゲーム・パンくずなど）を伝える。
// 値に含まれる「<」で script タグを閉じられないよう、エスケープする（node_modules/next/dist/docs/app/guides/json-ld.md）
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
