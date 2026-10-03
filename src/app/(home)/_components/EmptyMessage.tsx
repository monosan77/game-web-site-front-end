import { Text } from "@/components/ui/Text";

export function EmptyMessage({ children }: { children: React.ReactNode }) {
  return (
    <Text
      tone="muted"
      className="rounded-2xl border border-dashed border-border py-10 text-center"
    >
      {children}
    </Text>
  );
}
