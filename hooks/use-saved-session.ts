import { useEffect, useState } from "react";
import { SESSION_STORAGE_KEY } from "@/lib/media/restore-script";
import { createSessionSaver } from "@/lib/media/saved-session";
import { createIndexedDbDatabase, type SessionDatabase } from "@/lib/media/session-database";
import { useMediaStore } from "@/stores/media-store";

const SAVE_DELAY_MS = 300;
/** 탭을 닫으면 저장 내용을 찾아갈 방법이 없어집니다. 하루가 지난 것은 다음 접속 때 지웁니다. */
const SESSION_LIFETIME_MS = 24 * 60 * 60 * 1000;

const browserDatabase = typeof indexedDB === "undefined" ? undefined : createIndexedDbDatabase();

/**
 * 추가한 파일과 결과, 설정을 이 탭에 임시로 저장하고 새로고침하면 되살립니다.
 *
 * shortcut: 탭을 복제하면 두 탭이 같은 저장 내용을 함께 씁니다. 문제가 되면 Web Locks로 탭을 구분합니다.
 *
 * @returns 저장하지 못해 새로고침하면 사라질 파일 수
 */
export function useSavedSession(database: SessionDatabase | undefined = browserDatabase) {
  const [unsavedCount, setUnsavedCount] = useState(0);

  useEffect(() => {
    const { getState, setState, subscribe } = useMediaStore;
    const previousId = readSessionId();
    const sessionId = previousId ?? crypto.randomUUID();
    let isStopped = false;
    let saveTimer: number | undefined;
    let saving = Promise.resolve();
    let unsubscribe: (() => void) | undefined;

    const finishRestoring = () => {
      // 되살린 목록이 화면에 들어간 다음에 풀어야 행이 새로 추가된 것처럼 움직이지 않습니다.
      window.requestAnimationFrame(() => document.documentElement.removeAttribute("data-restoring"));
    };

    if (!database) {
      finishRestoring();
      return () => getState().clearItems();
    }

    const saver = createSessionSaver({
      database,
      onSaved: ({ hasSavedFiles, unsavedCount: count }) => {
        if (!isStopped) {
          writeSessionId(hasSavedFiles ? sessionId : undefined);
          setUnsavedCount(count);
        }
      },
      sessionId,
    });
    // 진행률이 바뀔 때마다 쓰지 않도록, 바뀐 것이 있어도 일정 간격으로만 저장합니다.
    const scheduleSave = () => {
      saveTimer ??= window.setTimeout(() => {
        saveTimer = undefined;
        saving = saving.then(() => (isStopped ? undefined : saver.save(getState())));
      }, SAVE_DELAY_MS);
    };
    const start = async () => {
      try {
        const saved = previousId ? await database.load(previousId) : undefined;

        if (saved && !isStopped) {
          const restored = saver.restore(saved);

          setState((state) => ({
            ...restored,
            items: [...restored.items, ...state.items],
            selectedId: restored.items.some((item) => item.id === restored.selectedId)
              ? restored.selectedId
              : (restored.items[0]?.id ?? state.selectedId),
          }));
        }
      } catch {
        // ignore: 저장 내용을 읽지 못해도 새로 시작해 쓸 수 있어야 합니다.
      }

      if (isStopped) {
        return;
      }

      finishRestoring();
      // 되살리기 전에 저장을 시작하면 비어 있는 목록이 저장 내용을 덮어씁니다.
      unsubscribe = subscribe(scheduleSave);

      if (getState().items.length > 0) {
        scheduleSave();
      }

      await database.deleteExpired(Date.now() - SESSION_LIFETIME_MS).catch(() => {
        // ignore: 정리에 실패하면 다음 접속 때 다시 시도합니다.
      });
    };

    void start();

    return () => {
      isStopped = true;
      window.clearTimeout(saveTimer);
      unsubscribe?.();
      getState().clearItems();
    };
  }, [database]);

  return unsavedCount;
}

function readSessionId() {
  try {
    return window.sessionStorage.getItem(SESSION_STORAGE_KEY) ?? undefined;
  } catch {
    // ignore: 저장소가 막힌 브라우저에서는 되살릴 것도 없습니다.
    return undefined;
  }
}

function writeSessionId(sessionId: string | undefined) {
  try {
    if (sessionId) {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, sessionId);
    } else {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // ignore: 되살리지 못할 뿐 변환에는 영향이 없습니다.
  }
}
