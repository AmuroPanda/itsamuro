import { useEffect, useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

import rawLayout from "../data/layoutSettings.json";
import { IS_LAYOUT_FRAME } from "../layout/frame";
import { buildLayoutCss } from "../layout/layoutCss";
import { getPageKey, normalizeLayout } from "../layout/layoutSchema";

// Dihitung sekali. Tanpa observer, tanpa inline style, tanpa kedipan.
const layoutCss = buildLayoutCss(normalizeLayout(rawLayout));

function LayoutRuntime() {
  const { pathname } = useLocation();

  // Penanda halaman dipakai selector CSS agar pengaturan tidak bocor antar halaman.
  useLayoutEffect(() => {
    document.documentElement.dataset.page = getPageKey(pathname);
  }, [pathname]);

  useEffect(() => {
    // Di frame preview, Edit Layout yang mengatur CSS draft.
    if (IS_LAYOUT_FRAME) return undefined;

    const style = document.createElement("style");

    style.id = "layout-runtime";
    style.textContent = layoutCss;

    document.head.appendChild(style);

    return () => style.remove();
  }, []);

  return null;
}

export default LayoutRuntime;