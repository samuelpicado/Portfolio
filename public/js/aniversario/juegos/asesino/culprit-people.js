export const PEOPLE = {
  abril: {
    name: 'Abril', isShe: true, skin: 2, hair: 'bun', tint: 'auburn', glasses: true, outfit: 'dress', cloth: '#e0407f', trim: '#ffe1ec', eyes: '#7a5a22', pose: 'hold', holds: 'book',
  },
  amaro: {
    name: 'Amaro', skin: 3, hair: 'short', tint: 'black', beard: 'full', hat: 'straw', outfit: 'braces', cloth: '#5f8f4e', trim: '#7a4b2a', eyes: '#4a2a18', pose: 'hip', brow: 1.4,
  },
  berta: {
    name: 'Berta', isShe: true, skin: 1, hair: 'curly', tint: 'ginger', outfit: 'apron', cloth: '#7f4fc4', trim: '#fff6ef', eyes: '#3f8a58', pose: 'hold', holds: 'spoon', mouth: 'grin', isFreckled: true,
  },
  bruno: {
    name: 'Bruno', skin: 4, hair: 'bald', tint: 'black', beard: 'full', glasses: true, outfit: 'suit', cloth: '#2f4a7a', trim: '#f4f1f6', tie: '#e0008f', eyes: '#3a2216', pose: 'relaxed', brow: 1.3,
  },
  carlota: {
    name: 'Carlota', isShe: true, skin: 0, hair: 'bob', tint: 'black', hat: 'cloche', outfit: 'coat', cloth: '#b4234a', trim: '#ffd27a', eyes: '#3f86c4', pose: 'hold', holds: 'bag', hasMole: true,
  },
  ciro: {
    name: 'Ciro', skin: 2, hair: 'spiky', tint: 'blond', outfit: 'stripes', cloth: '#f7f3ee', trim: '#d13a52', eyes: '#3f86c4', pose: 'wave', mouth: 'grin', isFreckled: true,
  },
  dalia: {
    name: 'Dalia', isShe: true, skin: 4, hair: 'puffs', tint: 'black', glasses: true, outfit: 'scarf', cloth: '#f0a92e', trim: '#8d2f6f', eyes: '#4a2a18', pose: 'clasp', mouth: 'grin',
  },
  dante: {
    name: 'Dante', skin: 1, hair: 'wavy', tint: 'brown', beard: 'moustache', outfit: 'suit', cloth: '#4b3b66', trim: '#f6eef8', tie: '#ffd27a', eyes: '#3f7a58', pose: 'hip', mouth: 'smirk', brow: 1.2,
  },
  elmo: {
    name: 'Elmo', skin: 0, hair: 'bald', tint: 'white', beard: 'full', outfit: 'braces', cloth: '#d8563d', trim: '#3d3550', eyes: '#4a90c4', pose: 'clasp', brow: 1.5, isOld: true,
  },
  elvira: {
    name: 'Elvira', isShe: true, skin: 3, hair: 'long', tint: 'black', hat: 'wide', outfit: 'dress', cloth: '#1f8a8a', trim: '#c9fff4', eyes: '#5a3a1e', pose: 'hip', hasMole: true,
  },
  felix: {
    name: 'Félix', skin: 3, hair: 'short', tint: 'brown', glasses: true, hat: 'cap', outfit: 'scarf', cloth: '#3f7cc4', trim: '#ffd9a0', eyes: '#7a5a22', pose: 'wave', mouth: 'grin',
  },
  frida: {
    name: 'Frida', isShe: true, skin: 2, hair: 'braid', tint: 'blond', outfit: 'coat', cloth: '#6f9f3a', trim: '#fff3cf', eyes: '#3f86c4', pose: 'hold', holds: 'flower', isFreckled: true,
  },
  gael: {
    name: 'Gael', skin: 4, hair: 'curly', tint: 'black', outfit: 'apron', cloth: '#8a8f9c', trim: '#ffd0e4', eyes: '#4a2a18', pose: 'hold', holds: 'whisk', mouth: 'grin', brow: 1.2,
  },
  greta: {
    name: 'Greta', isShe: true, skin: 0, hair: 'bun', tint: 'white', glasses: true, outfit: 'scarf', cloth: '#a06cd5', trim: '#fff1fb', eyes: '#6f8fae', pose: 'clasp', isOld: true,
  },
  helga: {
    name: 'Helga', isShe: true, skin: 1, hair: 'long', tint: 'ginger', outfit: 'stripes', cloth: '#fdf3f7', trim: '#3a3f86', eyes: '#3f8a58', pose: 'relaxed', isFreckled: true,
  },
  horacio: {
    name: 'Horacio', skin: 2, hair: 'short', tint: 'grey', beard: 'moustache', hat: 'top', outfit: 'suit', cloth: '#5a1f3d', trim: '#fff6ef', tie: '#7fd0c8', eyes: '#6f8fae', pose: 'hold', holds: 'cane', brow: 1.3, isOld: true,
  },
  valentina: {
    name: 'Valentina', isShe: true, isVictim: true, skin: 2, hair: 'long', tint: 'brown', outfit: 'dress', cloth: '#d7c8d8', trim: '#ffffff', pose: 'relaxed',
  },
  vicente: {
    name: 'Vicente', isVictim: true, skin: 1, hair: 'wavy', tint: 'grey', glasses: true, outfit: 'suit', cloth: '#cfc6d4', trim: '#ffffff', tie: '#9c8fa8', pose: 'relaxed', isOld: true,
  },
  victor: {
    name: 'Víctor', isVictim: true, skin: 3, hair: 'short', tint: 'black', beard: 'moustache', outfit: 'suit', cloth: '#d2c9cf', trim: '#ffffff', tie: '#a78a9c', pose: 'relaxed', brow: 1.2,
  },
  violeta: {
    name: 'Violeta', isShe: true, isVictim: true, skin: 4, hair: 'bob', tint: 'black', outfit: 'scarf', cloth: '#d9cbdc', trim: '#ffffff', pose: 'relaxed',
  },
};

export const traitsOf = ({ glasses, beard, hat }) => ({ glasses: Boolean(glasses), beard: beard === 'full', hat: Boolean(hat) });

export const MOTIVES = [
  'Se comió el último pedazo y juró que ya venía empezado.',
  'Le contó el final de la serie. A propósito.',
  'Prestó un libro y se lo devolvieron con las páginas dobladas.',
  'Llevaba tres años sin que le devolvieran su recipiente favorito.',
  'Dijo «ya casi llego» y todavía no había salido de la casa.',
  'Le ganó en Monopoly y lo celebró durante una hora.',
  'Contestaba los audios de cinco minutos con un «ok».',
  'Le puso piña a la pizza de todos sin preguntar.',
  'Usó su cargador y lo dejó en otra parte.',
  'Cantó encima de su canción preferida.',
  'Dejaba siempre un solo trago en la botella.',
  'Se sentó en su silla. Otra vez.',
  'Hizo trampa en el dominó y encima se rio.',
  'Le dijo que se veía cansancio en su cara. Dos veces.',
  'Le subió el volumen a la tele en plena siesta.',
  'Le tomó una foto con los ojos cerrados y la imprimió en grande.',
];
