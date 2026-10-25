import { Gamepad2, Wrench } from "lucide-react";
import { ROUTES } from "@/constants/routes";

// ヘッダーのナビ（PC のヘッダーとスマホのメニューで共通）
export const NAV_LINKS = [
  { href: ROUTES.contents("GAME"), label: "ゲーム", icon: Gamepad2 },
  { href: ROUTES.contents("TOOL"), label: "ツール", icon: Wrench },
];
