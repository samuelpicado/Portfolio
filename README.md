# Samuel Picado · Portfolio

Portfolio de Samuel Alonso Picado Marín, estudiante de Ingeniería en Sistemas de Información en la Universidad Nacional de Costa Rica. Un mapa agrupa mis proyectos web y de escritorio por el tipo de problema que resuelven y lleva a un recorrido por los casos y mis aportes.

## Estructura

- `portfolio/` contiene el portafolio completo y la pantalla de bienvenida ampliada: un corazón de LEDs rosado claro con luz volumétrica en forma de corazón, en la esquina superior derecha, abre un túnel en forma de corazón y lleva a `portfolio/formulario.html`, una pantalla de acceso con el título «Tercer Aniversario», un candado 3D en forma de corazón, un formulario de usuario y contraseña y la pantalla que se abre desde el corazón al entrar.
- `index.html` en la raíz redirige a `portfolio/` para no romper la publicación de GitHub Pages.

## Vista local

Ejecuta un servidor HTTP desde la raíz para que el navegador pueda cargar los módulos de JavaScript.

```bash
python3 -m http.server 4173
```

Abre <http://localhost:4173/> (redirige a `portfolio/`) o directamente <http://localhost:4173/portfolio/>. El sitio no necesita instalación, compilación ni recursos de terceros durante la visita. Los textos, los casos y los enlaces de contacto también funcionan sin JavaScript.

El formulario de `portfolio/formulario.html` es una entrada lúdica del lado del cliente, sin backend. Para exigir un usuario y una contraseña concretos, define `ACCESS` en `portfolio/formulario.js` (por ejemplo, `{ username: 'tu-usuario', password: 'tu-contraseña' }`); si queda en `null`, acepta cualquier usuario de al menos 2 caracteres y contraseña de al menos 4.

## Publicación

