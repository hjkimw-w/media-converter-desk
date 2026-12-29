import { DEFAULT_ARCHIVE_NAME } from "@/lib/media/archive";
import { applyFolderIdentity, getFolderIdentity } from "@/lib/media/folders";
import {
  getFileKey,
  getResultKey,
  type BlobEntry,
  type LoadedSession,
  type SavedMedia,
  type SavedSession,
  type SessionDatabase,
} from "@/lib/media/session-database";
import type { UploadedMedia } from "@/types/media";

/** 이보다 많으면 디스크 복사가 길어지고, 브라우저가 이 사이트의 저장 내용을 통째로 지울 수 있습니다. */
export const MAX_SAVED_BYTES = 500 * 1024 * 1024;
/** 한 번에 쓰는 파일 수. 저장 도중 새로고침해도 앞서 끝난 묶음은 남습니다. */
const BLOBS_PER_WRITE = 20;

export type SessionState = Omit<SavedSession, "id" | "items" | "savedAt"> & { items: UploadedMedia[] };
export type SaveStatus = { hasSavedFiles: boolean; unsavedCount: number };

/**
 * 작업 상태를 이 기기의 브라우저에 저장하고 되살립니다.
 * 파일 내용은 처음 한 번만 쓰고, 이후에는 이름·순서·설정 같은 작은 기록만 다시 씁니다.
 */
export function createSessionSaver({
  database,
  onSaved,
  sessionId,
}: {
  database: SessionDatabase;
  onSaved: (status: SaveStatus) => void;
  sessionId: string;
}) {
  const savedBlobs = new Map<string, Blob>();
  // 실패한 파일을 매번 다시 시도하면 저장할 때마다 같은 파일을 또 읽습니다.
  const rejectedKeys = new Set<string>();
  let lastRecord = "";

  return {
    async save(state: SessionState) {
      const wantedBlobs = new Map(selectBlobsWithinLimit(state.items));
      const removedKeys = [...savedBlobs.keys()].filter((key) => !wantedBlobs.has(key));

      if (removedKeys.length > 0) {
        rejectedKeys.clear();
      }

      const missingBlobs = [...wantedBlobs].filter(([key, blob]) => savedBlobs.get(key) !== blob && !rejectedKeys.has(key));
      const batches = missingBlobs.length > 0 ? chunk(missingBlobs, BLOBS_PER_WRITE) : [[]];

      while (batches.length > 0) {
        const batch = batches.shift() ?? [];
        const batchKeys = new Set(batch.map(([key]) => key));
        // 다시 변환한 결과는 같은 키에 새 내용이 들어갑니다. 저장된 것이 이전 내용이면 새 정보를 붙이지 않습니다.
        const record = toSavedState(
          state,
          (key) => batchKeys.has(key) || (wantedBlobs.has(key) && savedBlobs.get(key) === wantedBlobs.get(key)),
        );
        const serializedRecord = JSON.stringify(record);

        if (batch.length === 0 && removedKeys.length === 0 && serializedRecord === lastRecord) {
          break;
        }

        try {
          await database.write({
            blobs: batch,
            removedKeys,
            session: record.items.length > 0 ? { ...record, id: sessionId, savedAt: Date.now() } : undefined,
            sessionId,
          });
          removedKeys.forEach((key) => savedBlobs.delete(key));
          batch.forEach(([key, blob]) => savedBlobs.set(key, blob));
          lastRecord = serializedRecord;
        } catch (error) {
          if (isQuotaError(error)) {
            [batch, ...batches].flat().forEach(([key]) => rejectedKeys.add(key));
            break;
          }

          if (batch.length > 1) {
            // 디스크에서 바뀌었거나 지워진 파일 하나 때문에 나머지까지 잃지 않도록 하나씩 다시 씁니다.
            batches.unshift(...chunk(batch, 1));
          } else {
            batchKeys.forEach((key) => rejectedKeys.add(key));
          }
        }
      }

      onSaved({
        hasSavedFiles: savedBlobs.size > 0,
        unsavedCount: state.items.filter((item) => !savedBlobs.has(getFileKey(item.id))).length,
      });
    },
    restore({ blobs, session }: LoadedSession): SessionState {
      const { id: _id, items, savedAt: _savedAt, ...settings } = session;

      // 방금 읽은 파일을 곧바로 다시 쓰지 않게 합니다.
      blobs.forEach((blob, key) => savedBlobs.set(key, blob));

      return {
        ...settings,
        // 예전에는 기본 이름이 입력값으로 저장되었습니다. 비워야 안내 문구로 보입니다.
        archiveName: settings.archiveName === DEFAULT_ARCHIVE_NAME ? "" : settings.archiveName,
        items: items.flatMap((item) => toUploadedMedia(item, blobs) ?? []),
      };
    },
  };
}

function toSavedState({ items, ...settings }: SessionState, isSaved: (key: string) => boolean) {
  return {
    archiveName: settings.archiveName,
    filenameTemplate: settings.filenameTemplate,
    imageOptions: settings.imageOptions,
    selectedId: settings.selectedId,
    videoOptions: settings.videoOptions,
    items: items
      .filter((item) => isSaved(getFileKey(item.id)))
      .map(({ file, objectUrl: _objectUrl, progress: _progress, result, ...item }): SavedMedia => {
        if (!result || !isSaved(getResultKey(item.id))) {
          return { ...item, folder: getFolderIdentity(file) };
        }

        const { blob: _blob, objectUrl: _resultUrl, ...savedResult } = result;

        return { ...item, folder: getFolderIdentity(file), result: savedResult };
      }),
  };
}

function toUploadedMedia({ folder, result, ...item }: SavedMedia, blobs: Map<string, Blob>): UploadedMedia | undefined {
  const file = blobs.get(getFileKey(item.id));
  const resultBlob = blobs.get(getResultKey(item.id));

  if (!(file instanceof File)) {
    return undefined;
  }

  applyFolderIdentity(file, folder);

  const media = {
    ...item,
    file,
    // 미지원 파일은 처음 추가할 때도 미리보기 주소를 만들지 않습니다.
    objectUrl: item.error?.code === "unsupported_file_type" ? "" : URL.createObjectURL(file),
  };

  if (result && resultBlob) {
    return {
      ...media,
      progress: 100,
      result: { ...result, blob: resultBlob, objectUrl: URL.createObjectURL(resultBlob) },
      status: "completed",
    };
  }

  // 변환 중이던 작업은 새로고침으로 끊겼으므로 처음부터 다시 할 수 있게 합니다.
  return { ...media, progress: 0, status: item.status === "failed" ? "failed" : "idle" };
}

/** 원본을 모두 담은 다음 남는 자리에 결과를 담습니다. 결과는 다시 변환하면 되지만 원본은 되찾을 수 없습니다. */
function selectBlobsWithinLimit(items: UploadedMedia[]) {
  let remainingBytes = MAX_SAVED_BYTES;
  const entries: BlobEntry[] = [
    ...items.map((item): BlobEntry => [getFileKey(item.id), item.file]),
    ...items.flatMap((item): BlobEntry[] => (item.result ? [[getResultKey(item.id), item.result.blob]] : [])),
  ];

  return entries.filter(([, blob]) => {
    const fits = blob.size <= remainingBytes;

    remainingBytes -= fits ? blob.size : 0;

    return fits;
  });
}

function chunk<T>(values: T[], size: number) {
  return Array.from({ length: Math.ceil(values.length / size) }, (_, index) => values.slice(index * size, (index + 1) * size));
}

function isQuotaError(error: unknown) {
  return error instanceof DOMException && error.name === "QuotaExceededError";
}
