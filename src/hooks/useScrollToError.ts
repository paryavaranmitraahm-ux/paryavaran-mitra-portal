import { useEffect, useRef, useState } from 'react';

/**
 * Scrolls the error banner into view when it appears. Call `retry()` on each
 * submit so that the same message scrolls again.
 */
export function useScrollToError<T extends HTMLElement>(...errors: Array<string | null>) {
  const ref = useRef<T>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [attempt, ...errors]);

  return { ref, retry: () => setAttempt((n) => n + 1) };
}
