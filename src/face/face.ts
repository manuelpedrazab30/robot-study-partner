export type Mood = 'awake' | 'focus' | 'happy' | 'sleep' | 'stretch' | 'dizzy';

export function createFace(el: HTMLElement) {
  let base: Mood = 'awake';
  let flashing = 0;
  const set = (mood: Mood) => (el.dataset.mood = mood);

  const blink = () => {
    if (el.dataset.mood === 'awake' || el.dataset.mood === 'focus') {
      el.classList.add('blink');
      setTimeout(() => el.classList.remove('blink'), 130);
    }
    setTimeout(blink, 2500 + Math.random() * 3500);
  };
  const look = () => {
    const calm = el.dataset.mood !== 'awake' || Math.random() < 0.4;
    el.style.setProperty('--look-x', calm ? '0px' : `${(Math.random() - 0.5) * 70}px`);
    el.style.setProperty('--look-y', calm ? '0px' : `${(Math.random() - 0.5) * 30}px`);
    setTimeout(look, 1800 + Math.random() * 3000);
  };
  blink();
  look();

  return {
    /** Estado de fondo; no interrumpe una reacción en curso. */
    mood(mood: Mood) {
      base = mood;
      if (!flashing) set(base);
    },
    /** Reacción corta que vuelve al estado de fondo. */
    flash(mood: Mood, ms = 2500) {
      clearTimeout(flashing);
      set(mood);
      flashing = window.setTimeout(() => {
        flashing = 0;
        set(base);
      }, ms);
    },
  };
}
