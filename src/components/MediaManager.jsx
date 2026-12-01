
import { useEffect, useMemo, useState } from "react";

import portfolio from "../data/portfolio";
import mediaManagerData from "../data/mediaManager.json";

import "../styles/media-manager.css";

function getYoutubeMode(url) {
  return /youtube\.com\/shorts\//i.test(url)
    ? "shorts-grid"
    : "youtube-gallery";
}

function normalizeYoutubeProjects(projects) {
  return (projects || []).map((project) => {
    const isShortsGroup = project.mode === "shorts-grid";

    return {
      ...project,
      media: (project.media || []).map((media) => {
        const isShortsUrl = getYoutubeMode(media.src || "") === "shorts-grid";

        return {
          ...media,
          type:
            isShortsGroup || isShortsUrl
              ? "youtube-shorts"
              : "youtube",
        };
      }),
    };
  });
}

function getInitialYoutubeProjects(subcategory, savedConfig) {
  if (Array.isArray(savedConfig?.youtubeProjects)) {
    return normalizeYoutubeProjects(savedConfig.youtubeProjects);
  }

  const projects = (subcategory.projects || [])
    .filter(
      (project) =>
        project.mode === "youtube-gallery" ||
        project.mode === "shorts-grid"
    )
    .map((project) => ({
      ...project,
      media: [...(project.media || [])],
    }));

  return normalizeYoutubeProjects(projects);
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);
    reader.onerror = () =>
      reject(new Error(`Gagal membaca file ${file.name}`));

    reader.readAsDataURL(file);
  });
}

