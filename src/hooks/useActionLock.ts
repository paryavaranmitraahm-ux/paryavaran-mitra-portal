import { useCallback, useRef, useState } from 'react';

/**
 * Lets one queue action run at a time. It stays locked briefly afterwards, so a
 * second tap cannot land on the card that has just moved into place.
 */
export function useActionLock(cooldownMs = 900) {
  const held = useRef(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const run = useCallback(
    async <T,>(key: string, action: () => Promise<T>): Promise<T | undefined> => {
      if (held.current) return undefined;
      held.current = true;
      setBusyKey(key);
      try {
        return await action();
      } finally {
        window.setTimeout(() => {
          held.current = false;
          setBusyKey(null);
        }, cooldownMs);
      }
    },
    [cooldownMs],
  );

  return { busyKey, run };
}
