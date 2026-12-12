import fs from "node:fs/promises";
import path from "node:path";

import {
  SCHEMA_VERSION,
  sanitizeLayout,
} from "../src/layout/layoutSchema.js";

const MAX_BACKUPS = 20;

export default function layoutEditorPlugin() {
  const root = process.cwd();
  const layoutFile = path.resolve(root, "src/data/layoutSettings.json");
  const backupDir = path.resolve(root, "src/data/layout-backups");

  function sendJson(res, status, data) {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(data));
  }

  function readBody(req, limit = 2 * 1024 * 1024) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      let size = 0;

      req.on("data", (chunk) => {
        size += chunk.length;

        if (size > limit) {
          reject(new Error("Data terlalu besar."));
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

  async function readCurrent() {
    try {
      return JSON.parse(await fs.readFile(layoutFile, "utf8"));
    } catch {
      return {};
    }
  }

  // Salin file layout sebelum ditimpa. Simpan 20 backup terakhir.
  async function createBackup() {
    try {
      const raw = await fs.readFile(layoutFile, "utf8");

      await fs.mkdir(backupDir, { recursive: true });

      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      const name = `layout-${stamp}.json`;

      await fs.writeFile(path.join(backupDir, name), raw, "utf8");

      const files = (await fs.readdir(backupDir))
        .filter((file) => /^layout-.*\.json$/.test(file))
        .sort();

      const extra = files.slice(0, Math.max(0, files.length - MAX_BACKUPS));

      await Promise.all(
        extra.map((file) => fs.unlink(path.join(backupDir, file)))
      );

      return name;
    } catch {
      return null;
    }
  }

  return {
    name: "layout-editor",
    apply: "serve",

    configureServer(server) {
      server.middlewares.use("/__layout-editor", async (req, res, next) => {
        try {
          const url = new URL(req.url, "http://localhost");

          if (req.method === "GET" && url.pathname === "/load") {
            sendJson(res, 200, { success: true, data: await readCurrent() });
            return;
          }

          if (req.method === "POST" && url.pathname === "/save") {
            const body = await readBody(req);

            if (
              !body ||
              typeof body !== "object" ||
              Array.isArray(body) ||
              body.schemaVersion !== SCHEMA_VERSION
            ) {
              throw new Error("Format layout tidak valid.");
            }

            const clean = sanitizeLayout(body);
            const backup = await createBackup();

            const temporary = `${layoutFile}.tmp`;

            await fs.writeFile(
              temporary,
              `${JSON.stringify(clean, null, 2)}\n`,
              "utf8"
            );

            await fs.rename(temporary, layoutFile);

            sendJson(res, 200, { success: true, layout: clean, backup });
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