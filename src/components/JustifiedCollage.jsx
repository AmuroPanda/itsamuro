
import { useEffect, useMemo, useRef, useState } from "react";
import MediaRenderer from "./MediaRenderer";

function resolveImageUrl(src) {
  if (!src) return "";

  if (/^(https?:|data:|blob:)/i.test(src)) {
    return src;
  }

  const baseUrl = import.meta.env.BASE_URL || "/";
  const cleanBase = baseUrl.endsWith("/")
    ? baseUrl
    : `${baseUrl}/`;

  return `${cleanBase}${src.replace(/^\/+/, "")}`;
}

function buildRows(items, width, gap, targetHeight) {
  if (!items.length || width <= 0) return [];

  const rows = [];
  let currentRow = [];

  for (const item of items) {
    const ratio =
      item.width > 0 && item.height > 0
        ? item.width / item.height
        : 1;

    currentRow.push({
      ...item,
      ratio,
    });

    const totalRatio = currentRow.reduce(
      (sum, image) => sum + image.ratio,
      0
    );

    const estimatedHeight =
      (width - gap * (currentRow.length - 1)) / totalRatio;

    if (
      currentRow.length > 1 &&
      estimatedHeight < targetHeight
    ) {
      const lastImage = currentRow.pop();

      const completedRatio = currentRow.reduce(
        (sum, image) => sum + image.ratio,
        0
      );

      rows.push({
        images: currentRow,
        height:
          (width - gap * (currentRow.length - 1)) /
          completedRatio,
        justified: true,
      });

      currentRow = [lastImage];
    }
  }

  if (currentRow.length > 0) {
    const totalRatio = currentRow.reduce(
      (sum, image) => sum + image.ratio,
      0
    );

    const naturalHeight =
      (width - gap * (currentRow.length - 1)) / totalRatio;

    rows.push({
      images: currentRow,
      height: Math.min(naturalHeight, targetHeight),
      justified: false,
    });
  }

  return rows;
}

function JustifiedCollage({ items = [], onImageClick }) {
  const containerRef = useRef(null);

  const [containerWidth, setContainerWidth] = useState(0);
  const [dimensions, setDimensions] = useState({});
  const [loadedSources, setLoadedSources] = useState(false);

  // Ukur lebar area collage.
  useEffect(() => {
    const container = containerRef.current;

    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      setContainerWidth(entries[0]?.contentRect.width || 0);
    });

    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  // Ambil ukuran asli setiap gambar menggunakan URL yang benar.
  useEffect(() => {
    let cancelled = false;

    const imageItems = items.filter(
      (media) =>
        media.type === "image" ||
        /\.(jpe?g|png|webp|gif|avif)$/i.test(media.src || "")
    );

    if (!imageItems.length) {
      setLoadedSources(true);
      return;
    }

    setLoadedSources(false);

    const results = {};
    let completed = 0;

    function finishLoading() {
      completed += 1;

      if (completed !== imageItems.length || cancelled) return;

      setDimensions((previous) => ({
        ...previous,
        ...results,
      }));

      setLoadedSources(true);
    }

    imageItems.forEach((media) => {
      const image = new Image();
      const source = resolveImageUrl(media.src);

      image.onload = () => {
        results[media.src] = {
          width: image.naturalWidth,
          height: image.naturalHeight,
        };

        finishLoading();
      };

      image.onerror = () => {
        finishLoading();
      };

      image.src = source;

      if (image.complete && image.naturalWidth > 0) {
        results[media.src] = {
          width: image.naturalWidth,
          height: image.naturalHeight,
        };
        finishLoading();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [items]);

  const images = useMemo(
    () =>
      items.map((media, index) => ({
        ...media,
        id: `${media.src || "media"}-${index}`,
        width: dimensions[media.src]?.width || 0,
        height: dimensions[media.src]?.height || 0,
      })),
    [items, dimensions]
  );

  const rows = useMemo(() => {
    const gap = containerWidth <= 560 ? 5 : 8;
    const targetHeight = containerWidth <= 560 ? 125 : 240;

    return buildRows(
      images,
      containerWidth,
      gap,
      targetHeight
    );
  }, [images, containerWidth]);

  if (!items.length) return null;

  return (
    <div
      className={`justified-collage ${
        loadedSources ? "justified-collage-ready" : ""
      }`}
      ref={containerRef}
    >
      {rows.map((row, rowIndex) => {
        const gap = containerWidth <= 560 ? 5 : 8;

        return (
          <div
            className={`justified-collage-row ${
              row.justified
                ? "justified-collage-row-full"
                : "justified-collage-row-last"
            }`}
            key={`collage-row-${rowIndex}`}
            style={{
              height: `${row.height}px`,
              gap: `${gap}px`,
            }}
          >
            {row.images.map((media, imageIndex) => (
              <button
                type="button"
                className="justified-collage-item"
                key={media.id}
                style={{
                  flexGrow: row.justified ? media.ratio : 0,
                  flexBasis: row.justified
                    ? 0
                    : `${media.ratio * row.height}px`,
                }}
                onClick={() => onImageClick?.(media)}
                aria-label={`View ${
                  media.alt || `image ${imageIndex + 1}`
                } in full size`}
              >
                <MediaRenderer media={media} />

                <span
                  className="justified-collage-zoom"
                  aria-hidden="true"
                >
                  ↗
                </span>
              </button>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export default JustifiedCollage;
