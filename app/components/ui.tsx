import { useEffect, useRef, useState, type ComponentProps } from "react";
import { useHotkeys } from "react-hotkeys-hook";

export function Heading({ className = "", ...props }: ComponentProps<"h2">) {
  return <h2 className={`text-xl leading-[1.3] font-[650] tracking-[-0.015em] ${className}`} {...props} />;
}

export function Text({ className = "", ...props }: ComponentProps<"p">) {
  return <p className={`text-lg leading-[1.65] ${className}`} {...props} />;
}

/** j/k step through a list of `count` elements and escape clears; the selection scrolls into view. */
export function useSelection<T extends HTMLElement>(count: number, block: ScrollLogicalPosition) {
  const [selected, setSelected] = useState<number | null>(null);
  const refs = useRef<(T | null)[]>([]);
  useEffect(() => {
    if (selected !== null) refs.current[selected]?.scrollIntoView({ behavior: "smooth", block });
  }, [selected]);
  const options = { preventDefault: true };
  useHotkeys("j", () => setSelected((i) => (i === null ? 0 : Math.min(i + 1, count - 1))), options, [count]);
  useHotkeys("k", () => setSelected((i) => (i === null ? count - 1 : Math.max(i - 1, 0))), options, [count]);
  useHotkeys("escape", () => setSelected(null), options);
  return { selected, refs };
}
