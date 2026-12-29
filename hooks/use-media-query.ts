import { useCallback, useSyncExternalStore } from "react";

/** 목록과 미리보기를 한 화면에 나란히 두지 못하는 너비. Tailwind의 `max-md`와 같습니다. */
export const MOBILE_QUERY = "(max-width: 767px)";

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
