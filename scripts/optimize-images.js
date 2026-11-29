
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const PROJECTS_DIR = path.resolve("public/assets/projects");

// Folder cadangan berada di luar proyek
const BACKUP_DIR = path.resolve(
  "..",
  "Portofolio-Itsamuro-image-backup"
);

const MAX_SIZE = 1024 * 1024; // 1 MB

const SUPPORTED_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
];

const QUALITY = 85;

function getImageFiles(directory) {
  if (!fs.existsSync(directory)) return [];

  const results = [];

  for (const entry of fs.readdirSync(directory, {
    withFileTypes: true,
  })) {
    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      results.push(...getImageFiles(fullPath));
      continue;
    }

    const extension = path.extname(entry.name).toLowerCase();

    if (SUPPORTED_EXTENSIONS.includes(extension)) {
      results.push(fullPath);
    }
  }

  return results;
}

function formatMB(bytes) {
  return (bytes / (1024 * 1024)).toFixed(2);
}

async function optimizeImage(filePath) {
  const originalSize = fs.statSync(filePath).size;

  if (originalSize <= MAX_SIZE) {
    return null;
  }

  const relativePath = path.relative(
    PROJECTS_DIR,
    filePath
  );

  const parsed = path.parse(relativePath);

  const webpRelativePath = path.join(
    parsed.dir,
    `${parsed.name}.webp`
  );

  const webpPath = path.join(
    PROJECTS_DIR,
    webpRelativePath
  );

  const backupPath = path.join(
    BACKUP_DIR,
    relativePath
  );

  const tempPath = `${webpPath}.tmp`;

  if (fs.existsSync(webpPath)) {
    console.log(`SKIP: ${relativePath} (WebP sudah ada)`);
    return null;
  }

  if (fs.existsSync(backupPath)) {
    console.log(`SKIP: ${relativePath} (Cadangan sudah ada)`);
    return null;
  }

  try {
    fs.mkdirSync(path.dirname(webpPath), {
      recursive: true,
    });

    await sharp(filePath)
      .rotate()
      .webp({
        quality: QUALITY,
        effort: 6,
        alphaQuality: 100,
      })
      .toFile(tempPath);

    const webpSize = fs.statSync(tempPath).size;

    // Jangan mengganti file jika hasilnya lebih besar
    if (webpSize >= originalSize) {
      fs.unlinkSync(tempPath);

      console.log(
        `SKIP: ${relativePath} (WebP tidak lebih kecil)`
      );

      return null;
    }

    // Cadangkan file asli sebelum menggantinya
    fs.mkdirSync(path.dirname(backupPath), {
      recursive: true,
    });

    fs.copyFileSync(filePath, backupPath);

    // Pasang WebP dan hapus file asli
    fs.renameSync(tempPath, webpPath);
    fs.unlinkSync(filePath);

    const saved = originalSize - webpSize;
    const percentage = (
      (saved / originalSize) * 100
    ).toFixed(1);

    console.log(
      `OK: ${relativePath} | ` +
      `${formatMB(originalSize)} MB -> ` +
      `${formatMB(webpSize)} MB | ` +
      `hemat ${percentage}%`
    );

    return {
      originalSize,
      webpSize,
      saved,
    };
  } catch (error) {
    if (fs.existsSync(tempPath)) {
      fs.unlinkSync(tempPath);
    }

    console.error(
      `ERROR: ${relativePath}`,
      error.message
    );

    return null;
  }
}

async function main() {
  console.log("==================================");
  console.log("ITSAMURO IMAGE OPTIMIZATION");
  console.log("==================================");

  if (!fs.existsSync(PROJECTS_DIR)) {
    console.error("Folder assets tidak ditemukan.");
    process.exitCode = 1;
    return;
  }

  const files = getImageFiles(PROJECTS_DIR);

  const totalOriginal = files.reduce(
    (sum, file) => sum + fs.statSync(file).size,
    0
  );

  console.log(`Total gambar: ${files.length}`);
  console.log(
    `Ukuran gambar awal: ${formatMB(totalOriginal)} MB`
  );

  let converted = 0;
  let savedTotal = 0;

  for (const file of files) {
    const result = await optimizeImage(file);

    if (result) {
      converted++;
      savedTotal += result.saved;
    }
  }

  console.log("");
  console.log("==================================");
  console.log("OPTIMIZATION COMPLETE");
  console.log("==================================");
  console.log(`Berhasil dikonversi: ${converted}`);
  console.log(
    `Total penghematan: ${formatMB(savedTotal)} MB`
  );
  console.log(`Cadangan asli: ${BACKUP_DIR}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
