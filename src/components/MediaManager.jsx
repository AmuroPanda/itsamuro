import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import portfolio from "../data/portfolio";
import generatedMedia from "../data/generatedMedia";
import mediaManagerData from "../data/mediaManager.json";
import {
  getYouTubeId,
  getYouTubeThumbnail,
  handleThumbnailFallback,
} from "../utils/youtube";

import "../styles/media-manager.css";

const API = "/__media-manager";
const YOUTUBE_URL = /^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\//i;

const MODE_LABELS = {
  "youtube-gallery": "Landscape videos",
  "shorts-grid": "Portrait videos (Shorts)",
};

const UPLOAD_ACCEPT =
  ".jpg,.jpeg,.png,.webp,.gif,.mp4,.webm,.mov,.mp3,.wav,.ogg,.m4a";

/* =========================================
   UTILITAS
   ========================================= */

async function api(path, options) {
  const response = await fetch(`${API}${path}`, options);

  let data = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok || !data?.success) {
    throw new Error(data?.message || "Permintaan gagal.");
  }

  return data;
}

function postJson(path, body) {
  return api(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("File tidak bisa dibaca."));

    reader.readAsDataURL(file);
  });
}

// Urutan tersimpan lebih dulu, file baru menyusul di belakang
// (sama dengan aturan generate-media.js).
function applyOrder(files, order) {
  if (!Array.isArray(order) || order.length === 0) return files;

  const existing = new Set(files);
  const listed = new Set(order);

  return [
    ...order.filter((name) => existing.has(name)),
    ...files.filter((name) => !listed.has(name)),
  ];
}

function moveItem(list, from, to) {
  const next = [...list];
  const [item] = next.splice(from, 1);

  next.splice(to, 0, item);

  return next;
}

function uniqueName(name, existing) {
  const taken = new Set(existing.map((item) => item.toLowerCase()));

  if (!taken.has(name.toLowerCase())) return name;

  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  const extension = dot > 0 ? name.slice(dot) : "";

  let counter = 2;

  while (taken.has(`${base}-${counter}${extension}`.toLowerCase())) {
    counter += 1;
  }

  return `${base}-${counter}${extension}`;
}

function galleryUrl(assetPath, filename) {
  const base = import.meta.env.BASE_URL || "/";
  const clean = base.endsWith("/") ? base : `${base}/`;

  const encoded = [
    "assets",
    "projects",
    ...assetPath.split("/"),
    "gallery",
    filename,
  ]
    .map(encodeURIComponent)
    .join("/");

  return `${clean}${encoded}`;
}

const isPicture = (name) => /\.(jpe?g|png|webp|gif)$/i.test(name);
const isMovie = (name) => /\.(mp4|webm|mov)$/i.test(name);

function cloneGroups(groups) {
  return JSON.parse(JSON.stringify(groups));
}

function initialGroups(subcategory) {
  const saved = mediaManagerData[subcategory.assetPath]?.youtubeProjects;

  const source =
    saved ??
    (subcategory.projects || []).filter(
      (project) => project.mode in MODE_LABELS
    );

  return cloneGroups(source);
}

/* =========================================
   INPUT POSISI
   ========================================= */

function PositionInput({ index, total, onMove }) {
  const [text, setText] = useState(null);

  function commit() {
    const number = parseInt(text, 10);

    setText(null);

    if (!Number.isFinite(number)) return;

    const target = Math.max(1, Math.min(total, number)) - 1;

    if (target !== index) onMove(index, target);
  }

  return (
    <input
      type="number"
      className="mm-position"
      min={1}
      max={total}
      value={text ?? index + 1}
      aria-label="Posisi"
      onChange={(event) => setText(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
      }}
    />
  );
}

/* =========================================
   PANEL GAMBAR (urutan galeri)
   ========================================= */

