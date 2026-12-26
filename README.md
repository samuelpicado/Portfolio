# Samuel Picado · Portfolio

Portfolio de Samuel Alonso Picado Marín, estudiante de Ingeniería en Sistemas de Información en la Universidad Nacional de Costa Rica. Un mapa agrupa mis proyectos web y de escritorio por el tipo de problema que resuelven y lleva a un recorrido por los casos y mis aportes.

## Estructura

```
public/                 lo que se publica
  index.html            portafolio y pantalla de bienvenida
  aniversario/          pantalla de acceso del aniversario, carta/ (el sobre con la carta), album/ (el álbum de fotos), hoy/ (el marco que espera la foto del día) y juegos/ (la sala de juegos)
  css/                  estilos: portfolio, bienvenida y aniversario
  js/                   código: portfolio, bienvenida, aniversario y corazon (lo que comparten las dos últimas)
  assets/               fuentes, imagenes, sonidos, librerias y catalogo (la lista de imágenes para el rompecabezas)
api/, servidor/         funciones de Vercel: el candado del aniversario y sus archivos privados
herramientas/           servidor local completo y subida de los archivos privados
docs/                   investigación académica original
vercel.json             carpeta publicada, redirecciones de las direcciones antiguas y dirección de la API
index.html, 404.html    solo redirigen: a public/ en local y al dominio desde GitHub Pages
```

La bienvenida es una pantalla ampliada sobre el portafolio: un corazón de LEDs rosado claro con luz volumétrica en forma de corazón, en la esquina superior derecha, abre un túnel en forma de corazón y lleva a `/aniversario/`, una pantalla de acceso con el título «Tercer Aniversario», un candado 3D en forma de corazón, un formulario de usuario y contraseña y la pantalla que se abre desde el corazón al entrar, donde el saludo se funde con el video del aniversario. Al bajar, otra pantalla se desliza sobre el video.

## Vista local

Ejecuta un servidor HTTP desde la raíz del repositorio para que el navegador pueda cargar los módulos de JavaScript.

```bash
python3 -m http.server 4173
```

Abre <http://localhost:4173/>, que redirige a `public/`. El sitio no necesita instalación, compilación ni recursos de terceros durante la visita. Los textos, los casos y los enlaces de contacto también funcionan sin JavaScript.

Así, sin su servidor, el candado de `public/aniversario/` se abre con cualquier usuario de al menos 2 caracteres y contraseña de al menos 4, y los archivos privados se leen de su carpeta. Esto solo ocurre en `localhost` y en la red local: en cualquier otra dirección, sin servidor no entra nadie.

