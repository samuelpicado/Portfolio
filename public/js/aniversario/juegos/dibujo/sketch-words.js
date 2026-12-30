const LISTS = {
  easy: 'sol, luna, casa, árbol, flor, gato, perro, pez, barco, globo, estrella, nube, paraguas, corazón, llave, reloj, silla, mesa, lápiz, libro, pelota, sombrero, zapato, manzana, plátano|banana|banano, helado, pizza, pastel|torta, taza, botella, cama, puerta, ventana, escalera, bicicleta|bici, carro|coche|auto, tren, avión, cohete, robot, fantasma, araña, tortuga, caracol, mariposa, pulpo, pájaro|ave, conejo, ratón, serpiente|culebra, montaña, isla, arcoíris, fuego|fogata, lluvia, muñeco de nieve, guitarra, tambor, cometa|papalote|barrilete, regalo, vela, anillo, corona, lentes|gafas|anteojos, calcetín|media, camisa|camiseta, tijeras, cepillo de dientes, zanahoria, hongo|seta',
  normal: 'pingüino, elefante, jirafa, cocodrilo, dinosaurio, unicornio, dragón, sirena, pirata, astronauta, vaquero, payaso, detective, castillo, faro, molino, puente, iglesia, circo, playa, desierto, volcán, cascada, submarino, helicóptero, patineta, ambulancia, tractor, semáforo, brújula, telescopio, microscopio, cámara de fotos|cámara, audífonos|auriculares, micrófono, piano, trompeta, violín, control de videojuegos|control|mando, computadora|ordenador, teléfono|celular|móvil, refrigerador|refrigeradora|nevera, licuadora|batidora, lavadora, aspiradora, ventilador|abanico, palomitas|palomitas de maíz, hamburguesa, taco, sushi, espagueti|espaguetis|pasta, dona|donut|rosquilla, café, limonada, piña, sandía, aguacate|palta, maíz|elote, cactus, girasol, telaraña, nido, hormiguero, colmena, pecera, espantapájaros, momia, vampiro, bruja, extraterrestre|alien|marciano, casco, mochila, maleta, candado, imán, ancla, paracaídas, columpio, resbaladilla|tobogán, carrusel, montaña rusa, rueda de la fortuna|noria, tienda de campaña|carpa, hamaca, chimenea, espejo, almohada, pijama, bufanda, corbata, máscara',
  hard: 'bostezo, cosquillas, estornudo, siesta, insomnio, pesadilla, abrazo, beso, secreto, promesa, sorpresa, vergüenza, celos, paciencia, silencio, eco, sombra, reflejo, gravedad, eclipse, terremoto, tornado, avalancha, marea, fiebre, dolor de muela|dolor de muelas, mal aliento, resaca, embotellamiento|tráfico|trancón, mudanza, boda, luna de miel, cumpleaños, graduación, examen, entrevista, primera cita, cita a ciegas, karaoke, concierto, película de terror, palco|teatro, maratón, yoga, penalti|penal, arquero|portero, buceo, escalar|escalada, pesca, picnic, asado|barbacoa|parrillada, bufé, propina, descuento, fila|cola, ascensor|elevador, escalera eléctrica|escaleras eléctricas, basurero|bote de basura, contraseña, batería baja|sin batería, sin señal, videollamada, mensaje de voz|audio, foto movida|foto borrosa, despertador, llegar tarde, perder el avión, buscar las llaves, cantar en la ducha|cantar en la regadera, pisar un chicle, romper un plato, soplar las velas, pedir un deseo, ver las estrellas, lavar los platos, tender la cama|hacer la cama, armar un rompecabezas|rompecabezas, bailar, ronquido|roncar',
};
const listOf = (level) => LISTS[level].split(', ').map((entry) => entry.split('|'));

export const LEVELS = Object.keys(LISTS);
const FROM = { easy: ['easy', 'easy'], normal: ['easy', 'normal'], hard: ['normal', 'hard'] };

export function readOwn(words) {
  if (!Array.isArray(words)) return [];
  return words.filter((word) => typeof word === 'string').map((word) => word.split('|').map((some) => some.trim()).filter(Boolean)).filter(([word]) => word && word.length <= 34);
}

export function pickWords({ level, rounds, own = [] }, random) {
  const used = new Set();
  const take = (list) => {
    const free = list.filter(([word]) => !used.has(word));
    const [word, ...others] = free[Math.floor(random() * free.length)] ?? list[0];
    used.add(word);
    return [word, ...others].join('|');
  };
  const [near, far] = (FROM[level] ?? FROM.normal).map(listOf);
  const ours = readOwn(own);
  return Array.from({ length: rounds }, () => {
    const third = ours.some(([word]) => !used.has(word)) ? ours : far;
    return [take(near), take(far), take(third)];
  });
}
