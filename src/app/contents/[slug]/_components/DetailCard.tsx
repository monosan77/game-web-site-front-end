import { cn } from "@/lib/utils";

type DetailCardProps = React.HTMLAttributes<HTMLElement> & {
  as?: "section" | "div" | "aside";
};

// 詳細画面の白いカード（Figma「Container」コンポーネント）
export function DetailCard({ as: Tag = "section", className, ...props }: DetailCardProps) {
  return (
    <Tag
      className={cn(
        "flex w-full flex-col gap-4 rounded-3xl border border-border bg-card p-6",
        className,
      )}
      {...props}
    />
  );
}
