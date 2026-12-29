import type { SavedSession, SessionChanges, SessionDatabase } from "./session-database";

/** 테스트용 메모리 저장소. jsdom에는 IndexedDB가 없습니다. */
export function createMemoryDatabase() {
  const blobs = new Map<string, Blob>();
  const sessions = new Map<string, SavedSession>();
  const writes: SessionChanges[] = [];
  let rejection: { key: string; error: Error } | undefined;
  let attempts = 0;

  return {
    blobs,
    writes,
    get attempts() {
      return attempts;
    },
    /** 이 키가 든 쓰기를 통째로 실패시킵니다. 실제 트랜잭션도 하나가 실패하면 모두 되돌립니다. */
    rejectBlob(key: string | undefined, error = new Error("rejected")) {
      rejection = key === undefined ? undefined : { key, error };
    },
    async load(sessionId) {
      const session = sessions.get(sessionId);

      return session && { blobs: new Map(blobs), session };
    },
    async write(changes) {
      attempts += 1;

      if (rejection && changes.blobs.some(([key]) => key === rejection?.key)) {
        throw rejection.error;
      }

      writes.push(changes);
      changes.removedKeys.forEach((key) => blobs.delete(key));
      changes.blobs.forEach(([key, blob]) => blobs.set(key, blob));

      if (changes.session) {
        sessions.set(changes.sessionId, structuredClone(changes.session));
      } else {
        sessions.delete(changes.sessionId);
      }
    },
    async deleteExpired() {
      // 만료 정리는 실제 IndexedDB에서만 의미가 있습니다.
    },
  } satisfies SessionDatabase & Record<string, unknown>;
}
