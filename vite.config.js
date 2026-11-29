
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import fs from "node:fs/promises";
import path from "node:path";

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
              "fontSize",
              "fontFamily",
              "fontWeight",
              "lineHeight",
              "letterSpacing",
              "marginTop",
              "marginBottom",
              "marginLeft",
              "marginRight",
              "padding",
              "width",
              "height",
              "minWidth",
              "maxWidth",
              "minHeight",
              "maxHeight",
              "textAlign",
              "color",
              "backgroundColor",
              "translateX",
              "translateY",
              "textContent",
              "textParts",
              "hidden",
            ];

            const cleanSettings = {};

            for (const [selector, styles] of Object.entries(settings)) {
              if (
                typeof selector !== "string" ||
                selector.length > 1000 ||
                !styles ||
                typeof styles !== "object" ||
                Array.isArray(styles)
              ) {
                continue;
              }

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
                        typeof item === "string" && item.length <= 2000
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
            res.end(
              JSON.stringify({
                success: false,
                message: error.message,
              })
            );
          }
        });
      });
    },
  };
}

export default defineConfig({
  base: "/itsamuro/",
  plugins: [react(), layoutEditorSavePlugin()],
});
