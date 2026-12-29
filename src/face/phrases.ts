export const PHRASES = {
  hello: ['Hola. ¿Qué estudiamos hoy?', 'Aquí estoy. Cuando quieras.', 'Un bloque a la vez.'],
  focus: ['Modo concentración.', 'Teléfono quieto, cabeza puesta.', 'Yo cuido el tiempo.'],
  break: ['¡Bloque completo! Descansa.', 'Bien hecho. Levántate un momento.'],
  back: ['Descanso terminado. ¿Otro bloque?'],
  stretch: ['Hora de enderezarse.'],
  done: ['Tu espalda te lo agradece.', '¡Eso!'],
  solved: ['¡Bien!', '¡Eso!', 'Buena jugada.'],
  dizzy: ['¡Ey, me mareo!', 'Todo me da vueltas…'],
};

export const phrase = (key: keyof typeof PHRASES): string => {
  const list = PHRASES[key];
  return list[Math.floor(Math.random() * list.length)];
};
