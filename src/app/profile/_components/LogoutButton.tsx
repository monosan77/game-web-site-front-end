"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { ROUTES } from "@/constants/routes";
import { useLogout } from "@/hooks/useAuthMutations";

// ログアウト後はホームへ遷移する（docs/screen-transition.md）
export function LogoutButton() {
  const router = useRouter();
  const logoutMutation = useLogout();

  return (
    <Button
      variant="outline"
      disabled={logoutMutation.isPending}
      onClick={() => logoutMutation.mutate(undefined, { onSuccess: () => router.push(ROUTES.home) })}
      className="h-12 w-full gap-1 bg-card font-bold text-red-500 hover:text-red-600"
    >
      {/* Button は子の svg を size-4 にするため、size- クラスで上書きする */}
      <LogOut size={18} className="size-[18px]" />
      ログアウト
    </Button>
  );
}
