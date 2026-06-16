import { useCallback, useState } from "react";

const KEY = "house-chores:profileId";

/**
 * Remembers which profile "this device" is, with no auth. Returns the stored
 * profile id and a setter that persists to localStorage.
 */
export function useLocalProfileId(): [string | null, (id: string | null) => void] {
  const [id, setId] = useState<string | null>(() => localStorage.getItem(KEY));

  const set = useCallback((value: string | null) => {
    if (value) localStorage.setItem(KEY, value);
    else localStorage.removeItem(KEY);
    setId(value);
  }, []);

  return [id, set];
}
