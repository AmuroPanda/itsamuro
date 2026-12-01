
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

function layoutEditorSavePlugin() {
  return {
    name: "layout-editor-save",
    apply: "serve",

    configureServer(server) {
      server.middlewares.use("/__layout-editor/save", (req, res, next) => {
        if (req.method !== "POST") {
          next();
          return;
        }

        let body = "";
        let tooLarge = false;

        req.on("data", (chunk) => {
          body += chunk;

          if (body.length > 1024 * 1024) {
            tooLarge = true;
            res.statusCode = 413;
            res.end("Request too large");
            req.destroy();
          }
        });

        req.on("end", async () => {
          if (tooLarge) return;

          try {
            const settings = JSON.parse(body);

            if (
              !settings ||
              typeof settings !== "object" ||
              Array.isArray(settings)
            ) {
              throw new Error("Invalid settings format");
            }

            const allowedProperties = [
              "fontSize", "fontFamily", "fontWeight",
              "lineHeight", "letterSpacing",
              "marginTop", "marginBottom", "marginLeft",
              "marginRight", "padding", "width", "height",
              "minWidth", "maxWidth", "minHeight", "maxHeight",
              "textAlign", "color", "backgroundColor",
              "translateX", "translateY", "textContent",
              "textParts", "hidden",
            ];

            const cleanSettings = {};

            for (const [selector, styles] of Object.entries(settings)) {
              if (
                typeof selector !== "string" ||
                selector.length > 1000 ||
                !styles ||
                typeof styles !== "object" ||
                Array.isArray(styles)
              ) continue;

              cleanSettings[selector] = {};

              for (const property of allowedProperties) {
                const value = styles[property];

                if (property === "hidden") {
                  if (typeof value === "boolean") {
                    cleanSettings[selector][property] = value;
                  }
                  continue;
                }

                if (property === "textParts") {
                  if (
                    Array.isArray(value) &&
                    value.length <= 100 &&
                    value.every(
                      (item) =>
                        typeof item === "string" &&
                        item.length <= 2000
                    )
                  ) {
                    cleanSettings[selector][property] = value;
                  }
                  continue;
                }

                if (typeof value !== "string") continue;

                if (property === "textContent") {
                  if (value.length <= 5000) {
                    cleanSettings[selector][property] = value;
                  }
                  continue;
                }

                if (
                  value.length <= 150 &&
                  !/[;{}]/.test(value) &&
                  !/url\s*\(|expression\s*\(/i.test(value)
                ) {
                  cleanSettings[selector][property] = value;
                }
              }

              if (Object.keys(cleanSettings[selector]).length === 0) {
                delete cleanSettings[selector];
              }
            }

            const settingsPath = path.resolve(
              process.cwd(),
              "src/data/layoutSettings.json"
            );

            await fs.writeFile(
              settingsPath,
              `${JSON.stringify(cleanSettings, null, 2)}\n`,
              "utf8"
            );

            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ success: true }));
          } catch (error) {
            res.statusCode = 400;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({
              success: false,
              message: error.message,
            }));
          }
        });
      });
    },
  };
}

