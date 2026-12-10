// Settings for your portrait. All positions are fractions of the photo:
// x: 0 = left edge, 1 = right edge   y: 0 = top, 1 = bottom.
//
// Easiest way to fill these in: open index.html, choose your photo, press C and click
// your eyes and chin. The page prints the numbers for you to paste here.
// Press D any time to see these shapes drawn over your photo.
//
// Your photo itself is NOT stored here. `node tools/embed-photo.js my-photo.jpg`
// writes it to my-portrait.js, which .gitignore keeps out of the repo.
window.PORTRAIT_SETTINGS = {
  // Area of the fixed birthday photo that the ASCII engine uses (fractions of the full image).
  // This only crops what the engine reads: the photo file and the photo shown on the other
  // pages are the untouched original.
  crop: { x: 0.057, y: 0.159, w: 0.943, h: 0.472 },
  // Eye centres and sizes, used for blinking and eyes that follow the cursor (fractions of the crop).
  eyes: [
    { x: 0.438, y: 0.205, w: 0.051, h: 0.019 },
    { x: 0.551, y: 0.201, w: 0.051, h: 0.019 }
  ],
  // Rough face oval (centre and half-size). Dark areas outside it are treated as hair.
  face: { x: 0.495, y: 0.247, w: 0.12, h: 0.144 },
  // Which way the wind blows the hair: x 1 = to the right, -1 = to the left; y -0.2 = slightly up.
  wind: { x: 1, y: -0.2 },
  // Dark clothing (the black abaya) breathes instead of blowing like hair.
  body: [
    [[0, 0.5], [0.33, 0.46], [0.36, 1], [0, 1]],
    [[0.6, 0.62], [1, 0.5], [1, 1], [0.6, 1]]
  ],
  hand: [],
  fingers: []
};

window.PORTRAIT_SRC = "";   // filled in by my-portrait.js (the photo embedded as data, so it also works from a double-click)