[GitHub Pages](https://samuelpicado.github.io/Portfolio/) sirve la raíz de la rama `main`. Los recursos usan rutas relativas al sitio del repositorio.

La portada toma como referencia la jerarquía de [Daniel Ingrassia](https://ingrassiadaniel.it/). El recorrido vertical y la transición de tema se inspiran en [Eugene Tykva](https://eugenetkv.com/). Para el panel lateral, [Liquid Glass React](https://github.com/rdev/liquid-glass-react) sirvió de referencia para las capas de vidrio y el brillo del canto. La secuencia de Mahjong usa [Anime.js](https://animejs.com/) desde el módulo local `assets/animation.js`. El candado 3D de la pantalla de acceso usa [Three.js](https://threejs.org/) desde el módulo local `assets/three.module.min.js`. Las licencias de las bibliotecas y de las fuentes incluidas (Bricolage, Archivo Black, Instrument Serif e IBM Plex Mono) están junto a cada archivo.

## Contenido

- `portfolio/index.html` contiene el mapa, los casos, el catálogo completo, el perfil y el contacto. Cada caso destacado tiene un enlace directo.
- `portfolio/opening.css` y `portfolio/signal.js` presentan el campo de señales, sus partículas y la estela del puntero. `portfolio/navigation.css` y `portfolio/navigation.js` controlan el vidrio del panel lateral y su indicador de sección.
- `portfolio/styles.css` contiene los temas, la perspectiva del carrusel y el fondo que atraviesa la galería.
- `portfolio/case-art.css` presenta los esquemas de los casos y sus secuencias breves de entrada.
- `portfolio/portfolio.js` enlaza los extremos del carrusel en ambos sentidos con desplazamiento nativo, sincroniza el mapa con el caso visible, guarda el tema y añade la secuencia de Mahjong y la copia del correo. Sin JavaScript los casos quedan disponibles como lista.
- `portfolio/assets/mahjong.webp` es la captura original de una partida local con dos jugadores ficticios. La secuencia de tres pasos explica el mecanismo de sincronización.
- En `portfolio/`, `welcome-heart.js`, `heart-shape.js`, `heart-light.js`, `heart-tunnel.js` y `heart-flight.js` dibujan el corazón LED de la bienvenida, el túnel y su vuelo. La pantalla de acceso se carga dentro de la bienvenida y el túnel la abre sin cambiar de página; solo se actualiza la dirección. El vuelo es reversible, y `heart-return.js` conecta ambas pantallas y cubre la vuelta cuando `formulario.html` se abre directamente. `heart-sound.js` genera en el momento, sin archivos de audio, los sonidos del túnel y del acceso: latidos, metal del candado y una caja de música para los corazones. Solo suenan tras un toque o una tecla y siguen los tiempos de cada animación.
- `portfolio/formulario.html`, `formulario.css`, `formulario.js`, `heart-lock.js`, `heart-paint.js`, `heart-tilt.js`, `heart-gloss.js` y `heart-reveal.js` forman la pantalla de acceso, que cabe en la ventana sin scroll. `heart-lock.js` construye el candado 3D (corazón rosa, arco cromado, ojo de cerradura con profundidad real, corazón pequeño y destellos), que sigue al puntero y se balancea; en el móvil, `heart-tilt.js` lo hace girar con el giroscopio, que los navegadores solo ofrecen en `localhost` o con HTTPS; `heart-paint.js` dibuja sus reflejos. El formulario usa los mismos materiales (campos de tubo cromado y botón de esmalte con ojo de cerradura, cuyos reflejos calcula `heart-gloss.js` según el giro del candado), escribe la contraseña con corazones mediante la fuente propia `assets/heart-dots.woff` y valida usuario y contraseña del lado del cliente. Al entrar, el arco salta, el corazón se abre como un relicario y `heart-reveal.js` hace crecer desde su interior la pantalla siguiente, con un borde de corazones que se sueltan, suben y se desvanecen.

Los casos se redactaron a partir de ambos CV y del [perfil de GitHub](https://github.com/samuelpicado). El índice enlaza al código cuando se pudo verificar que el repositorio es público. La investigación y el crédito del diseño académico original se conservan abajo.

<details>
<summary>Original coursework research (Spanish)</summary>

# Ofertas de Trabajo:

# Primer oferta de trabajo:
https://www.linkedin.com/jobs/view/4376783134/
#1 Nombre del puesto

Mobile Application Developer

#2 Tecnologías requeridas

React Native

JavaScript

TypeScript

Swift

Objective-C

Kotlin

Java

Xcode

Android Studio

Gradle

Fastlane

CI/CD para aplicaciones móviles

Integración de SDKs nativos (pagos, mapas, autenticación, media)

Librerías nativas de terceros

APIs móviles

#3 Habilidades técnicas (Hard Skills)

Desarrollo de aplicaciones móviles en producción con React Native

Integración de código nativo iOS y Android

Creación de módulos nativos personalizados

Optimización de rendimiento, memoria y renderizado

Gestión del ciclo de vida de aplicaciones móviles

Manejo de tareas en segundo plano

Integración de SDKs nativos complejos

Soporte y gestión de pipelines de build y release

Debugging en entornos de producción

Conocimiento profundo de restricciones de rendimiento móvil

Experiencia con herramientas de monitoreo y crash reporting

Conocimientos de buenas prácticas de seguridad móvil

Nivel de inglés mínimo B2

#4 Habilidades blandas (Soft Skills)

Capacidad para participar en decisiones de arquitectura

Planificación técnica

Trabajo autónomo (modalidad contractor y remoto)

Resolución de problemas en producción

Comunicación efectiva en inglés

Adaptabilidad para trabajar con múltiples tecnologías

#5 Responsabilidades principales

Diseñar, construir y mantener aplicaciones móviles con React Native

Integrar código nativo en iOS y Android

Implementar funcionalidades móviles complejas

Optimizar rendimiento y estabilidad multiplataforma

Gestionar el ciclo de vida de la app y capacidades del dispositivo

Integrar librerías nativas y APIs externas

Apoyar procesos de build y release

Participar en decisiones arquitectónicas

Resolver errores en producción

# Segunda oferta de trabajo:
https://www.linkedin.com/jobs/view/4371308655
#1 Nombre del puesto

AI Engineer – Immediate Joiner (ASAP Start)
(Contrato de 1 año – remoto)

#2 Tecnologías requeridas

No se mencionan tecnologías específicas por nombre (como Python, TensorFlow, etc.), pero sí áreas tecnológicas claras:

Automatización para workflows de AI/ML

Model validation

AI agents

Continuous Integration (CI)

Frameworks de automatización

Herramientas de testing para AI

Plataformas con modelos de inteligencia artificial

Testing funcional, de integración y end-to-end

#3 Habilidades técnicas (Hard Skills)

Diseño y mantenimiento de frameworks de automatización para AI/ML

Automatización de evaluación de modelos y pipelines

Validación de rendimiento, precisión y drift de modelos de AI

Testing funcional, integración y end-to-end en sistemas con AI

Automatización de ejecución de pruebas y generación de reportes

Integración de agentes de AI en procesos de Quality Engineering (QE)

Evaluación de herramientas y frameworks de testing AI

Conocimiento en flujos de datos y validación de datasets

Familiaridad con estrategias de automatización en entornos CI

#4 Habilidades blandas (Soft Skills)

Trabajo colaborativo con equipos de Quality Engineering y liderazgo

Capacidad de investigación y evaluación tecnológica

Proactividad para proponer mejoras

Pensamiento analítico aplicado a calidad y confiabilidad

Adaptabilidad a entornos AI en expansión

Orientación a mejora continua

#5 Responsabilidades principales

Construir y mantener frameworks de automatización para AI/ML

Automatizar evaluación de outputs de modelos y pipelines

Integrar agentes de AI en procesos de Quality Engineering

Mejorar automatización en ejecución de pruebas y CI

Validar rendimiento y confiabilidad de modelos AI

Ejecutar pruebas funcionales, integración y end-to-end

Colaborar con QE engineers y liderazgo

Investigar y recomendar nuevas herramientas de testing AI

# Tercera oferta de trabajo
https://www.linkedin.com/jobs/view/4379948017
#1 Nombre del puesto

AWS Data Engineer

#2 Tecnologías requeridas

AWS

AWS Lambda

AWS Glue

SQL

Python

Data pipelines en la nube

Workflows de datos

#3 Habilidades técnicas (Hard Skills)

Diseño y desarrollo de data pipelines en AWS

Optimización de flujos de trabajo de datos en la nube

Escritura y mantenimiento de consultas SQL complejas

Extracción y transformación de datos (ETL)

Desarrollo de scripts y automatización en Python

Uso de servicios AWS como Lambda y Glue

Gestión de disponibilidad y calidad de datos

#4 Habilidades blandas (Soft Skills)

Capacidad para trabajar de forma independiente

Trabajo en equipo en entornos colaborativos

Comunicación con equipos multifuncionales

Orientación a la precisión y calidad de datos

Adaptabilidad a entornos cloud dinámicos

Mentalidad de aprendizaje continuo

#5 Responsabilidades principales

Diseñar, desarrollar y optimizar pipelines de datos en AWS

Escribir y mantener consultas SQL complejas

Automatizar procesos mediante Python

Colaborar con equipos para asegurar disponibilidad y exactitud de datos

Apoyar proyectos que utilicen servicios AWS como Lambda y Glue

# Cuarta oferta de trabajo
https://www.linkedin.com/jobs/view/4379910571
#1 Nombre del puesto

Software Engineer (Java)

#2 Tecnologías requeridas

Sistemas avanzados de AI

PowerPoint

Excel

Documentación estructurada

Herramientas de colaboración remota

Modelos analíticos y frameworks de consultoría

(No se mencionan tecnologías específicas de desarrollo en Java dentro de la descripción.)

#3 Habilidades técnicas (Hard Skills)

Descomposición estructurada de workflows de consultoría

Creación de task specifications y evaluation rubrics

Revisión y benchmarking de outputs generados por AI

Análisis de mercado (market sizing)

Análisis financiero y operativo

Investigación cualitativa

Identificación de fallas lógicas y debilidades en razonamiento

Síntesis ejecutiva de alto nivel

Creación de issue trees y modelos analíticos

Manejo avanzado de PowerPoint y Excel

Experiencia en consultoría estratégica (mínimo 2 años)

#4 Habilidades blandas (Soft Skills)

Pensamiento estructurado

Resolución de problemas basada en hipótesis

Trabajo autónomo

Gestión del tiempo en entorno remoto

Comunicación escrita excelente

Colaboración asincrónica

Atención al detalle

Orientación a calidad y estándares definidos

#5 Responsabilidades principales

Traducir workflows de consultoría en tareas estructuradas para sistemas AI

Revisar y evaluar outputs generados por AI

Crear ejemplos de referencia con estándares profesionales

Detectar fallas lógicas y documentar patrones de error

Colaborar con investigadores y otros contribuyentes

Entregar productos bajo estándares de calidad definidos

# Quinta oferta de trabajo
https://www.linkedin.com/jobs/view/4379710287
#1 Nombre del puesto

Machine Learning Engineer

#2 Tecnologías requeridas

Python

PyTorch

TensorFlow

MLOps

Pipelines de experimentación

Model deployment

Model monitoring

Data preprocessing

Feature engineering

Infraestructura escalable de Machine Learning

#3 Habilidades técnicas (Hard Skills)

Desarrollo y optimización de modelos de Machine Learning

Implementación de modelos en entornos productivos

Monitoreo y mantenimiento de modelos

Diseño de workflows MLOps

Preprocesamiento de datos

Ingeniería de características (feature engineering)

Construcción de pipelines de experimentación

Manejo avanzado de Python para ML

Trabajo con frameworks como PyTorch o TensorFlow

#4 Habilidades blandas (Soft Skills)

Comunicación escrita y verbal efectiva

Trabajo autónomo en entorno remoto

Gestión de tiempo y entregables

Adaptabilidad a distintos proyectos

Capacidad de colaborar con equipos distribuidos

#5 Responsabilidades principales

Desarrollar y optimizar modelos de Machine Learning

Implementar y desplegar modelos en entornos reales

Diseñar y mantener infraestructura ML escalable

Monitorear rendimiento y comportamiento de modelos

Trabajar en pipelines de experimentación y mejora continua

Colaborar con organizaciones mediante modalidad contractor

# Patrones comunes identificados

Del análisis de las cinco ofertas se identifican los siguientes patrones:

Fuerte enfoque en Inteligencia Artificial, Machine Learning y automatización.

Uso frecuente de Python y frameworks de ML (PyTorch, TensorFlow).

Importancia de infraestructura en la nube (especialmente AWS) y procesos de despliegue.

Relevancia de testing, validación, optimización y rendimiento.

Modalidad remota y contratación como independiente.

Alta valoración del trabajo autónomo y la comunicación efectiva en entornos distribuidos.

# Perfil profesional objetivo

Ingeniero de Sistemas especializado en Inteligencia Artificial y Machine Learning, con enfoque en desarrollo, automatización y despliegue de modelos en entornos cloud. Interesado en participar en proyectos remotos donde se integren programación, infraestructura y calidad para construir sistemas inteligentes robustos y escalables.

# Justificación del enfoque del sitio web

El sitio web fue desarrollado como una plataforma de postulación profesional orientada a posiciones en AI Engineering y Machine Learning. Su contenido destaca:

Proyectos relacionados con automatización y modelos de ML.

Uso de Python y herramientas de infraestructura en la nube.

Enfoque en calidad, validación y optimización de sistemas.

Este enfoque responde directamente a las tendencias actuales del mercado laboral tecnológico, caracterizadas por la alta demanda de perfiles especializados en AI, cloud y trabajo remoto.

# Diferenciadores clave

Integración de desarrollo de software, Machine Learning y aseguramiento de calidad en un mismo perfil técnico.

Enfoque en automatización, despliegue y escalabilidad, más allá del desarrollo teórico de modelos.

# Diseño hecho en Figma
 https://www.figma.com/make/WEBg3CYPDoMJ56FU6m33SB/Implementar-instrucciones-del-archivo?p=f&t=bP6UCjbnzHARlRZ3-0
</details>
