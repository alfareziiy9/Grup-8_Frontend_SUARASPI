import { useEffect, useRef, useState } from "react";

/**
 * Mendeteksi apakah isian form berubah sejak form dibuka (isDirty).
 * Snapshot diambil saat `open` berubah menjadi true.
 */
export function useDirty(value, open) {
  const snapshot = useRef(null);
  const [, force] = useState(0);

  useEffect(() => {
    if (open) {
      snapshot.current = JSON.stringify(value ?? null);
      force((n) => n + 1);
    } else {
      snapshot.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open || snapshot.current === null) return false;
  return JSON.stringify(value ?? null) !== snapshot.current;
}
