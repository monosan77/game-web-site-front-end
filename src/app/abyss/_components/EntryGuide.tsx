import { ABYSS_EPITAPH_EXAMPLE, ABYSS_KEYS, ABYSS_PILLARS } from "@/app/abyss/_constants/entry";
import { cn } from "@/lib/utils";

const CARD_CLASS = "rounded-[18px] border border-[#23283a] bg-[#12141e] p-6 sm:p-7";
const HEADING_CLASS = "text-[22px] font-extrabold text-[#f5efe4]";
const BODY_CLASS = "mt-3 text-[15px] leading-[1.8] text-[#a8b1c4]";

// どんなゲームか・遊び方・墓標と一言・今週の深淵
export function EntryGuide() {
  return (
    <div className="flex justify-center">
      <div className="flex w-full max-w-[1280px] flex-col gap-10 px-4 pt-12 pb-6 sm:px-6 lg:pt-16">
        <section>
          <h2 className="text-[28px] font-extrabold text-[#f5efe4]">どんなゲームか</h2>
          <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
            {ABYSS_PILLARS.map((pillar) => (
              <li key={pillar.title} className={CARD_CLASS}>
                <span aria-hidden="true" className={cn("block size-10 rounded-[10px]", pillar.accent)} />
                <h3 className="mt-4 text-lg font-extrabold text-[#f5efe4]">{pillar.title}</h3>
                <p className="mt-2 text-[15px] leading-[1.8] text-[#a8b1c4]">{pillar.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* キーの操作は PC でしか使わないため、狭い幅では出さない */}
          <section className={cn(CARD_CLASS, "hidden lg:block")}>
            <h2 className={HEADING_CLASS}>遊び方</h2>
            <dl className="mt-5 flex flex-col gap-2.5">
              {ABYSS_KEYS.map((key) => (
                <div key={key.label} className="flex items-center gap-4">
                  <dt className="w-[170px] shrink-0 text-[15px] text-[#cbd5e1]">{key.label}</dt>
                  <dd className="rounded-lg border border-b-[3px] border-[#343a52] bg-[#1c2030] px-2.5 py-0.5 font-[family-name:var(--font-dotgothic)] text-[15px] text-[#f5efe4]">
                    {key.keys}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <div className="flex flex-col gap-5">
            <section className={CARD_CLASS}>
              <h2 className={HEADING_CLASS}>墓標と一言</h2>
              <p className={BODY_CLASS}>
                倒れると、その回に拾った武器と金がその場の墓標に残る。墓標には、言葉を3つ選んで一言を残せる。
              </p>
              <p className="mt-4 inline-block border-2 border-[#8ec5ff] bg-[#0a0c14] px-4 py-3 font-[family-name:var(--font-dotgothic)] text-lg text-[#e6f1ff]">
                {ABYSS_EPITAPH_EXAMPLE}
              </p>
            </section>
            <section className={CARD_CLASS}>
              <h2 className={HEADING_CLASS}>今週の深淵</h2>
              <p className={BODY_CLASS}>
                地図は毎週月曜の
                0時に作り直される。同じ週なら全員が同じ形のダンジョンに潜るので、墓標の場所に意味が出る。
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
