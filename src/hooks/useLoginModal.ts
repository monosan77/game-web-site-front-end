import { useAtom } from "jotai";
import { useCallback } from "react";
import { loginModalAtom, type LoginModalState } from "@/atoms/loginModal";

type OpenOptions = Partial<Omit<LoginModalState, "open">>;

export function useLoginModal() {
  const [state, setState] = useAtom(loginModalAtom);

  const open = useCallback(
    (options: OpenOptions = {}) => setState({ mode: "login", ...options, open: true }),
    [setState],
  );
  const close = useCallback(() => setState((prev) => ({ ...prev, open: false })), [setState]);
  const switchMode = useCallback(
    (mode: LoginModalState["mode"]) => setState((prev) => ({ ...prev, mode, initialError: undefined })),
    [setState],
  );

  return { state, open, close, switchMode };
}
