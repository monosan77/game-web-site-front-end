"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMe } from "@/hooks/useMe";
import { ApiError } from "@/lib/api-client";
import { type AbyssCloudSave, getAbyssSave, putAbyssSave } from "@/services/abyss";

// ログインしている人の進み具合を、サーバーにも保存する（doc-repo/06-games/abyss/README.md 9節、03-api/api-design.md「進み具合の保存」）。
// ゲームはいつも localStorage（SAVE_KEY）に保存し、ここがその中身をサーバーへ送る。
// SYNC_KEY には、最後にサーバーとそろえたユーザー・版（revision）と、そのあとブラウザで変わったか（dirty）を覚える

const SAVE_KEY = "pikopla-abyss-v1";
const SYNC_KEY = "pikopla-abyss-sync-v1";
// 保存が続くとき（階を降りるたびなど）に、まとめて送るまで待つ時間
const PUT_DELAY_MS = 4000;

type SyncMeta = { userId: string; revision: number | null; dirty: boolean };

/** どちらで続けるかを選んでもらうときに出す、進み具合の要約 */
export type AbyssSaveSummary = { deepest: number; runs: number; bank: number };
export type AbyssSaveConflict = { local: AbyssSaveSummary; server: AbyssSaveSummary };

function readMeta(): SyncMeta | null {
  try {
    return JSON.parse(window.localStorage.getItem(SYNC_KEY) ?? "null") as SyncMeta | null;
  } catch {
    return null;
  }
}

function writeMeta(meta: SyncMeta) {
  try {
    window.localStorage.setItem(SYNC_KEY, JSON.stringify(meta));
  } catch {
    // 覚えられなくても、次に開いたときに比べ直す
  }
}

function readLocal(): Record<string, unknown> | null {
  try {
    return JSON.parse(window.localStorage.getItem(SAVE_KEY) ?? "null") as Record<string, unknown> | null;
  } catch {
    return null;
  }
}

// まだ遊んでいない進み具合（ゲームを開くと、冒険者の ID だけの保存ができる）。サーバーの進み具合と比べるときは、ないものとして扱う
function isFresh(data: Record<string, unknown> | null): boolean {
  return !data || (!data.runs && !data.bank && !data.deepest);
}

function summary(data: Record<string, unknown>): AbyssSaveSummary {
  const num = (v: unknown) => (typeof v === "number" ? v : 0);
  return { deepest: num(data.deepest), runs: num(data.runs), bank: num(data.bank) };
}

/**
 * reload は、localStorage に書いた進み具合でゲームを起動し直す関数。
 * ready が false の間（開いたときにサーバーと比べている間）は、ゲームを始めさせない
 */
export function useAbyssCloudSave(reload: () => void) {
  const { data: me, isPending } = useMe();
  const userId = me?.id ?? null;
  const [conflict, setConflict] = useState<(AbyssSaveConflict & { remote: AbyssCloudSave }) | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const adopt = useCallback(
    (remote: AbyssCloudSave, uid: string) => {
      try {
        window.localStorage.setItem(SAVE_KEY, JSON.stringify(remote.data));
      } catch {
        return;
      }
      writeMeta({ userId: uid, revision: remote.revision, dirty: false });
      reload();
    },
    [reload],
  );

  // ブラウザの進み具合をサーバーへ送る。ほかの PC で先に保存されていたら（409）比べ直す
  const push = useCallback(async (uid: string, revision: number | null): Promise<"ok" | "conflict" | "failed"> => {
    const data = readLocal();
    if (!data) return "ok";
    try {
      const r = await putAbyssSave(data, revision);
      // 送っている間にまた変わっていたら、dirty のままにして次に送る
      const changed = JSON.stringify(readLocal()) !== JSON.stringify(data);
      writeMeta({ userId: uid, revision: r.revision, dirty: changed });
      return "ok";
    } catch (e) {
      return e instanceof ApiError && e.status === 409 ? "conflict" : "failed";
    }
  }, []);

  // 開いたとき（とログインしたとき）に、サーバーの進み具合と比べる。送る途中でほかの PC に先を越されたら、比べ直す
  const sync = useCallback(
    async (uid: string) => {
      for (let tries = 0; tries < 3; tries++) {
        let remote: AbyssCloudSave | null;
        try {
          remote = await getAbyssSave();
        } catch (e) {
          if (!(e instanceof ApiError && e.status === 404)) return; // 通信できなければ、ブラウザの進み具合で遊ぶ
          remote = null;
        }
        const meta = readMeta();
        const mine = meta && meta.userId === uid ? meta : null;
        const local = readLocal();
        if (!remote) {
          // まだ遊んでいなければ送らず、このユーザーの保存として覚えておく（遊んだら送る）
          if (isFresh(local)) {
            writeMeta({ userId: uid, revision: null, dirty: false });
            return;
          }
          if ((await push(uid, null)) !== "conflict") return;
          continue;
        }
        if (mine && mine.revision === remote.revision) {
          if (!mine.dirty || (await push(uid, remote.revision)) !== "conflict") return;
          continue;
        }
        // ほかの PC で新しく保存されていて、このブラウザでは変わっていない（か、何もない）なら、サーバーの進み具合を使う
        if (isFresh(local) || (mine && !mine.dirty)) {
          adopt(remote, uid);
          return;
        }
        setConflict({ local: summary(local!), server: summary(remote.data), remote });
        return;
      }
    },
    [adopt, push],
  );

  // 開いたときの読み込みが済んだユーザー。ログインしていなければ、待たずに始められる
  const [syncedUser, setSyncedUser] = useState<string | null>(null);
  const started = useRef<string | null>(null);
  useEffect(() => {
    if (isPending || !userId || started.current === userId) return;
    started.current = userId;
    void sync(userId).finally(() => setSyncedUser(userId));
  }, [isPending, userId, sync]);
  const ready = !isPending && (!userId || syncedUser === userId);

  // ゲームが保存するたびに呼ぶ。少し待ってからまとめて送る
  const notifyPersist = useCallback(() => {
    if (!userId || !ready || conflict) return;
    const meta = readMeta();
    if (meta?.userId !== userId) return;
    writeMeta({ ...meta, dirty: true });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const m = readMeta();
      if (m?.userId !== userId || !m.dirty) return;
      void push(userId, m.revision).then((r) => {
        if (r === "conflict") void sync(userId);
      });
    }, PUT_DELAY_MS);
  }, [userId, ready, conflict, push, sync]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // どちらで続けるかを選んでもらったとき
  const chooseLocal = useCallback(async () => {
    if (!userId || !conflict) return;
    writeMeta({ userId, revision: conflict.remote.revision, dirty: true });
    setConflict(null);
    if ((await push(userId, conflict.remote.revision)) === "conflict") await sync(userId);
  }, [userId, conflict, push, sync]);

  const chooseServer = useCallback(() => {
    if (!userId || !conflict) return;
    const remote = conflict.remote;
    setConflict(null);
    adopt(remote, userId);
  }, [userId, conflict, adopt]);

  return { ready, conflict, notifyPersist, chooseLocal, chooseServer, nickname: me?.nickname ?? null };
}
