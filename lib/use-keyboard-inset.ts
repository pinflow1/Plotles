import { useEffect, useState } from "react";

/**
 * How much of the bottom of the screen the on-screen keyboard covers (0 when
 * there is none). Fixed elements are anchored to the layout viewport, which the
 * keyboard sits on top of — so anything that has to stay reachable while typing
 * is lifted by this much.
 */
export function useKeyboardInset(): number {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => {
      const covered = window.innerHeight - vv.height - vv.offsetTop;
      // A browser toolbar sliding in or out moves this by a few dozen px, and
      // pinch-zoom shrinks the visual viewport too — neither is a keyboard.
      setInset(vv.scale <= 1.05 && covered > 100 ? Math.round(covered) : 0);
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);

  return inset;
}
