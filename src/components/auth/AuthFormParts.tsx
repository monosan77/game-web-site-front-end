import { CircleAlert, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function AuthSubmitButton({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <Button
      type="submit"
      disabled={pending}
      className="h-12 w-full text-sm font-bold shadow-[0_4px_3px_rgba(0,0,0,0.1),0_2px_2px_rgba(0,0,0,0.1)]"
    >
      {pending && <LoaderCircle className="size-4 animate-spin" />}
      {children}
    </Button>
  );
}

export function FormError({ message }: { message: string }) {
  return (
    <p role="alert" className="flex items-start gap-1.5 text-xs leading-4 text-destructive">
      <CircleAlert size={14} className="mt-px shrink-0" />
      {message}
    </p>
  );
}
