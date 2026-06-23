import { useEffect, useRef } from "react";

interface UseAutoLockOptions {
  timeoutMinutes: number;
  onLock: () => void;
  enabled: boolean;
}

export function useAutoLock({ timeoutMinutes, onLock, enabled }: UseAutoLockOptions) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onLockRef = useRef(onLock);
  onLockRef.current = onLock;

  useEffect(() => {
    if (!enabled || timeoutMinutes <= 0) return;

    const resetTimer = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        onLockRef.current();
      }, timeoutMinutes * 60 * 1000);
    };

    const events = ["mousemove", "keydown", "click", "scroll"];
    events.forEach((event) => window.addEventListener(event, resetTimer));

    resetTimer();

    const handleBlur = () => {
      onLockRef.current();
    };
    window.addEventListener("blur", handleBlur);

    return () => {
      events.forEach((event) => window.removeEventListener(event, resetTimer));
      window.removeEventListener("blur", handleBlur);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [timeoutMinutes, enabled]);
}
