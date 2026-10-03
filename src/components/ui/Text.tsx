import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

// design-document.md 3章「タイプスケール」に対応
const textVariants = cva("", {
  variants: {
    variant: {
      display: "text-4xl font-bold tracking-tight sm:text-6xl",
      title: "text-3xl font-bold",
      heading: "text-xl font-bold",
      subheading: "text-base font-bold",
      body: "text-sm",
      label: "text-xs font-bold",
      micro: "text-2xs font-bold",
    },
    tone: {
      default: "text-foreground",
      muted: "text-muted-foreground",
      // 親要素の色を引き継ぐ、または className で色を指定する場合に使う
      inherit: "",
    },
  },
  defaultVariants: {
    variant: "body",
    tone: "default",
  },
})

type TextVariant = NonNullable<VariantProps<typeof textVariants>["variant"]>

type TextTag = "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div"

// as を省略した場合のタグ
const DEFAULT_TAGS: Record<TextVariant, TextTag> = {
  display: "h1",
  title: "h1",
  heading: "h2",
  subheading: "h3",
  body: "p",
  label: "span",
  micro: "span",
}

type TextProps = React.HTMLAttributes<HTMLElement> &
  VariantProps<typeof textVariants> & {
    as?: TextTag
  }

function Text({ as, variant, tone, className, ...props }: TextProps) {
  const Tag = as ?? DEFAULT_TAGS[variant ?? "body"]
  return (
    <Tag
      data-slot="text"
      className={cn(textVariants({ variant, tone }), className)}
      {...props}
    />
  )
}

export { Text, textVariants }
