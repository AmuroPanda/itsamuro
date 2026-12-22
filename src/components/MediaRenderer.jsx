import { useEffect, useId, useSyncExternalStore } from "react";

import {
  getYouTubeId,
  getYouTubeThumbnail,
  handleThumbnailFallback,
} from "../utils/youtube";

import "../styles/media-renderer.css";
import "../styles/youtube-facade.css";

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

/* =========================================
   SATU VIDEO YOUTUBE AKTIF PADA SATU WAKTU
   ========================================= */

let activeYouTubeId = null;

const listeners = new Set();

function setActiveYouTube(id) {
  if (activeYouTubeId === id) return;

  activeYouTubeId = id;
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);

  return () => listeners.delete(listener);
}

function getActiveYouTube() {
  return activeYouTubeId;
}

function pauseLocalVideos(except) {
  document.querySelectorAll(".media-video video").forEach((video) => {
    if (video !== except) video.pause();
  });
}

// Menampilkan thumbnail dengan tombol play. Pemutar YouTube baru dimuat
// saat diklik, dan dilepas lagi saat video lain diputar.
function YouTubeEmbed({ src, title, isShorts }) {
  const uid = useId();

  const activeId = useSyncExternalStore(
    subscribe,
    getActiveYouTube,
    getActiveYouTube
  );

  const playing = activeId === uid;

  // Bila komponen dilepas saat sedang aktif, kosongkan status aktif.
  useEffect(
    () => () => {
      if (activeYouTubeId === uid) setActiveYouTube(null);
    },
    [uid]
  );

  const id = getYouTubeId(src);

  if (!id) {
    return <p className="media-error">Invalid YouTube URL.</p>;
  }

  const label = title || "YouTube portfolio video";

  function handlePlay() {
    pauseLocalVideos(null);
    setActiveYouTube(uid);
  }

  return (
    <div
      className={`media-item media-youtube ${
        isShorts ? "media-youtube-short" : ""
      }`}
    >
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`}
          title={label}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          className="media-youtube-facade"
          onClick={handlePlay}
          aria-label={`Play ${label}`}
        >
          <img
            src={getYouTubeThumbnail(id)}
            alt=""
            loading="lazy"
            decoding="async"
            onLoad={handleThumbnailFallback}
            onError={handleThumbnailFallback}
          />

          <span className="media-youtube-play" aria-hidden="true" />
        </button>
      )}
    </div>
  );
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
          onPlay={(event) => {
            setActiveYouTube(null);
            pauseLocalVideos(event.currentTarget);
          }}
        >
          <source src={mediaUrl} />
          Your browser does not support video playback.
        </video>
      </figure>
    );
  }

  // YOUTUBE & YOUTUBE SHORTS
  if (type === "youtube" || type === "youtube-shorts") {
    return (
      <YouTubeEmbed
        src={src}
        title={title}
        isShorts={type === "youtube-shorts"}
      />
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