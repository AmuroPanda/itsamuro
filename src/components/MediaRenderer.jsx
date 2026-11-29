
import "../styles/media-renderer.css";

function resolveMediaUrl(src) {
  if (!src) return "";

  if (/^(https?:|data:|blob:)/i.test(src)) {
    return src;
  }

  const baseUrl = import.meta.env.BASE_URL || "/";
  const cleanBase = baseUrl.endsWith("/")
    ? baseUrl
    : `${baseUrl}/`;

  const cleanSrc = src.replace(/^\/+/, "");

  return `${cleanBase}${cleanSrc}`;
}

function getYouTubeEmbedUrl(url) {
  try {
    const parsedUrl = new URL(url);

    const host = parsedUrl.hostname
      .replace(/^www\./i, "")
      .toLowerCase();

    let videoId = "";

    if (host === "youtu.be") {
      videoId =
        parsedUrl.pathname.split("/").filter(Boolean)[0] || "";
    } else if (
      [
        "youtube.com",
        "m.youtube.com",
        "youtube-nocookie.com",
      ].includes(host)
    ) {
      const pathParts = parsedUrl.pathname
        .split("/")
        .filter(Boolean);

      if (
        ["embed", "shorts", "live"].includes(pathParts[0])
      ) {
        videoId = pathParts[1] || "";
      } else {
        videoId = parsedUrl.searchParams.get("v") || "";
      }
    }

    if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return null;
    }

    return `https://www.youtube-nocookie.com/embed/${videoId}`;
  } catch {
    return null;
  }
}

function MediaRenderer({ media }) {
  if (!media || !media.type || !media.src) {
    return null;
  }

  const {
    type,
    src,
    alt,
    title,
    poster,
  } = media;

  const mediaUrl = resolveMediaUrl(src);

  // IMAGE & GIF
  if (type === "image" || type === "gif") {
    return (
      <figure className="media-item media-image">
        <img
          src={mediaUrl}
          alt={alt || title || "Portfolio artwork"}
          loading="lazy"
          decoding="async"
        />
      </figure>
    );
  }

  // VIDEO LOKAL
  if (type === "video") {
    return (
      <figure className="media-item media-video">
        <video
          controls
          playsInline
          preload="metadata"
          poster={poster ? resolveMediaUrl(poster) : undefined}
        >
          <source src={mediaUrl} />
          Your browser does not support video playback.
        </video>
      </figure>
    );
  }

  // YOUTUBE & YOUTUBE SHORTS
  if (type === "youtube" || type === "youtube-shorts") {
    const embedUrl = getYouTubeEmbedUrl(src);
    const isShorts = type === "youtube-shorts";

    if (!embedUrl) {
      return (
        <p className="media-error">
          Invalid YouTube URL.
        </p>
      );
    }

    return (
      <div
        className={`media-item media-youtube ${
          isShorts ? "media-youtube-short" : ""
        }`}
      >
        <iframe
          src={embedUrl}
          title={title || "YouTube portfolio video"}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    );
  }

  // AUDIO LOKAL
  if (type === "audio") {
    return (
      <div className="media-item media-audio">
        <span className="media-audio-title">
          {title || "Audio"}
        </span>

        <audio controls preload="metadata">
          <source src={mediaUrl} />
          Your browser does not support audio playback.
        </audio>
      </div>
    );
  }

  return (
    <p className="media-error">
      Unsupported media type: {type}
    </p>
  );
}

export default MediaRenderer;
