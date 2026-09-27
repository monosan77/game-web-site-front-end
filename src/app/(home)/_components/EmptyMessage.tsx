export function EmptyMessage({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}
