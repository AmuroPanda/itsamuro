import { useEffect, useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

import rawLayout from "../data/layoutSettings.json";
import { IS_LAYOUT_FRAME } from "../layout/frame";
import { buildLayoutCss } from "../layout/layoutCss";
import { getPageKey, normalizeLayout } from "../layout/layoutSchema";
import {
  collectTextEntries,
  getActiveDevice,
  startTextSync,
} from "../layout/textSync";

// Dihitung sekali. Tanpa inline style dan tanpa kedipan.
const layout = normalizeLayout(rawLayout);
const layoutCss = buildLayoutCss(layout);

function LayoutRuntime() {
  const { pathname } = useLocation();

  // Penanda halaman dipakai selector CSS agar pengaturan tidak bocor antar halaman.
  useLayoutEffect(() => {
    document.documentElement.dataset.page = getPageKey(pathname);
  }, [pathname]);

  useEffect(() => {
    // Di frame preview, Edit Layout yang mengatur CSS dan teks draft.
    if (IS_LAYOUT_FRAME) return undefined;

    const style = document.createElement("style");

    style.id = "layout-runtime";
    style.textContent = layoutCss;

    document.head.appendChild(style);

    const stopTextSync = startTextSync(document, (win) =>
      collectTextEntries(
        layout,
        getActiveDevice(win),
        document.documentElement.dataset.page || "home"
      )
    );

    return () => {
      stopTextSync();
      style.remove();
    };
  }, []);

  return null;
}

export default LayoutRuntime;