function MediaManager() {
  const subcategories = useMemo(
    () =>
      portfolio.flatMap((company) =>
        company.categories.flatMap((category) =>
          category.subcategories
            .filter((subcategory) => subcategory.assetPath)
            .map((subcategory) => ({
              company,
              category,
              subcategory,
            }))
        )
      ),
    []
  );

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [files, setFiles] = useState([]);
  const [youtubeProjects, setYoutubeProjects] = useState([]);
  const [selectedVideoGroup, setSelectedVideoGroup] = useState(0);
  const [newVideoUrl, setNewVideoUrl] = useState("");
  const [newVideoTitle, setNewVideoTitle] = useState("");
  const [newGroupTitle, setNewGroupTitle] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const selected = subcategories[selectedIndex];
  const assetPath = selected?.subcategory.assetPath;

  async function loadState() {
    if (!assetPath) return;

    try {
      const response = await fetch(
        `/__media-manager/state?assetPath=${encodeURIComponent(assetPath)}`
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal membaca media.");
      }

      setFiles(result.files || []);

      setYoutubeProjects(
        getInitialYoutubeProjects(
          selected.subcategory,
          result.config || mediaManagerData[assetPath]
        )
      );

      setSelectedVideoGroup(0);
      setStatus("");
    } catch (error) {
      setStatus(error.message);
    }
  }

  useEffect(() => {
    if (isOpen) loadState();

    // Memuat data ketika kategori yang dipilih berubah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, selectedIndex]);

  async function saveConfig(
    nextFiles = files,
    nextProjects = youtubeProjects
  ) {
    const current = mediaManagerData[assetPath] || {};

    const response = await fetch("/__media-manager/save", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        assetPath,
        data: {
          ...current,
          order: nextFiles,
          youtubeProjects: normalizeYoutubeProjects(nextProjects),
        },
      }),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Gagal menyimpan perubahan.");
    }
  }

  async function uploadFiles(event) {
    const selectedFiles = Array.from(event.target.files || []);

    if (!selectedFiles.length) return;

    setBusy(true);
    setStatus("Mengunggah file...");

    try {
      for (const file of selectedFiles) {
        if (file.size > 25 * 1024 * 1024) {
          throw new Error(`${file.name} melebihi batas 25 MB.`);
        }

        const data = await readFileAsDataUrl(file);

        const response = await fetch("/__media-manager/upload", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            assetPath,
            filename: file.name,
            data,
          }),
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || `Gagal mengunggah ${file.name}`
          );
        }
      }

      await loadState();
      setStatus("Upload berhasil. Gallery sudah diperbarui.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  }

  async function deleteImage(filename) {
    if (!window.confirm(`Hapus file "${filename}" dari proyek?`)) {
      return;
    }

    setBusy(true);
    setStatus("Menghapus file...");

    try {
      const response = await fetch("/__media-manager/delete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          assetPath,
          filename,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal menghapus file.");
      }

      await loadState();
      setStatus("File berhasil dihapus.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function moveImage(index, direction) {
    const nextFiles = [...files];
    const targetIndex = index + direction;

    if (targetIndex < 0 || targetIndex >= nextFiles.length || busy) {
      return;
    }

    [nextFiles[index], nextFiles[targetIndex]] = [
      nextFiles[targetIndex],
      nextFiles[index],
    ];

    // Perbarui tampilan langsung tanpa menunggu server.
    setFiles(nextFiles);
    setBusy(true);
    setStatus("Menyimpan urutan gambar...");

    try {
      await saveConfig(nextFiles, youtubeProjects);
      setStatus("Urutan gambar berhasil disimpan.");
    } catch (error) {
      // Kembalikan data dari server jika penyimpanan gagal.
      await loadState();
      setStatus(error.message);
    } finally {
      setBusy(false);
    }
  }

  function updateVideoGroup(index, updater) {
    setYoutubeProjects((previous) =>
      previous.map((project, projectIndex) =>
        projectIndex === index ? updater(project) : project
      )
    );
  }

  async function saveVideos(nextProjects = youtubeProjects) {
    setBusy(true);
    setStatus("Menyimpan daftar video...");

    try {
      await saveConfig(files, nextProjects);
      setYoutubeProjects(normalizeYoutubeProjects(nextProjects));
      setStatus("Daftar video berhasil disimpan.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function addVideo() {
    const url = newVideoUrl.trim();

    if (
      !/^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(url)
    ) {
      setStatus("Masukkan URL video YouTube atau YouTube Shorts yang valid.");
      return;
    }

    let nextProjects = [...youtubeProjects];
    let groupIndex = selectedVideoGroup;

    if (!nextProjects.length) {
      nextProjects.push({
        id: `youtube-${Date.now()}`,
        title: "YouTube Videos",
        mode: getYoutubeMode(url),
        media: [],
      });

      groupIndex = 0;
    }

    const project = nextProjects[groupIndex];

    if (!project) {
      setStatus("Pilih grup video terlebih dahulu.");
      return;
    }

    const isShorts =
      project.mode === "shorts-grid" ||
      getYoutubeMode(url) === "shorts-grid";

    const media = {
      type: isShorts ? "youtube-shorts" : "youtube",
      src: url,
      title:
        newVideoTitle.trim() ||
        `Video ${project.media.length + 1}`,
    };

    nextProjects[groupIndex] = {
      ...project,
      mode: isShorts ? "shorts-grid" : project.mode,
      media: [...project.media, media],
    };

    setYoutubeProjects(normalizeYoutubeProjects(nextProjects));
    setNewVideoUrl("");
    setNewVideoTitle("");

    await saveVideos(nextProjects);
  }

  async function deleteVideo(groupIndex, videoIndex) {
    if (!window.confirm("Hapus video ini dari daftar?")) return;

    const nextProjects = [...youtubeProjects];

    nextProjects[groupIndex] = {
      ...nextProjects[groupIndex],
      media: nextProjects[groupIndex].media.filter(
        (_, index) => index !== videoIndex
      ),
    };

    setYoutubeProjects(nextProjects);
    await saveVideos(nextProjects);
  }

  async function moveVideo(groupIndex, videoIndex, direction) {
    if (busy) return;

    const nextProjects = [...youtubeProjects];
    const project = nextProjects[groupIndex];
    const nextIndex = videoIndex + direction;

    if (nextIndex < 0 || nextIndex >= project.media.length) return;

    const media = [...project.media];

    [media[videoIndex], media[nextIndex]] = [
      media[nextIndex],
      media[videoIndex],
    ];

    nextProjects[groupIndex] = {
      ...project,
      media,
    };

    // Perbarui tampilan langsung.
    setYoutubeProjects(nextProjects);

    await saveVideos(nextProjects);
  }

  async function addVideoGroup() {
    const title = newGroupTitle.trim();

    if (!title) {
      setStatus("Isi nama grup video terlebih dahulu.");
      return;
    }

    const nextProjects = [
      ...youtubeProjects,
      {
        id: `youtube-${Date.now()}`,
        title,
        mode: "youtube-gallery",
        media: [],
      },
    ];

    setYoutubeProjects(nextProjects);
    setSelectedVideoGroup(nextProjects.length - 1);
    setNewGroupTitle("");

    await saveVideos(nextProjects);
  }

  async function renameVideoGroup(index, title) {
    const nextProjects = [...youtubeProjects];

    nextProjects[index] = {
      ...nextProjects[index],
      title,
    };

    setYoutubeProjects(nextProjects);
    await saveVideos(nextProjects);
  }

  async function deleteVideoGroup(index) {
    const project = youtubeProjects[index];

    if (
      !window.confirm(
        `Hapus grup "${project.title}" beserta daftar videonya?`
      )
    ) {
      return;
    }

    const nextProjects = youtubeProjects.filter(
      (_, projectIndex) => projectIndex !== index
    );

    setYoutubeProjects(nextProjects);
    setSelectedVideoGroup(0);
    await saveVideos(nextProjects);
  }

  if (!import.meta.env.DEV) return null;

  return (
    <>
      <button
        type="button"
        className="media-manager-launcher"
        onClick={() => setIsOpen(true)}
      >
        MEDIA MANAGER
      </button>

      {isOpen && (
        <div className="media-manager-backdrop">
          <section
            className="media-manager-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Media Manager"
          >
            <header className="media-manager-header">
              <div>
                <span>ITSAMURO / DEVELOPMENT TOOL</span>
                <h2>Media Manager</h2>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close Media Manager"
              >
                X
              </button>
            </header>

            <div className="media-manager-content">
              <label>
                Pilih proyek
                <select
                  value={selectedIndex}
                  onChange={(event) =>
                    setSelectedIndex(Number(event.target.value))
                  }
                >
                  {subcategories.map((item, index) => (
                    <option
                      value={index}
                      key={`${item.company.slug}-${item.subcategory.id}`}
                    >
                      {item.company.name} / {item.category.label} /{" "}
                      {item.subcategory.label}
                    </option>
                  ))}
                </select>
              </label>

              <p className="media-manager-path">{assetPath}</p>

              <section className="media-manager-section">
                <div className="media-manager-section-heading">
                  <div>
                    <h3>Gallery Images</h3>
                    <p>{files.length} file tersimpan</p>
                  </div>

                  <label className="media-manager-upload">
                    + Add Images
                    <input
                      type="file"
                      accept="image/*,.gif,.mp4,.webm,.mov,.mp3,.wav,.ogg,.m4a"
                      multiple
                      disabled={busy}
                      onChange={uploadFiles}
                    />
                  </label>
                </div>

                {files.length === 0 ? (
                  <p className="media-manager-empty">
                    Belum ada file di folder gallery.
                  </p>
                ) : (
                  <div className="media-manager-file-list">
                    {files.map((filename, index) => (
                      <div
                        className="media-manager-file"
                        key={filename}
                      >
                        <span className="media-manager-file-name">
                          {filename}
                        </span>

                        <div>
                          <button
                            type="button"
                            disabled={busy || index === 0}
                            onClick={() => moveImage(index, -1)}
                            title="Move up"
                          >
                            UP
                          </button>

                          <button
                            type="button"
                            disabled={
                              busy || index === files.length - 1
                            }
                            onClick={() => moveImage(index, 1)}
                            title="Move down"
                          >
                            DOWN
                          </button>

                          <button
                            type="button"
                            className="media-manager-delete"
                            disabled={busy}
                            onClick={() => deleteImage(filename)}
                            title="Delete file"
                          >
                            X
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="media-manager-section">
                <div className="media-manager-section-heading">
                  <div>
                    <h3>YouTube Videos</h3>
                    <p>
                      {youtubeProjects.reduce(
                        (total, project) =>
                          total + project.media.length,
                        0
                      )}{" "}
                      video tersimpan
                    </p>
                  </div>
                </div>

                <div className="media-manager-group-list">
                  {youtubeProjects.map((project, index) => (
                    <button
                      type="button"
                      key={project.id}
                      className={
                        selectedVideoGroup === index
                          ? "media-manager-group active"
                          : "media-manager-group"
                      }
                      onClick={() => setSelectedVideoGroup(index)}
                    >
                      {project.title} ({project.media.length})
                    </button>
                  ))}
                </div>

                <div className="media-manager-new-group">
                  <input
                    value={newGroupTitle}
                    onChange={(event) =>
                      setNewGroupTitle(event.target.value)
                    }
                    placeholder="Nama grup video baru"
                  />

                  <button
                    type="button"
                    disabled={busy}
                    onClick={addVideoGroup}
                  >
                    Add Group
                  </button>
                </div>

                {youtubeProjects[selectedVideoGroup] && (
                  <>
                    <div className="media-manager-group-edit">
                      <input
                        value={
                          youtubeProjects[selectedVideoGroup].title
                        }
                        onChange={(event) =>
                          updateVideoGroup(
                            selectedVideoGroup,
                            (project) => ({
                              ...project,
                              title: event.target.value,
                            })
                          )
                        }
                        onBlur={() =>
                          renameVideoGroup(
                            selectedVideoGroup,
                            youtubeProjects[selectedVideoGroup].title
                          )
                        }
                        aria-label="Video group title"
                      />

                      <button
                        type="button"
                        className="media-manager-delete"
                        disabled={busy}
                        onClick={() =>
                          deleteVideoGroup(selectedVideoGroup)
                        }
                      >
                        Delete Group
                      </button>
                    </div>

                    <div className="media-manager-video-form">
                      <input
                        value={newVideoTitle}
                        onChange={(event) =>
                          setNewVideoTitle(event.target.value)
                        }
                        placeholder="Judul video (opsional)"
                      />

                      <input
                        value={newVideoUrl}
                        onChange={(event) =>
                          setNewVideoUrl(event.target.value)
                        }
                        placeholder="Tempel URL YouTube / Shorts"
                      />

                      <button
                        type="button"
                        disabled={busy}
                        onClick={addVideo}
                      >
                        Add Video
                      </button>
                    </div>

                    <div className="media-manager-video-list">
                      {youtubeProjects[
                        selectedVideoGroup
                      ].media.map((media, index) => (
                        <div
                          className="media-manager-file"
                          key={`${media.src}-${index}`}
                        >
                          <span className="media-manager-file-name">
                            {media.title || media.src}
                          </span>

                          <div>
                            <button
                              type="button"
                              disabled={busy || index === 0}
                              onClick={() =>
                                moveVideo(
                                  selectedVideoGroup,
                                  index,
                                  -1
                                )
                              }
                            >
                              UP
                            </button>

                            <button
                              type="button"
                              disabled={
                                busy ||
                                index ===
                                  youtubeProjects[
                                    selectedVideoGroup
                                  ].media.length -
                                    1
                              }
                              onClick={() =>
                                moveVideo(
                                  selectedVideoGroup,
                                  index,
                                  1
                                )
                              }
                            >
                              DOWN
                            </button>

                            <button
                              type="button"
                              className="media-manager-delete"
                              disabled={busy}
                              onClick={() =>
                                deleteVideo(
                                  selectedVideoGroup,
                                  index
                                )
                              }
                            >
                              X
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </section>

              {status && (
                <p className="media-manager-status">{status}</p>
              )}

              <p className="media-manager-note">
                Perubahan disimpan ke folder proyek lokal. Pastikan
                hasilnya sudah benar sebelum melakukan git push.
              </p>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

export default MediaManager;
