// Mengambil ID video dari berbagai bentuk link YouTube.
export function getYouTubeId(url) {
  try {
    const parsed = new URL(url);

    const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();

    let id = "";

    if (host === "youtu.be") {
      id = parsed.pathname.split("/").filter(Boolean)[0] || "";
    } else if (
      ["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)
    ) {
      const parts = parsed.pathname.split("/").filter(Boolean);

      id = ["embed", "shorts", "live"].includes(parts[0])
        ? parts[1] || ""
        : parsed.searchParams.get("v") || "";
    }

    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : "";
  } catch {
    return "";
  }
}

export function getYouTubeThumbnail(id) {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}