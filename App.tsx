import { flushSync } from "react-dom";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  mountLegacyPrototype,
  restorePrototypeView,
} from "./legacy-prototype.js";

/** React owns the page markup; this adapter preserves the established demo flows. */
export function App() {
  const appRef = useRef<HTMLDivElement>(null);
  const mountingRef = useRef(false);
  const [markup, setMarkup] = useState("");

  useEffect(() => {
    const root = appRef.current;
    if (!root) return;
    mountingRef.current = true;
    const dispose = mountLegacyPrototype(root, (nextMarkup: string) => {
      if (mountingRef.current) {
        setMarkup(nextMarkup);
      } else {
        flushSync(() => setMarkup(nextMarkup));
      }
    });
    mountingRef.current = false;
    return dispose;
  }, []);

  useLayoutEffect(() => {
    if (markup) restorePrototypeView();
  }, [markup]);

  return (
    <div
      id="app"
      ref={appRef}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}
