import fs from "fs";
import path from "path";
import ExperienceClient from "@/components/ExperienceClient";

function loadSortedMediaFiles(): string[] {
  const mediaDir = path.join(process.cwd(), "public", "media");
  if (!fs.existsSync(mediaDir)) {
    return [];
  }

  return fs
    .readdirSync(mediaDir)
    .filter((file) => !file.startsWith(".") && file !== "README.md")
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((file) => `/media/${encodeURIComponent(file)}`);
}

export default function HomePage() {
  const mediaFiles = loadSortedMediaFiles();
  return <ExperienceClient mediaFiles={mediaFiles} />;
}
