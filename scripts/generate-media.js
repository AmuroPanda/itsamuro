
import fs from "node:fs";
import path from "node:path";

const PROJECTS_DIR = path.resolve("public/assets/projects");
const OUTPUT_FILE = path.resolve("src/data/generatedMedia.js");
const MANAGER_FILE = path.resolve("src/data/mediaManager.json");

const MEDIA_TYPES = {
  image: [".jpg", ".jpeg", ".png", ".webp"],
  gif: [".gif"],
  video: [".mp4", ".webm", ".mov"],
  audio: [".mp3", ".wav", ".ogg", ".m4a"],
};

const ALL_EXTENSIONS = Object.values(MEDIA_TYPES).flat();

function getMediaType(filename) {
  const extension = path.extname(filename).toLowerCase();

  for (const [type, extensions] of Object.entries(MEDIA_TYPES)) {
    if (extensions.includes(extension)) return type;
  }

  return null;
}

function encodePath(filePath) {
  return filePath
    .split("/")
    .map((part) =>
      encodeURIComponent(part).replace(/%2B/gi, "+")
    )
    .join("/");
}

function getMediaFiles(folderPath) {
  if (!fs.existsSync(folderPath)) return [];

  return fs
    .readdirSync(folderPath, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .filter((entry) =>
      ALL_EXTENSIONS.includes(
        path.extname(entry.name).toLowerCase()
      )
    )
    .map((entry) => entry.name)
    .sort((a, b) =>
      a.localeCompare(b, undefined, {
        numeric: true,
        sensitivity: "base",
      })
    );
}

function scanProjectFolders(directory) {
  if (!fs.existsSync(directory)) return [];

  const entries = fs.readdirSync(directory, {
    withFileTypes: true,
  });

  const results = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;

    const fullPath = path.join(directory, entry.name);
    const coverFolder = path.join(fullPath, "cover");
    const galleryFolder = path.join(fullPath, "gallery");

    const hasMediaFolders =
      fs.existsSync(coverFolder) ||
      fs.existsSync(galleryFolder);

    if (hasMediaFolders) {
      results.push(fullPath);
    } else {
      results.push(...scanProjectFolders(fullPath));
    }
  }

  return results;
}

function createMediaItem(filename, relativePath, folderName) {
  const type = getMediaType(filename);

  const filePath = [
    "assets",
    "projects",
    relativePath,
    folderName,
    filename,
  ].join("/");

  return {
    type,
    src: `/${encodePath(filePath)}`,
    alt: filename.replace(/\.[^.]+$/, ""),
  };
}

function readManagerData() {
  if (!fs.existsSync(MANAGER_FILE)) return {};

  try {
    const data = JSON.parse(
      fs.readFileSync(MANAGER_FILE, "utf8")
    );

    return data && typeof data === "object" ? data : {};
  } catch {
    console.warn("Media Manager JSON tidak valid. Menggunakan konfigurasi kosong.");
    return {};
  }
}

function applyMediaOrder(files, order = []) {
  if (!Array.isArray(order) || order.length === 0) {
    return files;
  }

  const fileMap = new Map(
    files.map((file) => [file, file])
  );

  const ordered = order
    .filter((filename) => fileMap.has(filename))
    .map((filename) => fileMap.get(filename));

  const remaining = files.filter(
    (filename) => !order.includes(filename)
  );

  return [...ordered, ...remaining];
}

function generateMediaManifest() {
  const managerData = readManagerData();
  const projectFolders = scanProjectFolders(PROJECTS_DIR);
  const manifest = {};

  for (const projectFolder of projectFolders) {
    const relativePath = path
      .relative(PROJECTS_DIR, projectFolder)
      .split(path.sep)
      .join("/");

    const coverFiles = getMediaFiles(
      path.join(projectFolder, "cover")
    ).filter((filename) => {
      const type = getMediaType(filename);
      return type === "image" || type === "gif";
    });

    let galleryFiles = getMediaFiles(
      path.join(projectFolder, "gallery")
    );

    galleryFiles = applyMediaOrder(
      galleryFiles,
      managerData[relativePath]?.order
    );

    const cover = coverFiles[0]
      ? createMediaItem(
          coverFiles[0],
          relativePath,
          "cover"
        ).src
      : null;

    const gallery = galleryFiles.map((filename) =>
      createMediaItem(filename, relativePath, "gallery")
    );

    manifest[relativePath] = {
      title: path.basename(projectFolder),
      cover,
      gallery,
      total: (cover ? 1 : 0) + gallery.length,
    };

    if (coverFiles.length > 1) {
      console.warn(
        `More than one cover found in "${relativePath}". ` +
        `Using "${coverFiles[0]}".`
      );
    }
  }

  fs.mkdirSync(path.dirname(OUTPUT_FILE), {
    recursive: true,
  });

  fs.writeFileSync(
    OUTPUT_FILE,
    `const generatedMedia = ${JSON.stringify(
      manifest,
      null,
      2
    )};\n\nexport default generatedMedia;\n`,
    "utf8"
  );

  console.log(
    `Media manifest generated: ${Object.keys(manifest).length} project(s).`
  );
}

generateMediaManifest();
