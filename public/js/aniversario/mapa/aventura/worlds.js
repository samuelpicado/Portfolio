export const WORLDS = [
  {
    homes: ['tall', 'wide', 'shop'], grove: ['ball', 'ball', 'pine'], lone: ['ball', 'mailbox', 'lamp', 'pine', 'bench', 'ball'], low: ['bush'],
    sights: ['clock', 'mill', 'balloon'], folk: ['bug', 'hog', 'bug'], park: ['#a9cf97', '#cfe8b8', '#dcefc6'],
  },
  {
    homes: ['hut', 'hut', 'parasol'], grove: ['palm', 'palm', 'parasol'], lone: ['palm', 'parasol', 'castle', 'palm', 'bucket'], low: ['shell', 'starfish', 'castle', 'bucket', 'shell'],
    sights: ['whale', 'lighthouse', 'balloon'], folk: ['crab', 'crab', 'bug'], park: ['#f0cf94', '#ffe3ab', '#fff0cb'],
  },
  {
    homes: ['books', 'crayon', 'pencil'], grove: ['pencil', 'pencil', 'curl'], lone: ['pencil', 'curl', 'crayon', 'sharpener', 'pencil'], low: ['eraser', 'clip', 'sharpener', 'pin', 'curl'],
    sights: ['inkwell', 'library', 'compass'], folk: ['snail', 'bug', 'snail'], park: ['#9fd3d0', '#c6ebe4', '#d9f4ee'],
  },
  {
    homes: ['tall', 'wide', 'shop'], grove: ['lantern', 'pine', 'lantern'], lone: ['lantern', 'toadstool', 'candle', 'lantern', 'bench'], low: ['candle', 'bush', 'toadstool'],
    sights: ['moon', 'wheel', 'telescope'], folk: ['moth', 'hog', 'moth'], park: ['#8f7ad8', '#a994ea', '#bcaaf3'],
  },
];

const SIZES = {
  hut: 1.06, parasol: 0.88, palm: 1, shell: 1.15, starfish: 0.9, bucket: 0.95, lamp: 0.86,
  pencil: 0.98, crayon: 0.82, curl: 0.82, books: 1, eraser: 1.15, clip: 1.25, pin: 1.2, lantern: 0.82, candle: 0.74, mailbox: 0.86, bench: 0.92, castle: 0.96, sharpener: 1.05, toadstool: 0.94,
};
export const sizeIn = (kind) => SIZES[kind] ?? 1;
