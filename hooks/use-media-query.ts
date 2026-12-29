import { useCallback, useSyncExternalStore } from "react";

/** 미디어 쿼리가 맞는지 알려줍니다. 서버에서는 알 수 없어 false로 그린 뒤 마운트 후에 맞춥니다. */
export function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia?.(query);

      list?.addEventListener("change", onChange);

      return () => list?.removeEventListener("change", onChange);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia?.(query).matches ?? false,
    () => false,
  );
}
