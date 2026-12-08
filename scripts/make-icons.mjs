// Renders the app icons from the SVG sources into the PNG sizes that
// iOS home screens and the web manifest need.
import sharp from "sharp";

const jobs = [
  { input: "public/icon.svg", outputs: ["public/icon-192.png|192", "public/icon-512.png|512", "public/apple-icon-180.png|180"] },
  { input: "public/icon-maskable.svg", outputs: ["public/icon-maskable-192.png|192", "public/icon-maskable-512.png|512"] },
];

for (const job of jobs) {
  for (const entry of job.outputs) {
    const [out, size] = entry.split("|");
    await sharp(job.input, { density: 384 }).resize(Number(size)).png().toFile(out);
    console.log(`${out} ${size}x${size}`);
  }
}