function mediaManagerPlugin() {
  const root = process.cwd();
  const projectsRoot = path.resolve(
    root,
    "public/assets/projects"
  );
  const managerFile = path.resolve(
    root,
    "src/data/mediaManager.json"
  );

  const allowedExtensions = new Set([
    ".jpg", ".jpeg", ".png", ".webp", ".gif",
    ".mp4", ".webm", ".mov",
    ".mp3", ".wav", ".ogg", ".m4a",
  ]);

  function sendJson(res, status, data) {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(data));
  }

  function readBody(req, limit = 35 * 1024 * 1024) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      let size = 0;

      req.on("data", (chunk) => {
        size += chunk.length;

        if (size > limit) {
          reject(new Error("Ukuran data terlalu besar."));
          req.destroy();
          return;
        }

        chunks.push(chunk);
      });

      req.on("end", () => {
        try {
          resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
        } catch {
          reject(new Error("Format data tidak valid."));
        }
      });

      req.on("error", reject);
    });
  }

  function resolveAssetFolder(assetPath) {
    if (
      typeof assetPath !== "string" ||
      !assetPath.trim() ||
      assetPath.includes("..") ||
      assetPath.startsWith("/") ||
      assetPath.includes("\\")
    ) {
      throw new Error("Lokasi folder tidak valid.");
    }

    const folder = path.resolve(projectsRoot, assetPath);

    if (
      folder !== projectsRoot &&
      !folder.startsWith(projectsRoot + path.sep)
    ) {
      throw new Error("Lokasi folder tidak diizinkan.");
    }

    return folder;
  }

  async function readManagerData() {
    try {
      const raw = await fs.readFile(managerFile, "utf8");
      const data = JSON.parse(raw);
      return data && typeof data === "object" ? data : {};
    } catch {
      return {};
    }
  }

  async function writeManagerData(data) {
    await fs.mkdir(path.dirname(managerFile), {
      recursive: true,
    });

    await fs.writeFile(
      managerFile,
      `${JSON.stringify(data, null, 2)}\n`,
      "utf8"
    );
  }

  async function regenerate(server) {
    await execFileAsync(
      process.execPath,
      ["scripts/generate-media.js"],
      { cwd: root }
    );

    server.ws.send({ type: "full-reload" });
  }

  return {
    name: "media-manager",
    apply: "serve",

    configureServer(server) {
      server.middlewares.use("/__media-manager", async (req, res, next) => {
        try {
          const url = new URL(
            req.url,
            "http://localhost"
          );

          if (req.method === "GET" && url.pathname === "/state") {
            const assetPath = url.searchParams.get("assetPath");
            const folder = resolveAssetFolder(assetPath);
            const galleryFolder = path.join(folder, "gallery");

            await fs.mkdir(galleryFolder, { recursive: true });

            const entries = await fs.readdir(galleryFolder, {
              withFileTypes: true,
            });

            const files = entries
              .filter((entry) => entry.isFile())
              .map((entry) => entry.name)
              .filter((name) =>
                allowedExtensions.has(path.extname(name).toLowerCase())
              )
              .sort((a, b) =>
                a.localeCompare(b, undefined, {
                  numeric: true,
                  sensitivity: "base",
                })
              );

            const data = await readManagerData();

            sendJson(res, 200, {
              success: true,
              files,
              config: data[assetPath] || {},
            });
            return;
          }

          if (req.method === "POST" && url.pathname === "/upload") {
            const body = await readBody(req);
            const folder = resolveAssetFolder(body.assetPath);

            if (
              typeof body.filename !== "string" ||
              typeof body.data !== "string"
            ) {
              throw new Error("Data file tidak lengkap.");
            }

            const filename = path.basename(body.filename);
            const extension = path.extname(filename).toLowerCase();

            if (!allowedExtensions.has(extension)) {
              throw new Error("Format file tidak didukung.");
            }

            const base64 = body.data.replace(/^data:[^;]+;base64,/, "");

            if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64)) {
              throw new Error("Data file tidak valid.");
            }

            const buffer = Buffer.from(base64, "base64");

            if (!buffer.length || buffer.length > 25 * 1024 * 1024) {
              throw new Error("File kosong atau melebihi 25 MB.");
            }

            const galleryFolder = path.join(folder, "gallery");
            await fs.mkdir(galleryFolder, { recursive: true });

            const destination = path.join(galleryFolder, filename);

            try {
              await fs.access(destination);
              throw new Error(
                "Nama file sudah digunakan. Ganti nama file terlebih dahulu."
              );
            } catch (error) {
              if (error.code !== "ENOENT") throw error;
            }

            await fs.writeFile(destination, buffer);
            await regenerate(server);

            sendJson(res, 200, {
              success: true,
              filename,
            });
            return;
          }

          if (req.method === "POST" && url.pathname === "/delete") {
            const body = await readBody(req);
            const folder = resolveAssetFolder(body.assetPath);

            const filename = path.basename(body.filename || "");
            const extension = path.extname(filename).toLowerCase();

            if (
              !filename ||
              !allowedExtensions.has(extension)
            ) {
              throw new Error("Nama file tidak valid.");
            }

            const filePath = path.join(
              folder,
              "gallery",
              filename
            );

            await fs.unlink(filePath);

            const data = await readManagerData();
            const config = data[body.assetPath] || {};

            if (Array.isArray(config.order)) {
              config.order = config.order.filter(
                (item) => item !== filename
              );
            }

            data[body.assetPath] = config;
            await writeManagerData(data);
            await regenerate(server);

            sendJson(res, 200, { success: true });
            return;
          }

          if (req.method === "POST" && url.pathname === "/save") {
            const body = await readBody(req, 2 * 1024 * 1024);

            if (
              !body ||
              typeof body !== "object" ||
              Array.isArray(body) ||
              !body.data ||
              typeof body.data !== "object" ||
              Array.isArray(body.data)
            ) {
              throw new Error("Konfigurasi tidak valid.");
            }

            const assetPath = body.assetPath;
            resolveAssetFolder(assetPath);

            const data = await readManagerData();
            const config = body.data;

            if (
              config.order !== undefined &&
              (!Array.isArray(config.order) ||
                !config.order.every((item) => typeof item === "string"))
            ) {
              throw new Error("Urutan media tidak valid.");
            }

            if (config.youtubeProjects !== undefined) {
              if (!Array.isArray(config.youtubeProjects)) {
                throw new Error("Data video tidak valid.");
              }

              for (const project of config.youtubeProjects) {
                if (
                  !project ||
                  typeof project.id !== "string" ||
                  typeof project.title !== "string" ||
                  !["youtube-gallery", "shorts-grid"].includes(project.mode) ||
                  !Array.isArray(project.media)
                ) {
                  throw new Error("Format grup video tidak valid.");
                }

                for (const media of project.media) {
                  if (
                    !media ||
                    typeof media.src !== "string" ||
                    !/^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(media.src)
                  ) {
                    throw new Error("URL YouTube tidak valid.");
                  }
                }
              }
            }

            data[assetPath] = config;
            await writeManagerData(data);

            // Tidak menjalankan regenerate() atau full-reload.
            // Perubahan urutan dan data YouTube cukup disimpan ke JSON.
            sendJson(res, 200, { success: true });
            return;
          }

          next();
        } catch (error) {
          sendJson(res, 400, {
            success: false,
            message: error.message || "Terjadi kesalahan.",
          });
        }
      });
    },
  };
}

export default defineConfig({
  base: "/itsamuro/",
  plugins: [
    react(),
    layoutEditorSavePlugin(),
    mediaManagerPlugin(),
  ],
});
