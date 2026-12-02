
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

function getImageRatio(item) {
  if (item.width > 0 && item.height > 0) {
    return item.width / item.height;
  }

  return 1;
}

function calculateRowHeight(images, width, gap) {
  if (!images.length || width <= 0) return 0;

  const totalRatio = images.reduce(
    (sum, image) => sum + getImageRatio(image),
    0
  );

  const totalGap = gap * (images.length - 1);

  if (totalRatio <= 0) return 0;

  return Math.max(1, (width - totalGap) / totalRatio);
}

// Membagi gambar menjadi baris berisi 2–3 gambar.
// Pemilihan kelompok mempertimbangkan tinggi baris
// agar komposisinya tidak terlalu pendek atau terlalu tinggi.
function buildRows(items, width, gap, targetHeight) {
  if (!items.length || width <= 0) return [];

  const total = items.length;

  const dp = Array(total + 1).fill(null);

  dp[total] = {
    cost: 0,
    groups: [],
  };

  for (let i = total - 1; i >= 0; i--) {
    const possibleSizes =
      total === 1 ? [1] : [2, 3];

    for (const size of possibleSizes) {
      const end = i + size;

      if (end > total || !dp[end]) continue;

      const group = items.slice(i, end).map((item) => ({
        ...item,
        ratio: getImageRatio(item),
      }));

      const height = calculateRowHeight(
        group,
        width,
        gap
      );

      if (height <= 0) continue;

      // Mengutamakan tinggi baris yang mendekati target.
      const ratio = height / targetHeight;

      const heightCost = Math.pow(
        Math.log(Math.max(ratio, 0.01)),
        2
      );

      // Sedikit preferensi pada komposisi yang tidak terlalu padat.
      const compositionCost = size === 3 ? 0.015 : 0;

      const cost =
        heightCost +
        compositionCost +
        dp[end].cost;

      if (!dp[i] || cost < dp[i].cost) {
        dp[i] = {
          cost,
          groups: [group, ...dp[end].groups],
        };
      }
    }
  }

  // Fallback jika jumlah gambar tidak dapat dibagi 2–3.
  const groups = dp[0]?.groups || [items];

  return groups.map((images) => ({
    images,
    height: calculateRowHeight(images, width, gap),
  }));
}

function JustifiedCollage({ items = [], onImageClick }) {
  const containerRef = useRef(null);

  const [containerWidth, setContainerWidth] = useState(0);
  const [dimensions, setDimensions] = useState({});

  // Mengukur lebar container secara responsif.
  useEffect(() => {
    const container = containerRef.current;

    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width || 0;

      setContainerWidth(width);
    });

    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  // Membaca dimensi asli gambar.
  useEffect(() => {
    let cancelled = false;

    const imageItems = items.filter(
      (media) =>
        media.type === "image" ||
        /\.(jpe?g|png|webp|gif|avif)$/i.test(media.src || "")
    );

    if (!imageItems.length) return;

    const loadImageDimensions = imageItems.map((media) => {
      return new Promise((resolve) => {
        const image = new Image();
        let settled = false;

        const finish = (result) => {
          if (settled) return;

          settled = true;
          resolve(result);
        };

        image.onload = () => {
          finish({
            src: media.src,
            width: image.naturalWidth,
            height: image.naturalHeight,
          });
        };

        image.onerror = () => finish(null);

        image.src = resolveImageUrl(media.src);

        if (image.complete) {
          if (image.naturalWidth > 0) {
            finish({
              src: media.src,
              width: image.naturalWidth,
              height: image.naturalHeight,
            });
          } else {
            finish(null);
          }
        }
      });
    });

    Promise.all(loadImageDimensions).then((results) => {
      if (cancelled) return;

      const newDimensions = {};

      results.forEach((result) => {
        if (!result) return;

        newDimensions[result.src] = {
          width: result.width,
          height: result.height,
        };
      });

      setDimensions((previous) => ({
        ...previous,
        ...newDimensions,
      }));
    });

    return () => {
      cancelled = true;
    };
  }, [items]);

  // Menggabungkan data gambar dengan dimensi aslinya.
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

  const gap = containerWidth <= 560 ? 5 : 8;

  const targetHeight =
    containerWidth <= 560 ? 145 : 230;

  const rows = useMemo(
    () =>
      buildRows(
        images,
        containerWidth,
        gap,
        targetHeight
      ),
    [images, containerWidth, gap, targetHeight]
  );

  if (!items.length) return null;

  return (
    <div
      className="justified-collage"
      ref={containerRef}
    >
      {rows.map((row, rowIndex) => (
        <div
          className="justified-collage-row"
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
                width: `${media.ratio * row.height}px`,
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
      ))}
    </div>
  );
}

export default JustifiedCollage;
