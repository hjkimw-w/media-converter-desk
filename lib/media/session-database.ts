import type { FolderIdentity } from "@/lib/media/folders";
import type { ImageProcessOptions, ProcessResult, UploadedMedia, VideoProcessOptions } from "@/types/media";

const DATABASE_NAME = "media-convert-board";
const DATABASE_VERSION = 1;
const SESSIONS = "sessions";
const BLOBS = "blobs";

export type SavedMedia = Omit<UploadedMedia, "file" | "objectUrl" | "progress" | "result"> & {
  folder: FolderIdentity;
  result?: Omit<ProcessResult, "blob" | "objectUrl">;
};

export type SavedSession = {
  id: string;
  savedAt: number;
  items: SavedMedia[];
  selectedId?: string;
  imageOptions: ImageProcessOptions;
  videoOptions: VideoProcessOptions;
  filenameTemplate: string;
  archiveName: string;
};

export type BlobEntry = [key: string, blob: Blob];
export type LoadedSession = { session: SavedSession; blobs: Map<string, Blob> };

export type SessionChanges = {
  sessionId: string;
  /** 비우면 이 탭의 저장 내용을 지웁니다. */
  session?: SavedSession;
  blobs: BlobEntry[];
  removedKeys: string[];
};

export type SessionDatabase = {
  load: (sessionId: string) => Promise<LoadedSession | undefined>;
  /** 모두 저장되거나 하나도 저장되지 않습니다. */
  write: (changes: SessionChanges) => Promise<void>;
  deleteExpired: (savedBefore: number) => Promise<void>;
};

export const getFileKey = (itemId: string) => `file:${itemId}`;
export const getResultKey = (itemId: string) => `result:${itemId}`;

const getBlobKeys = (session: SavedSession) => session.items.flatMap(({ id }) => [getFileKey(id), getResultKey(id)]);

/** 파일 내용은 브라우저가 디스크로 복사해 두고 필요할 때만 읽으므로, 많이 저장해도 메모리를 차지하지 않습니다. */
export function createIndexedDbDatabase(): SessionDatabase {
  let connection: Promise<IDBDatabase> | undefined;
  const openTransaction = async (mode: IDBTransactionMode) => {
    connection ??= openDatabase();
    const transaction = (await connection).transaction([SESSIONS, BLOBS], mode);

    return { blobs: transaction.objectStore(BLOBS), sessions: transaction.objectStore(SESSIONS), transaction };
  };

  return {
    async load(sessionId) {
      const { blobs, sessions } = await openTransaction("readonly");
      const session: SavedSession | undefined = await toPromise(sessions.get(sessionId));

      if (!session) {
        return undefined;
      }

      const entries = await Promise.all(
        getBlobKeys(session).map(async (key): Promise<[string, Blob | undefined]> => [key, await toPromise(blobs.get(key))]),
      );

      return { blobs: new Map(entries.filter((entry): entry is BlobEntry => entry[1] !== undefined)), session };
    },
    async write({ blobs: entries, removedKeys, session, sessionId }) {
      const { blobs, sessions, transaction } = await openTransaction("readwrite");
      const isDone = waitForTransaction(transaction);

      removedKeys.forEach((key) => blobs.delete(key));
      entries.forEach(([key, blob]) => blobs.put(blob, key));

      if (session) {
        sessions.put(session);
      } else {
        sessions.delete(sessionId);
      }

      await isDone;
    },
    async deleteExpired(savedBefore) {
      const { blobs, sessions, transaction } = await openTransaction("readwrite");
      const isDone = waitForTransaction(transaction);
      const saved: SavedSession[] = await toPromise(sessions.getAll());

      saved
        .filter((session) => session.savedAt < savedBefore)
        .forEach((session) => {
          getBlobKeys(session).forEach((key) => blobs.delete(key));
          sessions.delete(session.id);
        });

      await isDone;
    },
  };
}

function openDatabase() {
  const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

  request.onupgradeneeded = () => {
    request.result.createObjectStore(SESSIONS, { keyPath: "id" });
    request.result.createObjectStore(BLOBS);
  };

  return toPromise(request);
}

function toPromise<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function waitForTransaction(transaction: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
}
