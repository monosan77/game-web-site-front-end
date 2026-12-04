import type { ReactNode } from "react";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { Text } from "@/components/ui/Text";

// プライバシーポリシー・利用規約・お問い合わせで共通の、読み物の画面

export function LegalDocument({
  title,
  updatedAt,
  children,
}: {
  title: string;
  updatedAt?: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-[768px] flex-col gap-6 px-4 pb-[90px] pt-6 sm:px-6 sm:pt-8">
      <Breadcrumb items={[{ label: title }]} />
      <div className="flex flex-col gap-2">
        <Text variant="title" as="h1" className="leading-9 tracking-[-0.75px]">
          {title}
        </Text>
        {updatedAt && (
          <Text as="p" variant="label" tone="muted" className="font-normal">
            {updatedAt} 制定
          </Text>
        )}
      </div>
      <div className="flex flex-col gap-8 rounded-3xl border border-border bg-card p-5 text-sm leading-7 text-foreground sm:p-8 sm:text-base sm:leading-8">
        {children}
      </div>
    </div>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <Text variant="subheading" as="h2" className="text-base sm:text-lg">
        {title}
      </Text>
      {children}
    </section>
  );
}

export function LegalList({ items }: { items: ReactNode[] }) {
  return (
    <ul className="flex list-disc flex-col gap-1.5 pl-5 marker:text-muted-foreground">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

// 本文中のリンク
export function LegalLink({ href, children }: { href: string; children: ReactNode }) {
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      className="font-medium text-primary underline underline-offset-4 hover:opacity-80"
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {children}
    </a>
  );
}
