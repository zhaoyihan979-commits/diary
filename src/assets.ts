// All asset paths and room hotspots live here. Coordinates are percentages of the image.
export const room = {
  image: "assets/room.png",
  width: 1536,
  height: 1024,
  recorder: { left: 14, top: 41, width: 31, height: 44 },
  diary: { left: 55, top: 51, width: 29, height: 36 },
};
export const tapes = [
  {
    id: "a",
    name: "雨停以前",
    note: "窗边的慢旋律",
    cover: "assets/covers/tape-a.jpg",
    audio: "assets/audio/tape-a.wav",
    color: "#a6ad99",
  },
  {
    id: "b",
    name: "晚风来信",
    note: "留给黄昏的声音",
    cover: "assets/covers/tape-b.jpg",
    audio: "assets/audio/tape-b.wav",
    color: "#c4a27c",
  },
  {
    id: "c",
    name: "夜色很轻",
    note: "一段安静的独处",
    cover: "assets/covers/tape-c.jpg",
    audio: "assets/audio/tape-c.wav",
    color: "#9aa7b1",
  },
];
// Absolute URLs also work inside CSS variables loaded from a separate stylesheet.
export const assetUrl = (path: string) =>
  new URL(`${import.meta.env.BASE_URL}${path}`, document.baseURI).href;
export const closeups = {
  recorder: "assets/recorder-closeup.png",
  diary: "assets/diary-closeup.png",
  desk: "assets/desk-closeup.png",
};
