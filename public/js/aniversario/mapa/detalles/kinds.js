export const KINDS = {
  chat: {
    name: 'Chat',
    about: 'Los mensajes llegan uno por uno, como la primera vez.',
    call: 'Abrir el chat',
    icon: 'M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4V16A2.5 2.5 0 0 1 4 13.5zM8 8.5h8M8 11.8h5',
    isReady: ({ lines }) => Boolean(lines?.length),
  },
  velas: {
    name: 'Velas',
    about: 'Un pastel con velas que se encienden y se soplan. El humo deja ver un deseo.',
    call: 'Encender las velas',
    icon: 'M4.5 20v-6.5h15V20zM4.5 16.5c2.5 2 5 2 7.5 0s5 0 7.5 0M12 13.5V9M12 6.5c-1.5-1.2-1-2.7 0-4 1 1.3 1.5 2.8 0 4Z',
    isReady: ({ text }) => Boolean(text),
  },
  boleto: {
    name: 'Boleto',
    about: 'Se rasga por la línea de puntos y guarda un mensaje detrás.',
    call: 'Rasgar el boleto',
    icon: 'M3.5 7h17v3.2a1.9 1.9 0 0 0 0 3.6V17h-17v-3.2a1.9 1.9 0 0 0 0-3.6zM14.5 7v2M14.5 11v2M14.5 15v2',
    isReady: ({ name }) => Boolean(name),
  },
  rasca: {
    name: 'Rasca y descubre',
    about: 'Una lámina dorada que se raspa con el dedo hasta leer lo que esconde.',
    call: 'Raspar la lámina',
    icon: 'M4 5.5h16v13H4zM7.5 15.5l3-7M11 15.5l3-7M14.5 15.5l2-4.5',
    isReady: ({ text }) => Boolean(text),
  },
  nota: {
    name: 'Nota doblada',
    about: 'Un papel doblado en cuatro que se abre toque a toque.',
    call: 'Desdoblar la nota',
    icon: 'M5 4h14v16H5zM5 12h14M12 4v16M8 7.5h1.5M8 15.5h1.5',
    isReady: ({ text }) => Boolean(text),
  },
  postal: {
    name: 'Postal',
    about: 'Una postal con su estampilla. Se le da la vuelta para leerla.',
    call: 'Voltear la postal',
    icon: 'M3.5 5.5h17v13h-17zM12.5 8.5v7M15 14h3M15 11.8h3M16 7.5h2.5V10H16zM6 9h4M6 11.8h4',
    isReady: ({ text }) => Boolean(text),
  },
  estrellas: {
    name: 'Estrellas',
    about: 'Se unen las estrellas con el dedo y la constelación deja ver un texto.',
    call: 'Unir las estrellas',
    icon: 'M5 8.5 12 5l6.5 5-3 8.5H8zM5 6.7v3.6M3.2 8.5h3.6M18.5 8.2v3.6M16.7 10h3.6',
    isReady: ({ text }) => Boolean(text),
  },
  candado: {
    name: 'Candado con fecha',
    about: 'Se abre poniendo el día, el mes y el año de este momento.',
    call: '¿Te acuerdas de la fecha?',
    icon: 'M6 10.5h12V20H6zM8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3M12 14v2.5',
    isReady: ({ text }, { date, loose }) => Boolean(text && date && !loose),
  },
};

export const icon = (line) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${line}"/></svg>`;
export const isReady = (moment) => Boolean(moment.detail && KINDS[moment.detail.kind]?.isReady(moment.detail, moment));
