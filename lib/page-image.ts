import type { Editor } from "@tiptap/react";

// A picture inside a chapter is stored in the chapter text itself (the same
// way a story cover is stored in the database), so every writer on the story
// downloads it along with the text. That is why pictures are shrunk hard
// before they go in: a few hundred KB each at most.
const ATTEMPTS = [
  { max: 1200, quality: 0.8 },
  { max: 1000, quality: 0.72 },
  { max: 800, quality: 0.65 },
  { max: 640, quality: 0.6 },
];
const MAX_BYTES = 350_000;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read that picture."));
    };
    img.src = objectUrl;
  });
}

function draw(img: HTMLImageElement, max: number, quality: number): string {
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not process that picture.");
  ctx.fillStyle = "#ffffff"; // see-through areas would turn black as a JPEG
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", quality);
}

/** Shrinks a picture file to a JPEG data address small enough to live in a
 *  chapter, trying smaller sizes until it fits. */
export async function fileToPageImageDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("That file is not a picture.");
  const img = await loadImage(file);
  if (!img.width || !img.height) throw new Error("Could not read that picture.");
  for (const { max, quality } of ATTEMPTS) {
    const url = draw(img, max, quality);
    if (url.length * 0.75 <= MAX_BYTES) return url;
  }
  throw new Error("That picture is too detailed to put in a chapter. Try a smaller one.");
}

/** Adds a picture to the chapter, after the current selection rather than
 *  over it, so it can never replace text that is selected. */
export async function insertPageImage(editor: Editor, file: File): Promise<void> {
  const src = await fileToPageImageDataUrl(file);
  const { to } = editor.state.selection;
  editor.chain().insertContentAt(to, { type: "image", attrs: { src } }).scrollIntoView().run();
  // A picture at the very end would leave nowhere to keep writing, so add a line after it.
  if (editor.state.doc.lastChild?.type.name === "image") {
    editor.chain().insertContentAt(editor.state.doc.content.size, { type: "paragraph" }).run();
  }
}
