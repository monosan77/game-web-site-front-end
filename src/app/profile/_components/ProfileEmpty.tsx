import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ROUTES } from "@/constants/routes";

type ProfileEmptyProps = {
  icon: LucideIcon;
  message: string;
  description: string;
};

// タブの中身が0件のとき（ゲーム一覧への導線を出す）
export function ProfileEmpty({ icon: Icon, message, description }: ProfileEmptyProps) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border py-16 text-center">
      <Icon size={28} strokeWidth={1.5} absoluteStrokeWidth className="text-muted-foreground" />
      <div className="flex flex-col gap-1">
        <Text as="p" className="font-medium">
          {message}
        </Text>
        <Text as="p" variant="label" tone="muted" className="font-normal">
          {description}
        </Text>
      </div>
      <Link href={ROUTES.contents("GAME")} className={buttonVariants({ variant: "outline", className: "font-bold" })}>
        ゲームを探す
      </Link>
    </div>
  );
}
