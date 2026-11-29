
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve("public/assets/projects");

const structure = {
  "Axioo Indonesia": {
    "Key Visual": {
      "Hype 2": ["cover", "gallery"],
      "Hype 5 AMD X6-11": ["cover", "gallery"],
      "Hype Flex 7+ Pro": ["cover", "gallery"]
    },

    "Social Media": {
      "Static & Sequential": {
        "Single Feed": {
          "Campaign 01": ["cover", "gallery"]
        },
        "Carousel": {
          "Carousel 01": ["cover", "gallery"]
        }
      },
      "Video Thumbnails": ["cover", "gallery"]
    },

    "Video Content": {
      "Stop Motion": ["cover", "gallery"],
      "Video Editing": ["cover", "gallery"]
    },

    "Commerce": {
      "Product Showcase": ["cover", "gallery"],
      "Promotional Banners": ["cover", "gallery"]
    }
  },

  "Kompas.Id": {
    "Events": {
      "PLN Electric Run 2023": ["cover", "gallery"],
      "Kompas 100 CEO Forum 2023": ["cover", "gallery"],
      "Indonesia Mining Summit 2023": ["cover", "gallery"],
      "Run Hub 2023": ["cover", "gallery"]
    }
  },

  "Stop N Go": {
    "Social Media": {
      "Static & Sequential": {
        "Single Feed": {
          "Campaign 01": ["cover", "gallery"]
        },
        "Carousel": {
          "Carousel 01": ["cover", "gallery"]
        }
      },
      "Video Thumbnails": ["cover", "gallery"]
    },

    "Commerce": {
      "Promotional Banners": ["cover", "gallery"]
    },

    "Video Content": {
      "Video Editing": ["cover", "gallery"]
    }
  },

  "Personal Artwork": {
    "Personal": {
      "Graphic Exploration": ["cover", "gallery"],
      "Photographic Studies": ["cover", "gallery"]
    }
  }
};

let created = 0;
let existing = 0;

function createStructure(currentPath, data) {
  for (const [name, value] of Object.entries(data)) {
    const folderPath = path.join(currentPath, name);

    if (!fs.existsSync(folderPath)) {
      fs.mkdirSync(folderPath, { recursive: true });
      console.log(`CREATED: ${folderPath}`);
      created++;
    } else {
      existing++;
    }

    if (Array.isArray(value)) {
      for (const child of value) {
        const childPath = path.join(folderPath, child);

        if (!fs.existsSync(childPath)) {
          fs.mkdirSync(childPath, { recursive: true });
          console.log(`CREATED: ${childPath}`);
          created++;
        } else {
          existing++;
        }
      }
    } else {
      createStructure(folderPath, value);
    }
  }
}

fs.mkdirSync(ROOT, { recursive: true });

createStructure(ROOT, structure);

console.log("\n================================");
console.log("ITSAMURO FOLDER SETUP COMPLETE");
console.log("================================");
console.log(`Created folders : ${created}`);
console.log(`Existing folders: ${existing}`);
console.log("No existing files were deleted.");
