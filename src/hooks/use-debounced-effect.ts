import { useEffect, useRef } from "react";

// Hook: debounced auto-save
export function useDebouncedEffect(fn: () => void, deps: unknown[], delay = 700) {
  const isFirst = useRef(true);
  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    const t = setTimeout(fn, delay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
