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

// maxresdefault = 1280x720 (tajam). Bila tidak tersedia, turun satu per satu.
const THUMBNAIL_CHAIN = ["maxresdefault", "sddefault", "hqdefault"];

export function getYouTubeThumbnail(id, quality = "maxresdefault") {
  return `https://i.ytimg.com/vi/${id}/${quality}.jpg`;
}

// Pasang di <img onLoad onError>. YouTube mengembalikan error 404 atau gambar
// placeholder kecil (120px) bila kualitas yang diminta tidak ada.
export function handleThumbnailFallback(event) {
  const image = event.currentTarget;

  const match = image.src.match(/\/vi\/([^/]+)\/([a-z0-9]+)\.jpg/i);

  if (!match) return;

  const broken = event.type === "error" || image.naturalWidth <= 120;

  if (!broken) return;

  const index = THUMBNAIL_CHAIN.indexOf(match[2]);

  if (index === -1 || index === THUMBNAIL_CHAIN.length - 1) return;

  image.src = getYouTubeThumbnail(match[1], THUMBNAIL_CHAIN[index + 1]);
}