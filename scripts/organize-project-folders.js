
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve("public/assets/projects");

let created = 0;
let moved = 0;
let merged = 0;

function exists(target) {
  return fs.existsSync(target);
}

function ensureDirectory(target) {
  if (!exists(target)) {
    fs.mkdirSync(target, { recursive: true });
    console.log(`CREATED: ${target}`);
    created++;
  }
}

// Menghindari file tertimpa jika namanya sama.
function getAvailablePath(target) {
  if (!exists(target)) return target;

  const directory = path.dirname(target);
  const extension = path.extname(target);
  const filename = path.basename(target, extension);

  let number = 2;
  let candidate;

  do {
    candidate = path.join(
      directory,
      `${filename} (${number})${extension}`
    );
    number++;
  } while (exists(candidate));

  return candidate;
}

// Menggabungkan isi folder tanpa menghapus file.
function mergeDirectories(source, destination) {
  ensureDirectory(destination);

  for (const entry of fs.readdirSync(source, {
    withFileTypes: true,
  })) {
    const sourcePath = path.join(source, entry.name);
    let destinationPath = path.join(destination, entry.name);

    if (entry.isDirectory()) {
      if (
        exists(destinationPath) &&
        fs.statSync(destinationPath).isDirectory()
      ) {
        mergeDirectories(sourcePath, destinationPath);
      } else {
        destinationPath = getAvailablePath(destinationPath);
        fs.renameSync(sourcePath, destinationPath);
        moved++;
        console.log(`MOVED: ${sourcePath} -> ${destinationPath}`);
      }
    } else {
      destinationPath = getAvailablePath(destinationPath);
      fs.renameSync(sourcePath, destinationPath);
      moved++;
      console.log(`MOVED: ${sourcePath} -> ${destinationPath}`);
    }
  }

  if (fs.readdirSync(source).length === 0) {
    fs.rmdirSync(source);
  }

  merged++;
}

// Memindahkan folder dan menggabungkannya jika tujuan sudah ada.
function moveFolder(source, destination) {
  if (!exists(source)) {
    ensureDirectory(destination);
    return;
  }

  ensureDirectory(path.dirname(destination));

  if (!exists(destination)) {
    fs.renameSync(source, destination);
    moved++;
    console.log(`MOVED: ${source} -> ${destination}`);
    return;
  }

  mergeDirectories(source, destination);
}

// Membuat struktur standar untuk satu proyek.
function createProject(relativePath) {
  const projectPath = path.join(ROOT, relativePath);

  ensureDirectory(projectPath);
  ensureDirectory(path.join(projectPath, "cover"));
  ensureDirectory(path.join(projectPath, "gallery"));
}

// Membuat folder proyek dari beberapa nama.
function createProjects(basePath, projectNames) {
  for (const name of projectNames) {
    createProject(path.join(basePath, name));
  }
}

// Memisahkan Feed-Carousel menjadi Single Feed dan Carousel.
// Jika folder lama berisi file, script berhenti agar isi tidak salah dikategorikan.
function splitFeedCarousel(companyPath) {
  const oldPath = path.join(
    ROOT,
    companyPath,
    "Social Media",
    "Feed-Carousel"
  );

  const singleFeedPath = path.join(
    ROOT,
    companyPath,
    "Social Media",
    "Single Feed",
    "Campaign 01"
  );

  const carouselPath = path.join(
    ROOT,
    companyPath,
    "Social Media",
    "Carousel",
    "Carousel 01"
  );

  if (exists(oldPath) && fs.readdirSync(oldPath).length > 0) {
    throw new Error(
      `Folder "${oldPath}" masih berisi sesuatu. ` +
      "Pemisahan dihentikan agar file tidak salah ditempatkan."
    );
  }

  if (exists(oldPath)) {
    fs.rmdirSync(oldPath);
    console.log(`REMOVED EMPTY FOLDER: ${oldPath}`);
  }

  createProject(path.relative(ROOT, singleFeedPath));
  createProject(path.relative(ROOT, carouselPath));
}

function organize() {
  console.log("\n==================================");
  console.log("ITSAMURO PROJECT FOLDER ORGANIZER");
  console.log("==================================\n");

  ensureDirectory(ROOT);

  // AXIOO INDONESIA
  const axioo = "Axioo Indonesia";

  createProjects(
    path.join(axioo, "Key Visual"),
    [
      "Axioo Hype 2",
      "Axioo Hype 5 AMD X6-11",
      "Axioo Hype Flex 7+ Pro",
    ]
  );

  splitFeedCarousel(axioo);

  createProject(
    path.join(axioo, "Social Media", "Thumbnail")
  );

  createProjects(
    path.join(axioo, "Commerce", "Product Showcase"),
    [
      "Axioo Hype 2",
      "Axioo Hype 5 AMD X6-11",
      "Axioo Hype Flex 7+ Pro",
    ]
  );

  createProject(
    path.join(axioo, "Commerce", "Sales Campaign")
  );

  createProjects(
    path.join(axioo, "Video Content"),
    ["Stop Motion", "Video Editing"]
  );

  // KOMPAS.ID
  const kompas = "Kompas.Id";
  const eventsPath = path.join(ROOT, kompas, "Events");

  const kompasMoves = [
    [
      path.join(ROOT, kompas, "Indonesia Mining Summit"),
      path.join(eventsPath, "Indonesia Mining Summit 2023"),
    ],
    [
      path.join(ROOT, kompas, "Kompas 100 CEO Feorum"),
      path.join(eventsPath, "Kompas 100 CEO Forum 2023"),
    ],
    [
      path.join(ROOT, kompas, "PLN Electric Run 2023"),
      path.join(eventsPath, "PLN Electric Run 2023"),
    ],
    [
      path.join(ROOT, kompas, "Runhub 2023"),
      path.join(eventsPath, "Runhub 2023"),
    ],
  ];

  for (const [source, destination] of kompasMoves) {
    moveFolder(source, destination);
  }

  createProjects(
    path.join(kompas, "Events"),
    [
      "Indonesia Mining Summit 2023",
      "Kompas 100 CEO Forum 2023",
      "PLN Electric Run 2023",
      "Runhub 2023",
    ]
  );

  // STOP N GO
  const stopNGo = "Stop N Go";

  splitFeedCarousel(stopNGo);

  createProject(
    path.join(stopNGo, "Social Media", "Video Content", "Video Editing")
  );

  createProject(
    path.join(stopNGo, "Commerce", "Sales Campaign")
  );

  // PERSONAL ARTWORK
  const personal = "Personal Artwork";

  moveFolder(
    path.join(ROOT, personal, "Graphic Exploration"),
    path.join(ROOT, personal, "Personal", "Graphic Exploration")
  );

  moveFolder(
    path.join(ROOT, personal, "Photography"),
    path.join(ROOT, personal, "Personal", "Photography")
  );

  createProjects(
    path.join(personal, "Personal"),
    ["Graphic Exploration", "Photography"]
  );

  console.log("\n==================================");
  console.log("ORGANIZATION COMPLETE");
  console.log("==================================");
  console.log(`Created folders : ${created}`);
  console.log(`Moved folders/files: ${moved}`);
  console.log(`Merged folders  : ${merged}`);
  console.log("\nExisting media files are preserved.");
  console.log("==================================\n");
}

try {
  organize();
} catch (error) {
  console.error("\nORGANIZATION STOPPED:");
  console.error(error.message);
  process.exitCode = 1;
}