El video y la canción del aniversario son privados: viven en `public/assets/privado/`, que `.gitignore` deja fuera del repositorio. Al sitio publicado llegan por otro camino, que explica [Acceso y archivos privados](#acceso-y-archivos-privados). Sin esos archivos la pantalla muestra solo el saludo y sus enlaces. El texto de la carta también es privado y va en `carta.txt`, en la misma carpeta; sin él, la carta enseña un texto de muestra. Para el video, la carpeta contiene `movil.mp4`, `pc.mp4`, `cancion.mp3` y `datos.json`:

```json
{
  "movil": "movil.mp4",
  "pc": "pc.mp4",
  "cancion": { "archivo": "cancion.mp3", "desde": 1.86, "dura": 9.696979 }
}
```

`desde` y `dura` marcan, en segundos, la parte de la canción que se repite. Seis datos más son opcionales. `"juntos": "AAAA-MM-DD"`, el día en que empezó el noviazgo, pone un contador en vivo en el corazón del lobby. Con `"saliendo": "AAAA-MM-DD"`, el día de la primera cita, al tocar el corazón cuenta desde entonces, y otro toque vuelve al primero. `"nombres": ["…", "…"]` son los dos jugadores de la sala de juegos: el primero lleva el corazón rosa y el segundo, el plateado. `"retos": ["…"]` cambia los retos de «Nuestro camino» por otros propios; donde pongan `{otro}` sale el nombre del otro jugador. `"calles": ["…"]` cambia los nombres de las 22 calles del Monopoly, de la más barata a la más cara. Y `"fotos": "fotos.json"` cambia las ilustraciones de ejemplo del muro y del álbum por las fotos de esa lista. Con `juntos`, el álbum se divide por años de relación, y con `saliendo`, los meses anteriores forman el capítulo «Primeras citas»; sin `juntos`, se divide por años del calendario:

```json
[
  { "archivo": "fotos/playa.webp", "medio": "fotos/medio/playa.webp", "mini": "fotos/mini/playa.webp",
    "ancho": 1600, "alto": 1200, "titulo": "Una tarde en el mar", "fecha": "2025-02-14",
    "lugar": "La playa", "texto": "Lo que pasó ese día", "favorita": true },
  { "archivo": "fotos/ola.webp", "video": "videos/ola.mp4", "ancho": 1080, "alto": 1920, "fecha": "2025-02-14" }
]
```

`mini` es la misma foto con 380 píxeles de alto, la que pasa por el muro, y `medio` la que se pega en las páginas del álbum, con unos 900 píxeles en su lado largo. En un video, `archivo` es su primera imagen. Una foto en vivo lleva además `"vivo"`, con la dirección de su video corto. Las favoritas ocupan más sitio en el álbum. Solo hacen falta `archivo`, `ancho` y `alto`; sin `fecha`, la foto va al final.

El álbum tiene además un botón «Añadir fotos». Admite fotos HEIC, JPEG, PNG o WebP, videos y el `.mov` de cada foto en vivo, que se empareja solo por su nombre. El día sale de la propia foto; el título, la descripción y el `.mov` son opcionales. Todo se convierte y se reduce en el navegador. En el sitio publicado se guarda en Cloudinary y lo ven las dos cuentas; en la vista local, sin servidor, se queda solo en ese navegador. Para convertir HEIC y videos hace falta un navegador con WebCodecs y `localhost` o HTTPS; Safari abre las fotos HEIC por su cuenta.

`carta.txt` empieza con lo que va escrito en el sobre, sigue con una línea de tres guiones y termina con la carta, con una línea vacía entre párrafos:

```
sobre: Para mi vida entera
de: Samuel
---
Mi amor,

Primer párrafo…

Con todo mi amor,
Samuel
```

## Acceso y archivos privados

En el sitio publicado, el candado lo abre una función de Vercel, y las fotos, el video, la canción y la carta están en Cloudinary como archivos `authenticated`, que no se abren sin firma. La función es la única que sabe firmar: comprueba la sesión, pide el archivo y lo entrega, sin dar nunca su dirección. No hace falta instalar ningún paquete.

- `api/aniversario.mjs` recibe todo lo que hay bajo `/api/aniversario/` y `servidor/routes.mjs` lo reparte.
- `servidor/accounts.mjs` comprueba las cuentas y firma la sesión, una cookie que la página no puede leer y que dura 24 horas. Cambiar una contraseña cierra las sesiones de esa cuenta.
- `servidor/cloudinary.mjs` sube, firma, lee y borra. El navegador envía las fotos directamente a Cloudinary, con un permiso para un solo archivo que caduca en una hora.
- `servidor/diary.mjs` guarda títulos, días y descripciones en pequeños archivos JSON junto a las fotos. Cada cambio es un archivo nuevo, así que dos personas pueden añadir a la vez.
- `servidor/games.mjs` guarda las partidas en curso, un archivo por partida en `aniversario/juegos/en-curso/<juego>/`, y la lista de rompecabezas completados en `aniversario/juegos/completados/`. Al terminar una partida o quitarla, su archivo se borra. Un juego nuevo necesita su carpeta en `SHELVES`; sin ella, sus partidas se quedan solo en el navegador.
- En el navegador, `js/aniversario/comun/server.js` abre la sesión y da las direcciones, y `memories.js` elige entre el servidor (`memories-server.js`) y el propio navegador (`memories-here.js`).

Las llaves son variables de entorno, en Vercel y en un archivo `.env` o `.env.local` que `.gitignore` deja fuera:

```
CLOUDINARY_URL=cloudinary://llave:secreto@nube
ANIVERSARIO_CUENTA=usuario:contraseña
```

Si hay más de una cuenta, llevan número: `ANIVERSARIO_CUENTA_1`, `ANIVERSARIO_CUENTA_2`. Cada contraseña necesita 8 caracteres o más. Sin `CLOUDINARY_URL` o sin ninguna cuenta, el candado no se abre. El usuario es el nombre con el que saluda la página.

Para subir lo que hay en `public/assets/privado/`, y otra vez después de cada cambio, con Node 22 o posterior:

```bash
node herramientas/subir-privado.mjs
```

En Cloudinary quedan en `aniversario/privado/`, repartidos en `videos`, `cancion` y `datos`, donde van las fechas y la carta.

Para ver el sitio completo en el equipo, con el mismo acceso y las mismas fotos que el publicado:

```bash
node herramientas/servidor-local.mjs
```

Al arrancar escribe dos direcciones: `http://localhost:4180/aniversario/` para el equipo y otra `https://`, en el puerto 4181, para un teléfono con la misma wifi. La segunda hace falta porque los navegadores solo dan la cámara y el giroscopio en páginas seguras; si el teléfono abre la primera con la dirección del equipo, el servidor lo lleva a la segunda. El certificado lo crea `certificado.mjs` con el openssl que trae Git y lo guarda en `herramientas/certificado/`, fuera de Git; como no lo firma nadie conocido, el teléfono avisa la primera vez.

## Publicación

Vercel publica la carpeta `public/` en <https://samuelpicado.dpdns.org/>, sin compilación, y la función de `api/`. Los recursos usan rutas relativas. `vercel.json` redirige las direcciones antiguas (`/portfolio/` y `/portfolio/formulario.html`) y añade la barra final que necesita `/aniversario/`. GitHub Pages sirve la raíz de `main`, donde `index.html` y `404.html` llevan al dominio.

La portada toma como referencia la jerarquía de [Daniel Ingrassia](https://ingrassiadaniel.it/). El recorrido vertical y la transición de tema se inspiran en [Eugene Tykva](https://eugenetkv.com/). Para el panel lateral, [Liquid Glass React](https://github.com/rdev/liquid-glass-react) sirvió de referencia para las capas de vidrio y el brillo del canto. La secuencia de Mahjong usa [Anime.js](https://animejs.com/) desde el módulo local `public/assets/librerias/animation.js`. El candado 3D de la pantalla de acceso usa [Three.js](https://threejs.org/) desde el módulo local `public/assets/librerias/three.module.min.js`. Las licencias de las bibliotecas y de las fuentes incluidas (Bricolage, Archivo Black, Instrument Serif e IBM Plex Mono) están junto a cada archivo.

## Contenido

Las rutas parten de `public/`. El código del aniversario, en `js/aniversario/`, está repartido por secciones:

```
acceso/               candado, formulario, video y canción
lobby/                corazón, objetos que giran y muro de fotos
carta/                sobre y carta
album/                libro y formulario para añadir recuerdos
hoy/                  marco y cámara de la foto del día
juegos/juegos.js      la sala de juegos
  base/               lo que comparten: mesa 3D, tapas, marcador, partidas guardadas y la web como rival
  tableros/           tableros, cartas, Jenga y 21
  monopoly/
  asesino/            «Descubre al asesino»
  rompecabezas/       con su catálogo de imágenes
comun/                lo que usan varias secciones: fotos, recuerdos, sesión, giroscopio, nitidez y azar
```

Cada archivo nuevo va en la carpeta de su sección, y pasa a `comun/` cuando lo necesitan varias.


- `index.html` contiene el mapa, los casos, el catálogo completo, el perfil y el contacto. Cada caso destacado tiene un enlace directo.
- `css/portfolio/opening.css` y `js/portfolio/signal.js` presentan el campo de señales, sus partículas y la estela del puntero. `css/portfolio/navigation.css` y `js/portfolio/navigation.js` controlan el vidrio del panel lateral y su indicador de sección.
- `css/portfolio/styles.css` contiene los temas, la perspectiva del carrusel y el fondo que atraviesa la galería.
- `css/portfolio/case-art.css` presenta los esquemas de los casos y sus secuencias breves de entrada.
- `js/portfolio/portfolio.js` enlaza los extremos del carrusel en ambos sentidos con desplazamiento nativo, sincroniza el mapa con el caso visible, guarda el tema y añade la secuencia de Mahjong y la copia del correo. Sin JavaScript los casos quedan disponibles como lista.
- `assets/imagenes/mahjong.webp` es la captura original de una partida local con dos jugadores ficticios. La secuencia de tres pasos explica el mecanismo de sincronización.
- En `js/corazon/`, `welcome-heart.js`, `heart-shape.js`, `heart-light.js`, `heart-tunnel.js` y `heart-flight.js` dibujan el corazón LED de la bienvenida, el túnel y su vuelo. La pantalla de acceso se carga dentro de la bienvenida y el túnel la abre sin cambiar de página; solo se actualiza la dirección. El vuelo es reversible, y `js/aniversario/acceso/heart-return.js` conecta ambas pantallas y cubre la vuelta cuando `/aniversario/` se abre directamente. `heart-sound.js` genera en el momento, sin archivos de audio, los sonidos del túnel y del acceso: latidos, metal del candado y una caja de música para los corazones. Solo suenan tras un toque o una tecla y siguen los tiempos de cada animación.
- `aniversario/index.html`, `css/aniversario/formulario.css` y, en `js/aniversario/acceso/`, `formulario.js`, `heart-lock.js`, `heart-paint.js`, `heart-gloss.js` y `heart-reveal.js`, con `comun/heart-tilt.js`, forman la pantalla de acceso, que cabe en la ventana sin scroll. `heart-lock.js` construye el candado 3D (corazón rosa, arco cromado, ojo de cerradura con profundidad real, corazón pequeño y destellos), que sigue al puntero y se balancea; en el móvil, `heart-tilt.js` lo hace girar con el giroscopio, que los navegadores solo ofrecen en `localhost` o con HTTPS. Safari además pide permiso, y solo tras un toque: `heart-tilt.js` lo pide al tocar el corazón, al pulsar «Entrar» o con el primer toque dentro, en cualquier sala, y el candado espera la respuesta para abrirse. Si el movimiento no puede funcionar en el teléfono (dirección sin HTTPS, permiso denegado, «Reducir movimiento» activado o ningún dato del sensor), la pantalla de acceso dice el motivo donde iría el botón «Activar movimiento»; `heart-paint.js` dibuja sus reflejos. El formulario usa los mismos materiales (campos de tubo cromado y botón de esmalte con ojo de cerradura, cuyos reflejos calcula `heart-gloss.js` según el giro del candado), escribe la contraseña con corazones mediante la fuente propia `assets/fuentes/heart-dots.woff` y pregunta al servidor si el usuario y la contraseña son correctos. Al entrar, el arco salta, el corazón se abre como un relicario y `heart-reveal.js` hace crecer desde su interior la pantalla siguiente, con un borde de corazones que se sueltan, suben y se desvanecen.
- `js/aniversario/acceso/heart-film.js` convierte ese saludo en el video, sin cambiar de página: lo carga entero en memoria mientras se rellena el formulario, elige la versión vertical u horizontal según la ventana y solo anima opacidad y tamaño. Los botones se ocultan cuando no se usan. `js/aniversario/acceso/heart-song.js` reproduce la canción aparte del video, con Web Audio, para que el bucle no tenga huecos. Al bajar, el volumen sigue a la parte del video que queda a la vista; cuando no queda nada, los dos se detienen y al subir continúan donde estaban. Los navegadores no dejan sonar una página hasta que se toca, y en el iPhone deslizar el dedo no cuenta: por eso el toque de «Entrar», o cualquier otro dentro del lobby o de una sección, deja lista la canción. Si la página se recarga y nadie la ha tocado, el video lo avisa con «Toca para oír la canción».
- El parallax de esa pantalla está en `css/aniversario/formulario.css` (`.film-view`, `.beyond` y `.drift`) y usa animaciones ligadas al scroll; donde el navegador no las tiene, `heart-film.js` indica el avance en `--s`. `js/aniversario/acceso/heart-depth.js` pinta los corazones del borde y los que suben sobre el video. Con movimiento reducido solo queda el desplazamiento normal.
- Bajo el video está el lobby, con sus estilos en `css/aniversario/lobby.css`. `js/aniversario/lobby/lobby.js` lleva los gestos y los estados, y se prepara mientras se rellena el formulario; `lobby-scene.js` dibuja con Three.js el corazón y los objetos que giran alrededor, `lobby-things.js` construye cada objeto con las formas y los materiales de `lobby-kit.js` y los dibujos de `lobby-paint.js` (el control tiene archivo propio, `lobby-pad.js`, con las medidas sacadas de una foto del de verdad, y el marco también, `lobby-frame.js`, porque es el mismo de «Hoy»), `lobby-sparks.js` pinta los destellos, `lobby-wall.js` mueve el muro de fotos, colgadas de hilos con las pinzas de `assets/imagenes/lobby/`, y `comun/photo-view.js`, con `css/aniversario/foto.css`, agranda una foto o reproduce un video, lo inclina, le da la vuelta y pasa al siguiente; el álbum usa la misma vista. `comun/photos.js` lee la lista de fotos para los dos y le suma las añadidas desde el álbum. Las fotos en vivo se mueven (`comun/moving.js`) al pasar por encima o al dejar el dedo quieto, y en «Solo fotos» una de las que se ven despierta sola cada poco. En una ventana vertical la órbita es casi plana, pasa por delante del corazón y deja ver el muro a través de lo que va detrás. Las filas las mueve el navegador y solo existen las fotos que se ven, así que el muro pesa lo mismo con diez que con mil. El metal y las cuerdas de cada objeto van unidos en una sola pieza (`joined`), que es lo que mantiene fluido el giro en el móvil. Cada objeto tiene su enlace o botón en `aniversario/index.html`; los que llevan `data-soon` aún no tienen sección y, al tocarlos, contestan «Lo estoy preparando». Sin WebGL quedan un corazón plano y la lista de puertas.
- `aniversario/carta/index.html`, `css/aniversario/carta.css` y, en `js/aniversario/carta/`, `carta.js`, `letter-scene.js`, `letter-envelope.js`, `letter-spin.js` y `letter-paint.js` forman la carta: un sobre antiguo en 3D con un sello de lacre. Se gira con el dedo en cualquier dirección y, al soltarlo, se endereza solo por la cara que enseña. El sello se mantiene pulsado hasta que se agrieta y se parte en dos, la solapa se dobla mientras se levanta y de dentro sale una carta plegada. `carta.js` lleva los pasos y los gestos, `letter-envelope.js` construye el sobre con Three.js, `letter-scene.js` lo abre y dobla el papel, `letter-spin.js` lleva el giro y `letter-paint.js` escribe sobre las texturas de `assets/imagenes/carta/`. La carta de verdad es texto normal de la página: `letter-paint.js` copia cada palabra en el papel 3D en el mismo sitio, y al terminar de desplegarse el texto real ocupa su lugar. El papel gana dobleces según lo larga que sea. Sin WebGL se lee directamente. Sus estilos comunes con el álbum están en `css/aniversario/sala.css`.
- `aniversario/album/index.html`, `css/aniversario/album.css` y, en `js/aniversario/album/`, los archivos `album*.js` forman el álbum: un libro en 3D cuyas hojas se pasan arrastrándolas, con el papel doblado desde la esquina que se toma. Tocar una foto, su pie o el papel que la rodea la agranda, aunque la hoja todavía se esté posando; el resto del papel no pasa la hoja, salvo con el ratón en el borde de fuera, donde la esquina se levanta. `album.js` lleva los gestos y los estados, `album-scene.js` coloca el libro según la pose que recibe, `album-binding.js` construye las tapas, las pestañas y la cinta (las mismas del libro del lobby) y `album-paper.js` calcula la curva de cada hoja. Las fotos que asoman por arriba (`album-loose.js`) solo están en el libro del lobby y se meten entre las hojas mientras crece. `album-pages.js` ordena las fotos por día, las reparte en capítulos y páginas y busca la composición que las deja más grandes; `album-paint.js` pinta cada página en un lienzo y `album-press.js` solo guarda diez páginas nítidas en la tarjeta gráfica, así que pesa lo mismo con diez fotos que con mil. Las páginas se pintan cuando nada se mueve; al saltar muchas de golpe se ve antes una versión pequeña. En una ventana vertical se ve una página cada vez. Cada foto a la vista tiene un botón para el teclado, y sin WebGL queda una lista de fotos por años. Un día con cinco fotos o más tiene páginas propias, y con nueve o más las abre su fecha en grande; añadir una foto solo cambia las páginas cercanas.
- La sección para añadir recuerdos está en `css/aniversario/recuerdo.css` y, en `js/aniversario/album/`, `album-add.js` (el formulario) y `album-intake.js` (junta cada foto con su `.mov`, descarta repetidas y prepara los tamaños). En `comun/` están `media-day.js` (la fecha de cada archivo), `media-heic.js` y `media-film.js` (convierten HEIC a WebP y los videos a MP4 con WebCodecs, sin bibliotecas), `media-boxes.js` (lee y escribe la estructura de esos archivos) y `memories.js`, el único que sabe dónde se guardan: hoy, en IndexedDB.
- `aniversario/hoy/index.html`, `css/aniversario/hoy.css` y, en `js/aniversario/hoy/`, `hoy.js`, `today.js`, `today-scene.js` y `today-camera.js` forman «Hoy»: un marco que cuenta los días que faltan para el próximo aniversario, según `juntos` en `datos.json`, y que ese día y los seis siguientes se enciende y deja tomar una foto. `today.js` decide si está abierto y qué foto le toca (la usan la sala y el marco del lobby), `today-camera.js` lleva la cámara, `today-scene.js` dibuja el marco y el revelado, y `hoy.js` lleva los pasos: cámara, cuenta atrás en el corazón, destello, revelado, título y descripción. La cámara frontal se ve como un espejo, y la foto y su clip quedan igual que se veían, sin voltearse al disparar; con la trasera, todo va al derecho. Para que no puedan salir distintas en ningún teléfono, `today-camera.js` dibuja la cámara en un lienzo y de ese mismo dibujo salen lo que se ve en el marco, la foto y el clip. Si la foto se toma con la cámara del propio iPhone (al elegir foto, «Hacer foto»), llega sin espejo y con el nombre `image.jpg`: `hoy.js` la reconoce por ese nombre y la guarda como se veía al apuntar. Las de la galería no se tocan, y cualquier foto elegida se puede voltear a mano antes de guardarla. La foto se guarda como un recuerdo más, con el nombre `hoy-` y el año, así que sale en el álbum y en el muro; lleva los tres segundos de antes, sin sonido, como las fotos en vivo. Sin cámara o sin permiso se elige una foto del dispositivo. Los navegadores solo dan la cámara en HTTPS o en `localhost`. Si se cierra la sala a mitad del guardado, `heart-rooms.js` la mantiene escondida hasta que termina.
- Para ensayarlo antes del día se abre `aniversario/hoy/#ensayo`: todo funciona igual y no se guarda nada.
- `aniversario/juegos/index.html`, `css/aniversario/juegos.css` y, en `js/aniversario/juegos/`, `juegos.js` y los archivos `game-*.js` forman la sala de juegos: cada juego es una caja de mesa cuya tapa pinta `game-boxes.js`, con las fotos del álbum en los tres juegos planos y con el tablero de `assets/imagenes/juegos/` (840×1050) en los 3D. La tapa ocupa el doble de su sitio y la propia transformación la reduce a la mitad, porque el navegador guarda lo que está girado en 3D al tamaño que tiene sin girar y luego lo estira; por lo mismo no lleva las esquinas redondeadas. `juegos.js` lleva los pasos comunes (elegir caja, opciones, partida, relevo y final) y todos los juegos usan el mismo marcador (`game-score.js`, que guarda en el navegador las victorias de cada juego y las mejores marcas), los mismos corazones al ganar (`game-cheer.js`) y los sonidos de `heart-sound.js`. `game-pad.js` dibuja el control del lobby, que baja al borde de la mesa al entrar y vuelve a su sitio al salir. Los jugadores son siempre los dos de `nombres` en `datos.json`; sin ese archivo se llaman «Rosa» y «Plata». Al tocar el marcador se ve cómo va cada uno en cada juego.
- El rompecabezas va de 12 a 1000 piezas. `puzzle-cut.js` decide las filas y las columnas según la forma de la imagen (si el número exacto dejaría piezas muy largas, salen unas pocas menos y se avisa) y `puzzle-shape.js` recorta cada pieza, distinta en cada partida. `puzzle-paint.js` las dibuja todas de una vez en la tarjeta gráfica, con su relieve, su cartón y su sombra, y solo cuando algo se mueve: mil piezas van tan fluidas como doce. `game-puzzle.js` las reparte, las une y las encaja. A partir de 61 piezas, las sueltas esperan en una caja (`puzzle-box.js`), a la derecha en el PC y abajo en el teléfono, que se desliza, se agranda, separa las de borde y las ordena por color. Se acerca con la rueda, con dos dedos o tocando dos veces la mesa. Admite varios dedos a la vez, para armarlo entre dos, y también el teclado. En «Carrera», hasta 100 piezas, cada quien arma una foto distinta contra el reloj.
- Cada rompecabezas empezado se guarda (`puzzle-keep.js`) con el sitio de cada pieza y el tiempo que lleva. Puede haber varios a medias: salen al elegir la caja, se siguen con un toque y se quitan con dos. Las imágenes ya armadas llevan un check con su mayor número de piezas, en el catálogo y entre las fotos propias. Las posiciones se guardan en proporción al tablero, así que da igual girar el teléfono o cambiar el tamaño de la ventana.
- Además de las fotos del álbum, hay un catálogo (`catalog.js`, los datos, y `catalog-view.js`, la pantalla, con `css/aniversario/catalogo.css`) con imágenes de [Wikimedia Commons](https://commons.wikimedia.org/) por temas, casi todas elegidas entre sus imágenes destacadas. El repositorio solo guarda la lista, en `assets/catalogo/`: un archivo por tema, que se lee al abrirlo, con el nombre de cada imagen, su tamaño, su autor y su licencia. Las imágenes las sirve Wikimedia. El buscador entiende palabras en español, porque primero pregunta a Wikidata qué son, y busca en todo Commons. El autor y la licencia de cada imagen se ven al elegirla y al terminarla. Sin internet, las del catálogo no se pueden abrir y la pantalla lo dice.
- El memorama (`game-cards.js`) empareja dos fotos iguales, o la foto con su título y su fecha, con 6, 8 o 10 parejas: uno contra uno, en equipo o a solas. Elige fotos de días distintos y, si hay menos de doce, completa con las ilustraciones de muestra.
- «Cuatro en línea» (`game-four.js`) se juega uno contra uno, los dos en equipo contra la web o a solas. `four-paint.js` pinta el tablero y las fichas, y una foto queda escondida detrás: al terminar se abre la barra de abajo, las fichas caen y la foto se enciende. La web decide sus jugadas en `four-mind.js`, que corre aparte para no frenar la pantalla y tiene tres niveles.
- Otros ocho juegos son tableros 3D sobre la misma mesa: ajedrez, damas españolas, reversi, mancala, parchís, dominó, batalla naval y «Nuestro camino», una oca con las fotos del álbum, retos y dos besos por persona para librarse de un castigo. `table-play.js` carga solo el que se abre. De cada uno, `rules-*.js` tiene las reglas, sin nada de pantalla, y `play-*.js`, las piezas y las jugadas, con el nombre del juego en inglés: `chess` (ajedrez), `draughts` (damas), `reversi`, `mancala`, `parchis`, `domino`, `fleet` (batalla naval) y `path` («Nuestro camino»). Comparten el escenario y la cámara (`table-stage.js`), las maderas, metales y fotos de la mesa (`table-set.js`), el toque, el arrastre y el teclado (`table-hands.js`) y el dado (`table-dice.js`).
- En el ajedrez, `chess-pieces.js` modela las piezas, blancas y negras, un poco inclinadas hacia el fondo para que desde arriba se reconozca cada una por su cabeza. `chess-marks.js` pinta las casillas de la última jugada, los puntos y aros de adónde se puede ir, el rojo del rey en jaque, la lista para coronar y los sellos del final. Las blancas empiezan y van abajo; los corazones de arriba dicen de quién son. Solo cuando la web lleva las blancas se gira el tablero, para que las negras queden del lado de quien juega. Lo capturado queda al lado, con la ventaja en puntos.
- El Jenga (`play-tower.js`) es una torre de 54 bloques con física propia, sin bibliotecas: `block-physics.js` calcula el peso, los choques y el roce de cada bloque, `tower-props.js` los construye y `rules-tower.js` dice cuáles se pueden sacar y dónde van. Unos salen flojos y otros apretados, y cambian en cada partida. Un cartel arriba, del color de cada quien, dice a quién le toca y qué hacer. Se arrastra un bloque para sacarlo, se arrastra el fondo para girar la torre y se acerca con dos dedos o con la rueda. Pierde quien la tumba; en equipo cuenta la mejor marca, y algunos bloques pueden esconder un reto. Se guarda la posición exacta de cada bloque para seguir otro día. En un teléfono lento la caída va más despacio en lugar de dar tirones.
- El 21 (`play-twentyone.js`) es una mesa de blackjack en la que la web es la banca. Cada quien apuesta tocando sus fichas, en total 100 al empezar, y se juegan 5, 10 o 15 rondas: uno contra uno gana quien termine con más, y en equipo comparten las fichas. `rules-twentyone.js` lleva cuatro barajas, dobles, separaciones, seguro, los pagos y la jugada que conviene, que se enseña si se piden consejos. `card-deck.js` dibuja las 52 cartas, con sus figuras, y `twentyone-props.js` construye la mesa, las fichas, el repartidor y las bandejas. La partida se guarda antes de cada animación, así que cerrar a mitad de una mano no cambia lo que salió.
- El Monopoly (`play-monopoly.js`) se juega uno contra uno, con la web como tercera persona si se quiere, en equipo con el dinero en común o a solas, a 15 o 30 turnos o hasta que alguien quiebre. Antes de empezar, cada quien elige su figura entre nueve, y la web toma una de las que quedan. `rules-monopoly.js` lleva las reglas oficiales: subastas, casas parejas y en número limitado, hipotecas, tratos, cárcel, deudas y quiebra. `monopoly-cells.js` trae las casillas y las 32 cartas, y `monopoly-mind.js` decide qué compra, construye, puja, acepta o propone la web en cada nivel. `monopoly-paint.js` dibuja el tablero, las escrituras y los billetes; `monopoly-props.js` construye los mazos, las casas y la cárcel; `monopoly-tokens.js` modela las figuras, con las formas suaves de `table-cast.js`; `monopoly-case.js` es la vitrina donde se eligen, y `monopoly-sheets.js`, con `monopoly.css`, los papeles donde se compra y se hacen tratos.
- «Descubre al asesino» (`play-culprit.js`) es un caso de lógica: una persona por fila y por columna, una pista de cada quien, y quien quedó a solas con la víctima es culpable. `culprit-scenes.js` trae los doce lugares, con sus zonas y muebles, y `culprit-people.js`, los personajes y los motivos. `rules-culprit.js` inventa cada caso en segundo plano, en cuatro tamaños, y solo acepta los que tienen una única solución que se alcanza razonando, sin adivinar; con el mismo razonamiento explica la siguiente jugada al pedir una pista. `culprit-clues.js` redacta las pistas. El modelado se arma con piezas pequeñas: `culprit-parts.js` da las formas, las texturas de madera, tela o mármol y une todo por partes para no trabar la página, con menos detalle en pantallas chicas; `culprit-trinkets.js` hace los adornos (tazas, libros, flores), `culprit-indoor.js` y `culprit-outdoor.js`, los muebles y lo de afuera, y `culprit-house.js`, las paredes y lo que hay por el piso. `culprit-heads.js` y `culprit-wardrobe.js` hacen caras, peinados y ropa; `culprit-dolls.js` arma con ellos a cada personaje, de pie o sentado, y le saca su retrato. `culprit-props.js` coloca cada cosa en el plano; `culprit-paint.js` pinta los pisos, los letreros y las marcas, y `culprit-sheet.js`, con `asesino.css`, el expediente. En equipo o a solas cuenta el mejor tiempo sin pistas ni errores; uno contra uno se gana por puntos.
- El tablero está quieto: no sigue ni al ratón ni al giro del teléfono. `sharpness.js` decide la nitidez de todos los juegos: la mesa se dibuja con más puntos de los que tiene la pantalla, para que los bordes salgan lisos, y las texturas pintadas son más finas en pantallas grandes. Si el equipo no da abasto, `table-stage.js` baja esa nitidez por pasos, como mucho hasta la densidad de la pantalla (2 en los teléfonos que tienen más).
- El escenario 3D solo se dibuja mientras algo se mueve (en la batalla naval, el agua, y en «Nuestro camino», el corazón de la meta, lo hacen siempre), y al salir libera su memoria. Si el teléfono descarta los gráficos, por ejemplo al cambiar de aplicación, el tablero se vuelve a pintar solo. Si el navegador no tiene WebGL 2, en el estante quedan el memorama y «Cuatro en línea». En ajedrez, damas, reversi y mancala la web piensa en `mind.js`, fuera de la página; `mind-search.js` es la búsqueda que comparten.
- Para que nada se detenga al abrirse, cada pantalla se prepara antes y sin que se vea. `formulario.js` pinta dos fotos del muro al cargar la página, y el saludo, mientras se escribe la contraseña. En la sala, las tapas y el control se montan por partes. Al elegir un tablero, `table-play.js` lo monta en seco mientras se decide el modo: hace una por una las piezas que cada `play-*.js` enumera en `pieces`, y `table-stage.js` guarda esas piezas y lo pintado para la partida. Al volver al lobby se suelta todo.
- Las reglas son las de siempre, con sus tablas: en ajedrez, por ahogado, por repetición, a las cincuenta jugadas o cuando ya no se puede dar mate; en damas, por repetición, a las cuarenta jugadas de damas sin comer o si tres damas no vencen a una en trece. En el parchís por equipos, quien termina primero mueve las fichas de su pareja.
- Las partidas a medias de todos los juegos, menos la «Carrera» del rompecabezas, las guarda `kept-games.js`, y su caja lo avisa. Cada jugada queda al momento en el navegador; a Cloudinary sube a los pocos segundos de empezar, cada dos minutos y al salir, así que se puede empezar en el teléfono y seguir en el PC. Si los dos dispositivos cambiaron la misma partida, vale la última jugada. Lo que se termina o se quita en uno desaparece del otro, y sin conexión queda pendiente hasta que vuelva. El marcador y las mejores marcas no salen del navegador. En dominó y batalla naval lo secreto se tapa al pasar el turno, y una carta pregunta quién mira.
- En «Nuestro camino», `path-dares.js` trae veinte retos y `path-props.js` los edificios de las casillas especiales. En la batalla naval, `fleet-ships.js` construye los cinco barcos.
- Desde el lobby, el sobre, el álbum, el marco o el control crecen hasta quedar justo en el sitio del de su sección: `heart-rooms.js` la abre en un marco encima de esa página y cambia la dirección, de modo que al volver la canción sigue sin esperar un toque. El álbum cierra antes sus tapas. Si la sección se abre por su dirección o se recarga, `doorstep.js` la lleva a ese mismo marco, con el lobby debajo. `aniversario/#dentro` no pide abrir el candado otra vez mientras dure la sesión.

Los casos se redactaron a partir de ambos CV y del [perfil de GitHub](https://github.com/samuelpicado). El índice enlaza al código cuando se pudo verificar que el repositorio es público. La investigación y el crédito del diseño académico original están en [docs/investigacion-academica.md](docs/investigacion-academica.md).
