import { Clock, Heart, Trophy, type LucideIcon } from "lucide-react";

export type ProfileTab = "favorites" | "recent" | "rankings";

export const PROFILE_TABS: { value: ProfileTab; label: string; icon: LucideIcon }[] = [
  { value: "favorites", label: "お気に入り", icon: Heart },
  { value: "recent", label: "最近プレイ", icon: Clock },
  { value: "rankings", label: "マイランキング", icon: Trophy },
];

// 入力制限（back-end の ProfileUpdateRequest のバリデーションに合わせる）
export const BIO_MAX_LENGTH = 500;
