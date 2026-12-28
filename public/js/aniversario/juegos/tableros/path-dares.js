const DARES = [
  'Di tres cosas que te encantan de {otro}.',
  'Dale un beso en la frente a {otro}.',
  'Cuenta en qué momento supiste que {otro} te gustaba.',
  'Un abrazo de veinte segundos, sin soltarse.',
  'Imita a {otro} cuando tiene hambre.',
  'Imita a {otro} al despertarse.',
  'Tararea una canción que les recuerde a los dos hasta que {otro} la adivine.',
  'Dile al oído algo que nunca le has dicho.',
  'Tres besos: uno en la frente, uno en la nariz y uno donde quieras.',
  'Termina la frase: contigo aprendí a…',
  'Cuéntale a {otro} un recuerdo que crees que ya olvidó.',
  'Dibuja algo con el dedo en la espalda de {otro}. Tiene que adivinar qué es.',
  'Di un plan que quieras cumplir con {otro} este año.',
  'Dale un masaje en las manos a {otro} hasta tu próximo turno.',
  'Ponle un apodo nuevo a {otro}. Vale hasta que termine el juego.',
  'Bailen pegados treinta segundos, con música o sin ella.',
  'Cuenta la primera cita como si fueras quien narra una película.',
  'Mírense a los ojos veinte segundos sin reírse.',
  'Elige una foto de tu teléfono con {otro} y cuenta qué estaba pasando.',
  'Promete algo pequeño que puedas cumplir hoy mismo.',
];

export const FAR_DARES = [
  'Di tres cosas que te encantan de {otro}.',
  'Mándale a {otro} una foto de lo que estás viendo ahora mismo, sin acomodar nada.',
  'Cuenta en qué momento supiste que {otro} te gustaba.',
  'Graba un audio de diez segundos dándole las buenas noches a {otro}.',
  'Imita a {otro} cuando tiene hambre. Vale por nota de voz.',
  'Tararea una canción hasta que {otro} la adivine.',
  'Escríbele a {otro} un piropo de cinco palabras exactas.',
  'Manda la primera foto de los dos que encuentres en tu teléfono.',
  'Termina la frase: cuando nos veamos, lo primero que voy a hacer es…',
  'Cuéntale a {otro} un recuerdo que crees que ya olvidó.',
  'Hazte una foto con la cara más rara que puedas y mándasela a {otro}.',
  'Di un plan que quieras cumplir con {otro} este año.',
  'Dibuja a {otro} en veinte segundos y mándale el resultado.',
  'Ponle un apodo nuevo a {otro}. Vale hasta que termine el juego.',
  'Cuenta la primera cita como si fueras quien narra una película.',
  'Describe a {otro} usando solo emojis. Tiene que explicar cada uno.',
  'Elige una foto de tu teléfono con {otro} y cuenta qué estaba pasando.',
  'Promete algo pequeño que puedas cumplir en cuanto se vean.',
  'Di qué extrañas más de {otro} cuando están lejos.',
  'Elige la canción que van a escuchar los dos a la vez, ahora mismo.',
];
export function daresOf({ retos, retosLejos }, isFar) {
  const [own, others] = isFar ? [retosLejos, FAR_DARES] : [retos, DARES];
  return Array.isArray(own) && own.length ? own.map(String) : others;
}
