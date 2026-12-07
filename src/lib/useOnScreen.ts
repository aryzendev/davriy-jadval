import { useEffect, useRef, useState } from 'react';

/**
 * Element ekranda ko‘rinadimi (IntersectionObserver).
 * 3D sahnalar ko‘rinmay turganda kadr chizishni to‘xtatish uchun ishlatiladi — protsessor va batareya tejaladi.
 */
export function useOnScreen<T extends Element>(margin = '120px') {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);
  return [ref, visible] as const;
}