function ImagesPanel({ assetPath, onDirty }) {
  const [files, setFiles] = useState([]);
  const [savedOrder, setSavedOrder] = useState([]);
  const [config, setConfig] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [dragIndex, setDragIndex] = useState(null);
  const [overIndex, setOverIndex] = useState(null);

  const inputRef = useRef(null);

  const dirty = JSON.stringify(files) !== JSON.stringify(savedOrder);

  useEffect(() => {
    onDirty(dirty);

    return () => onDirty(false);
  }, [dirty, onDirty]);

  useEffect(() => {
    let cancelled = false;

    api(`/state?assetPath=${encodeURIComponent(assetPath)}`)
      .then((data) => {
        if (cancelled) return;

        const ordered = applyOrder(data.files, data.config?.order);

        setFiles(ordered);
        setSavedOrder(ordered);
        setConfig(data.config || {});
        setLoading(false);
      })
      .catch((error) => {
        if (cancelled) return;

        setMessage(error.message);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [assetPath]);

  function reorder(from, to) {
    setFiles((previous) => moveItem(previous, from, to));
  }

  async function save() {
    setBusy(true);
    setMessage("Menyimpan...");

    try {
      await postJson("/save", {
        assetPath,
        regenerate: true,
        data: { ...config, order: files },
      });

      setSavedOrder(files);
      setConfig((previous) => ({ ...previous, order: files }));
      setMessage("Urutan tersimpan dan sudah diterapkan ke website.");
    } catch (error) {
      setMessage(error.message);
    }

    setBusy(false);
  }

  async function upload(fileList) {
    const picked = [...fileList];

    if (!picked.length) return;

    setBusy(true);

    const names = [...files];
    const uploaded = [];
    const errors = [];

    for (const [index, file] of picked.entries()) {
      setMessage(`Mengunggah ${index + 1} dari ${picked.length}...`);

      try {
        const filename = uniqueName(file.name, names);
        const data = await readAsDataUrl(file);

        await postJson("/upload", { assetPath, filename, data });

        names.push(filename);
        uploaded.push(filename);
      } catch (error) {
        errors.push(`${file.name}: ${error.message}`);
      }
    }

    // File baru otomatis berada di posisi terakhir.
    setFiles((previous) => [...previous, ...uploaded]);
    setSavedOrder((previous) => [...previous, ...uploaded]);

    setMessage(
      errors.length
        ? `${uploaded.length} berhasil. Gagal: ${errors.join(" | ")}`
        : `${uploaded.length} file berhasil diunggah.`
    );

    setBusy(false);
  }

  async function remove(name) {
    if (!window.confirm(`Hapus "${name}" secara permanen dari folder?`)) {
      return;
    }

    setBusy(true);

    try {
      await postJson("/delete", { assetPath, filename: name });

      setFiles((previous) => previous.filter((item) => item !== name));
      setSavedOrder((previous) => previous.filter((item) => item !== name));
      setMessage(`"${name}" dihapus.`);
    } catch (error) {
      setMessage(error.message);
    }

    setBusy(false);
  }

  function handleDrop(event, index) {
    event.preventDefault();

    if (dragIndex !== null && dragIndex !== index) {
      reorder(dragIndex, index);
    }

    setDragIndex(null);
    setOverIndex(null);
  }

  return (
    <div className="mm-panel">
      <div className="mm-bar">
        <button
          type="button"
          className="mm-primary"
          onClick={save}
          disabled={!dirty || busy}
        >
          SAVE ORDER
        </button>

        <button
          type="button"
          onClick={() => setFiles(savedOrder)}
          disabled={!dirty || busy}
        >
          RESET
        </button>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
        >
          + UPLOAD
        </button>

        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          accept={UPLOAD_ACCEPT}
          onChange={(event) => {
            upload(event.target.files);
            event.target.value = "";
          }}
        />

        {dirty && <span className="mm-badge">● BELUM DISIMPAN</span>}
      </div>

      <p className="mm-hint">
        Seret kartu untuk mengubah posisi, atau pakai tombol panah dan kolom
        nomor. Cover selalu tampil pertama di galeri. Gambar di sini mengikuti
        setelahnya.
      </p>

      {message && <p className="mm-status">{message}</p>}

      {loading ? (
        <p className="mm-empty">Memuat...</p>
      ) : files.length === 0 ? (
        <p className="mm-empty">
          Folder gallery masih kosong. Klik + UPLOAD untuk menambah gambar.
        </p>
      ) : (
        <ol className="mm-grid">
          {files.map((name, index) => (
            <li
              key={name}
              className={[
                "mm-card",
                dragIndex === index ? "is-dragging" : "",
                dragIndex !== null &&
                overIndex === index &&
                dragIndex !== index
                  ? "is-over"
                  : "",
              ].join(" ")}
              draggable={!busy}
              onDragStart={(event) => {
                setDragIndex(index);
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", String(index));
              }}
              onDragOver={(event) => {
                event.preventDefault();
                setOverIndex(index);
              }}
              onDrop={(event) => handleDrop(event, index)}
              onDragEnd={() => {
                setDragIndex(null);
                setOverIndex(null);
              }}
            >
              <div className="mm-thumb">
                {isPicture(name) ? (
                  <img
                    src={galleryUrl(assetPath, name)}
                    alt=""
                    loading="lazy"
                    draggable={false}
                  />
                ) : (
                  <span>{isMovie(name) ? "VIDEO" : "AUDIO"}</span>
                )}

                <b className="mm-index">{index + 1}</b>
              </div>

              <span className="mm-name" title={name}>
                {name}
              </span>

              <div className="mm-actions">
                <button
                  type="button"
                  title="Ke awal"
                  disabled={index === 0}
                  onClick={() => reorder(index, 0)}
                >
                  ⇤
                </button>

                <button
                  type="button"
                  title="Geser maju"
                  disabled={index === 0}
                  onClick={() => reorder(index, index - 1)}
                >
                  ←
                </button>

                <PositionInput
                  index={index}
                  total={files.length}
                  onMove={reorder}
                />

                <button
                  type="button"
                  title="Geser mundur"
                  disabled={index === files.length - 1}
                  onClick={() => reorder(index, index + 1)}
                >
                  →
                </button>

                <button
                  type="button"
                  title="Ke akhir"
                  disabled={index === files.length - 1}
                  onClick={() => reorder(index, files.length - 1)}
                >
                  ⇥
                </button>

                <button
                  type="button"
                  className="mm-danger"
                  title="Hapus file"
                  disabled={busy}
                  onClick={() => remove(name)}
                >
                  ×
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/* =========================================
   PANEL YOUTUBE
   ========================================= */

function AddVideo({ onAdd }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");

  function submit() {
    const result = onAdd(url.trim());

    if (result) {
      setError(result);
    } else {
      setUrl("");
      setError("");
    }
  }

  return (
    <div className="mm-add">
      <input
        type="url"
        value={url}
        placeholder="Tempel link YouTube lalu tekan Enter"
        aria-label="Link YouTube"
        onChange={(event) => setUrl(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") submit();
        }}
      />

      <button type="button" onClick={submit}>
        + ADD
      </button>

      {error && <span className="mm-error">{error}</span>}
    </div>
  );
}

function YouTubePanel({ subcategory, onDirty }) {
  const assetPath = subcategory.assetPath;

  const [config, setConfig] = useState(
    () => mediaManagerData[assetPath] || {}
  );

  const [groups, setGroups] = useState(() => initialGroups(subcategory));

  const [savedJson, setSavedJson] = useState(() =>
    JSON.stringify(initialGroups(subcategory))
  );

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const dirty = JSON.stringify(groups) !== savedJson;

  useEffect(() => {
    onDirty(dirty);

    return () => onDirty(false);
  }, [dirty, onDirty]);

  function updateGroup(index, patch) {
    setGroups((previous) =>
      previous.map((group, i) => (i === index ? { ...group, ...patch } : group))
    );
  }

  function updateMedia(groupIndex, mediaIndex, patch) {
    setGroups((previous) =>
      previous.map((group, i) =>
        i === groupIndex
          ? {
              ...group,
              media: group.media.map((item, j) =>
                j === mediaIndex ? { ...item, ...patch } : item
              ),
            }
          : group
      )
    );
  }

  function moveMedia(groupIndex, from, to) {
    setGroups((previous) =>
      previous.map((group, i) =>
        i === groupIndex
          ? { ...group, media: moveItem(group.media, from, to) }
          : group
      )
    );
  }

  function removeMedia(groupIndex, mediaIndex) {
    setGroups((previous) =>
      previous.map((group, i) =>
        i === groupIndex
          ? {
              ...group,
              media: group.media.filter((_, j) => j !== mediaIndex),
            }
          : group
      )
    );
  }

  // Mengembalikan pesan error, atau null bila berhasil.
  function addMedia(groupIndex, url) {
    if (!YOUTUBE_URL.test(url) || !getYouTubeId(url)) {
      return "Link YouTube tidak valid.";
    }

    setGroups((previous) =>
      previous.map((group, i) =>
        i === groupIndex
          ? {
              ...group,
              media: [
                ...group.media,
                { src: url, title: `Video ${group.media.length + 1}` },
              ],
            }
          : group
      )
    );

    return null;
  }

  function addGroup(mode) {
    setGroups((previous) => [
      ...previous,
      {
        id: `group-${Date.now().toString(36)}`,
        title: MODE_LABELS[mode],
        mode,
        media: [],
      },
    ]);
  }

  function removeGroup(index) {
    if (!window.confirm("Hapus grup video ini beserta semua link-nya?")) {
      return;
    }

    setGroups((previous) => previous.filter((_, i) => i !== index));
  }

  async function save() {
    const errors = [];

    groups.forEach((group) => {
      group.media.forEach((item, index) => {
        const src = (item.src || "").trim();

        if (!YOUTUBE_URL.test(src) || !getYouTubeId(src)) {
          errors.push(
            `${group.title} #${index + 1}: link tidak valid (${src || "kosong"})`
          );
        }
      });
    });

    if (errors.length) {
      setMessage(errors.join(" | "));
      return;
    }

    const cleaned = groups.map((group) => ({
      id: group.id,
      title: group.title.trim() || MODE_LABELS[group.mode],
      mode: group.mode,
      media: group.media.map((item, index) => ({
        type: group.mode === "shorts-grid" ? "youtube-shorts" : "youtube",
        src: item.src.trim(),
        title: (item.title || "").trim() || `Video ${index + 1}`,
      })),
    }));

    setBusy(true);
    setMessage("Menyimpan...");

    try {
      await postJson("/save", {
        assetPath,
        data: { ...config, youtubeProjects: cleaned },
      });

      setConfig((previous) => ({ ...previous, youtubeProjects: cleaned }));
      setGroups(cleaned);
      setSavedJson(JSON.stringify(cleaned));
      setMessage("Link video tersimpan.");
    } catch (error) {
      setMessage(error.message);
    }

    setBusy(false);
  }

  return (
    <div className="mm-panel">
      <div className="mm-bar">
        <button
          type="button"
          className="mm-primary"
          onClick={save}
          disabled={!dirty || busy}
        >
          SAVE VIDEOS
        </button>

        <button
          type="button"
          onClick={() => setGroups(JSON.parse(savedJson))}
          disabled={!dirty || busy}
        >
          RESET
        </button>

        <button type="button" onClick={() => addGroup("youtube-gallery")}>
          + LANDSCAPE GROUP
        </button>

        <button type="button" onClick={() => addGroup("shorts-grid")}>
          + SHORTS GROUP
        </button>

        {dirty && <span className="mm-badge">● BELUM DISIMPAN</span>}
      </div>

      {message && <p className="mm-status">{message}</p>}

      {groups.length === 0 && (
        <p className="mm-empty">Belum ada grup video. Tambahkan grup baru.</p>
      )}

      {groups.map((group, groupIndex) => (
        <section className="mm-group" key={group.id}>
          <div className="mm-group-head">
            <input
              type="text"
              value={group.title}
              aria-label="Judul grup"
              onChange={(event) =>
                updateGroup(groupIndex, { title: event.target.value })
              }
            />

            <select
              value={group.mode}
              aria-label="Jenis grup"
              onChange={(event) =>
                updateGroup(groupIndex, { mode: event.target.value })
              }
            >
              {Object.entries(MODE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={groupIndex === 0}
              title="Grup naik"
              onClick={() =>
                setGroups((previous) =>
                  moveItem(previous, groupIndex, groupIndex - 1)
                )
              }
            >
              ↑
            </button>

            <button
              type="button"
              disabled={groupIndex === groups.length - 1}
              title="Grup turun"
              onClick={() =>
                setGroups((previous) =>
                  moveItem(previous, groupIndex, groupIndex + 1)
                )
              }
            >
              ↓
            </button>

            <button
              type="button"
              className="mm-danger"
              title="Hapus grup"
              onClick={() => removeGroup(groupIndex)}
            >
              ×
            </button>
          </div>

          <ol className="mm-videos">
            {group.media.map((item, mediaIndex) => {
              const id = getYouTubeId(item.src || "");

              return (
                <li className="mm-video" key={`${group.id}-${mediaIndex}`}>
                  <b className="mm-index-inline">{mediaIndex + 1}</b>

                  <span
                    className={`mm-video-thumb ${
                      group.mode === "shorts-grid" ? "is-portrait" : ""
                    }`}
                  >
                    {id ? (
                      <img
                        src={getYouTubeThumbnail(id, "hqdefault")}
                        alt=""
                        loading="lazy"
                        onError={handleThumbnailFallback}
                      />
                    ) : (
                      <em>?</em>
                    )}
                  </span>

                  <div className="mm-video-fields">
                    <input
                      type="text"
                      value={item.title || ""}
                      placeholder={`Video ${mediaIndex + 1}`}
                      aria-label="Judul video"
                      onChange={(event) =>
                        updateMedia(groupIndex, mediaIndex, {
                          title: event.target.value,
                        })
                      }
                    />

                    <input
                      type="url"
                      value={item.src || ""}
                      aria-label="Link YouTube"
                      className={id ? "" : "is-invalid"}
                      onChange={(event) =>
                        updateMedia(groupIndex, mediaIndex, {
                          src: event.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="mm-video-actions">
                    <button
                      type="button"
                      disabled={mediaIndex === 0}
                      title="Geser maju"
                      onClick={() =>
                        moveMedia(groupIndex, mediaIndex, mediaIndex - 1)
                      }
                    >
                      ↑
                    </button>

                    <button
                      type="button"
                      disabled={mediaIndex === group.media.length - 1}
                      title="Geser mundur"
                      onClick={() =>
                        moveMedia(groupIndex, mediaIndex, mediaIndex + 1)
                      }
                    >
                      ↓
                    </button>

                    <button
                      type="button"
                      className="mm-danger"
                      title="Hapus video"
                      onClick={() => removeMedia(groupIndex, mediaIndex)}
                    >
                      ×
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>

          <AddVideo onAdd={(url) => addMedia(groupIndex, url)} />
        </section>
      ))}
    </div>
  );
}

/* =========================================
   MEDIA MANAGER
   ========================================= */

function naturalSort(list) {
  return [...list].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
  );
}

function ManagerWindow() {
  const [open, setOpen] = useState(false);
  const [companyId, setCompanyId] = useState(portfolio[0]?.id);
  const [categoryId, setCategoryId] = useState(
    portfolio[0]?.categories[0]?.id
  );
  const [subcategoryId, setSubcategoryId] = useState(
    portfolio[0]?.categories[0]?.subcategories[0]?.id
  );
  const [folderPath, setFolderPath] = useState("");
  const [tab, setTab] = useState("images");
  const [dirty, setDirty] = useState(false);

  const company =
    portfolio.find((item) => item.id === companyId) || portfolio[0];

  const category =
    company.categories.find((item) => item.id === categoryId) ||
    company.categories[0];

  const subcategory =
    category.subcategories.find((item) => item.id === subcategoryId) ||
    category.subcategories[0];

  const folders = useMemo(
    () =>
      naturalSort(
        Object.keys(generatedMedia).filter(
          (key) =>
            key === subcategory.assetPath ||
            key.startsWith(`${subcategory.assetPath}/`)
        )
      ),
    [subcategory.assetPath]
  );

  const hasYoutube =
    Boolean(mediaManagerData[subcategory.assetPath]?.youtubeProjects) ||
    (subcategory.projects || []).some((project) => project.mode in MODE_LABELS);

  const activeFolder = folders.includes(folderPath)
    ? folderPath
    : folders[0] || "";

  const activeTab =
    tab === "youtube" && hasYoutube
      ? "youtube"
      : folders.length
        ? "images"
        : hasYoutube
          ? "youtube"
          : "none";

  // Meminta konfirmasi bila ada perubahan yang belum disimpan.
  const guard = useCallback(
    (action) => {
      if (
        dirty &&
        !window.confirm(
          "Ada perubahan yang belum disimpan. Lanjutkan dan buang perubahan?"
        )
      ) {
        return;
      }

      setDirty(false);
      action();
    },
    [dirty]
  );

  function changeCompany(id) {
    guard(() => {
      const next = portfolio.find((item) => item.id === id);

      setCompanyId(id);
      setCategoryId(next.categories[0].id);
      setSubcategoryId(next.categories[0].subcategories[0].id);
      setFolderPath("");
    });
  }

  function changeCategory(id) {
    guard(() => {
      const next = company.categories.find((item) => item.id === id);

      setCategoryId(id);
      setSubcategoryId(next.subcategories[0].id);
      setFolderPath("");
    });
  }

  function changeSubcategory(id) {
    guard(() => {
      setSubcategoryId(id);
      setFolderPath("");
    });
  }

  function changeFolder(path) {
    guard(() => setFolderPath(path));
  }

  function changeTab(next) {
    guard(() => setTab(next));
  }

  function close() {
    guard(() => setOpen(false));
  }

  if (!open) {
    return (
      <button
        type="button"
        className="mm-launch"
        onClick={() => setOpen(true)}
      >
        MEDIA MANAGER
      </button>
    );
  }

  return (
    <div
      className="mm-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="mm-window" role="dialog" aria-label="Media manager">
        <header className="mm-head">
          <strong>MEDIA MANAGER</strong>

          <button type="button" onClick={close} aria-label="Tutup">
            ×
          </button>
        </header>

        <div className="mm-filters">
          <label>
            Perusahaan
            <select
              value={company.id}
              onChange={(event) => changeCompany(event.target.value)}
            >
              {portfolio.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Kategori
            <select
              value={category.id}
              onChange={(event) => changeCategory(event.target.value)}
            >
              {company.categories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label>
            Sub-kategori
            <select
              value={subcategory.id}
              onChange={(event) => changeSubcategory(event.target.value)}
            >
              {category.subcategories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          {activeTab === "images" && folders.length > 1 && (
            <label>
              Proyek / folder
              <select
                value={activeFolder}
                onChange={(event) => changeFolder(event.target.value)}
              >
                {folders.map((path) => (
                  <option key={path} value={path}>
                    {path === subcategory.assetPath
                      ? "(folder utama)"
                      : path.slice(subcategory.assetPath.length + 1)}
                  </option>
                ))}
              </select>
            </label>
          )}

          {folders.length > 0 && hasYoutube && (
            <div className="mm-tabs">
              <button
                type="button"
                className={activeTab === "images" ? "is-active" : ""}
                onClick={() => changeTab("images")}
              >
                GAMBAR
              </button>

              <button
                type="button"
                className={activeTab === "youtube" ? "is-active" : ""}
                onClick={() => changeTab("youtube")}
              >
                YOUTUBE
              </button>
            </div>
          )}
        </div>

        <div className="mm-body">
          {activeTab === "images" && (
            <ImagesPanel
              key={activeFolder}
              assetPath={activeFolder}
              onDirty={setDirty}
            />
          )}

          {activeTab === "youtube" && (
            <YouTubePanel
              key={subcategory.assetPath}
              subcategory={subcategory}
              onDirty={setDirty}
            />
          )}

          {activeTab === "none" && (
            <p className="mm-empty">
              Sub-kategori ini belum punya folder gambar atau grup video.
              Buat folder cover dan gallery di public/assets/projects, lalu
              muat ulang.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MediaManager() {
  if (!import.meta.env.DEV) return null;

  return <ManagerWindow />;
}