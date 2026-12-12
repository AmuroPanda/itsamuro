// True bila halaman dimuat di dalam frame preview Edit Layout.
export const IS_LAYOUT_FRAME =
  typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).has("layout-frame");