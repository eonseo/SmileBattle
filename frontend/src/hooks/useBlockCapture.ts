import { useEffect, useState, useCallback } from 'react';

/**
 * 스크린 캡처 감지 시 경고 모달을 제어하는 커스텀 훅
 * - Win+Shift+S (keydown으로 키 수집 → keyup으로 조합 판별)
 * - PrintScreen (keyup)
 */
export function useBlockCapture() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const warn = () => setOpen(true);
    const pressed = new Set<string>();

    const onKeyDown = (e: KeyboardEvent) => {
      pressed.add(e.key);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      pressed.add(e.key);

      const hasWinShiftS = pressed.has('Meta') && pressed.has('Shift') && (pressed.has('s') || pressed.has('S'));
      const hasPrintScreen = e.key === 'PrintScreen';

      if (hasWinShiftS || hasPrintScreen) {
        warn();
      }

      pressed.delete(e.key);
    };

    const onBlur = () => {
      pressed.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  return { open, close };
}
