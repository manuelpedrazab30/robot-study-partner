import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-600.css';
import '@fontsource/vt323/latin-400.css';
import './style.css';
import { EXERCISES, POSTURE_CHECK } from './body/exercises';
import { complete, isDue, rollDay, schedule, SNOOZE_MIN, type Reminder } from './body/reminders';
import { createChess } from './chess/view';
import { createFace } from './face/face';
import { phrase } from './face/phrases';
import { beep, hush, keepAwake, onShake, speak, unlockAudio } from './platform';
import { dayKey, load, save } from './store';
import { drawHourglass } from './timer/hourglass';
import * as T from './timer/timer';

const PRESETS: T.Preset[] = [{ focusMin: 25, breakMin: 5 }, { focusMin: 45, breakMin: 10 }];
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;

const settings = load('settings', { every: 20, sound: true, voice: true, night: true, preset: 0 });
let timer = load<T.TimerState>('timer', T.idle);
let reminder = load<Reminder>('reminder', { nextAt: 0, day: '', done: 0, index: 0 });
let lastTouch = Date.now();
let awake = false;

const face = createFace($('eyes'));
const chess = createChess(() => { sound([660, 880]); voice(phrase('solved')); }, () => show('home'));
const sound = (notes: number[]) => settings.sound && beep(notes);
const say = (text: string) => ($('say').textContent = text);
const voice = (text: string) => settings.voice && speak(text);
/** Escribe la frase y la dice en voz alta. */
const tell = (text: string) => { say(text); voice(text); };

function show(screen: 'home' | 'chess') {
  $('home').hidden = screen !== 'home';
  $('chess').hidden = screen !== 'chess';
}

const setTimer = (next: T.TimerState) => { timer = next; save('timer', timer); render(); };
const setReminder = (next: Reminder) => { reminder = next; save('reminder', reminder); };
const restartReminder = () =>
  setReminder(settings.every ? schedule(reminder, settings.every, Date.now()) : { ...reminder, nextAt: 0 });

function openCard() {
  const ex = EXERCISES[reminder.index % EXERCISES.length];
  setReminder(rollDay(reminder, dayKey(Date.now())));
  $('ex-count').textContent = `${reminder.done} hechos hoy`;
  $('ex-name').textContent = ex.name;
  $('ex-short').textContent = ex.short;
  $('ex-reps').textContent = ex.reps;
  $('ex-how').replaceChildren(...ex.how.map((step) => Object.assign(document.createElement('li'), { textContent: step })));
  $('ex-how').hidden = true;
  $('menu').hidden = true;
  $('card').hidden = false;
  voice(`${ex.name}. ${ex.short}`);
}

const isNight = (d: Date) => d.getHours() >= 22 || d.getHours() < 7;

function render() {
  const now = Date.now();
  const date = new Date(now);
  const { state, finished } = T.tick(timer, PRESETS[settings.preset], now);
  if (finished) {
    timer = state;
    save('timer', timer);
    if (finished === 'focus') flip();
    sound(finished === 'focus' ? [523, 659, 784] : [784, 523]);
    face.flash('happy', 4000);
    tell(phrase(finished === 'focus' ? 'break' : 'back'));
    if (finished === 'focus') openCard();
  }

  $('clock').textContent = date.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
  const done = reminder.day === dayKey(now) ? reminder.done : 0;
  $('today').textContent = done ? `${done} estiramientos hoy` : '';

  const active = timer.status !== 'idle';
  const left = T.remaining(timer, now);
  $('time').textContent = active ? T.format(left) : '';
  $('face').classList.toggle('timing', active);
  $('hourglass').toggleAttribute('hidden', !active);
  paintHourglass();
  $('timer-idle').hidden = active;
  $('timer-active').hidden = !active;
  $('pause').textContent = timer.status === 'paused' ? 'Seguir' : 'Pausar';

  const night = settings.night && isNight(date);
  document.body.classList.toggle('night', night);
  const asleep = night && !active && now - lastTouch > 15 * 60_000;

  if (isDue(reminder, now) && !asleep && $('card').hidden && $('boot').hidden) {
    sound([880, 880, 1175]);
    tell(phrase('stretch'));
    openCard();
  }

  face.mood(!$('card').hidden ? 'stretch' : asleep ? 'sleep' : timer.status === 'running' && timer.phase === 'focus' ? 'focus' : 'awake');
  // Mueve un poco la pantalla cada minuto para no marcar el OLED.
  const m = date.getMinutes();
  $('home').style.transform = `translate(${(m % 5) - 2}px, ${(m % 3) - 1}px)`;
}

let frame = 0;
function paintHourglass() {
  if (timer.status === 'idle') return;
  const progress = 1 - T.remaining(timer, Date.now()) / timer.totalMs;
  drawHourglass($<HTMLCanvasElement>('hourglass'), progress, frame, timer.status === 'running');
}
/** Da la vuelta al reloj al empezar cada bloque. */
function flip() {
  const el = $('hourglass');
  el.classList.remove('flip');
  void el.offsetWidth;
  el.classList.add('flip');
}

const actions: Record<string, (el: HTMLElement) => void> = {
  wake() {
    unlockAudio();
    $('boot').hidden = true;
    void keepAwake().then((ok) => {
      awake = ok;
      $('wake-note').textContent = ok ? '' : 'Este navegador no deja mantener la pantalla encendida.';
    });
    void onShake(() => { face.flash('dizzy'); tell(phrase('dizzy')); });
    restartReminder();
    tell(phrase('hello'));
    sound([523, 784]);
  },
  focus(el) {
    settings.preset = Number(el.dataset.preset);
    save('settings', settings);
    $('menu').hidden = true;
    setTimer(T.start('focus', PRESETS[settings.preset], Date.now()));
    flip();
    hush();
    tell(phrase('focus'));
  },
  pause() {
    setTimer(timer.status === 'paused' ? T.resume(timer, Date.now()) : T.pause(timer, Date.now()));
    $('menu').hidden = true;
  },
  stop() { hush(); $('menu').hidden = true; setTimer(T.idle); say(''); },
  stretch: openCard,
  chess() { $('menu').hidden = true; show('chess'); void chess.open(); },
  settings() { $('menu').hidden = true; $('settings').hidden = false; },
  'close-settings'() { $('settings').hidden = true; },
  close() { $('menu').hidden = true; },
  how() { $('ex-how').hidden = !$('ex-how').hidden; },
  done() {
    setReminder(complete(reminder, settings.every, Date.now(), dayKey(Date.now())));
    if (!settings.every) setReminder({ ...reminder, nextAt: 0 });
    $('card').hidden = true;
    face.flash('happy');
    hush();
    tell(phrase('done'));
    sound([784, 1047]);
  },
  snooze() { hush(); setReminder(schedule(reminder, SNOOZE_MIN, Date.now())); $('card').hidden = true; say(''); },
};

document.addEventListener('click', (e) => {
  lastTouch = Date.now();
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-action]');
  if (el) actions[el.dataset.action!]?.(el);
  render();
});
$('face').addEventListener('click', () => { $('menu').hidden = false; });

const form = $<HTMLFormElement>('settings');
const field = <E extends Element>(name: string) => form.elements.namedItem(name) as unknown as E;
field<HTMLSelectElement>('every').value = String(settings.every);
field<HTMLInputElement>('sound').checked = settings.sound;
field<HTMLInputElement>('voice').checked = settings.voice;
field<HTMLInputElement>('night').checked = settings.night;
$('posture').textContent = `Revisa tu postura: ${POSTURE_CHECK.join(' · ')}.`;
form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('change', () => {
  settings.every = Number(field<HTMLSelectElement>('every').value);
  settings.sound = field<HTMLInputElement>('sound').checked;
  settings.voice = field<HTMLInputElement>('voice').checked;
  if (!settings.voice) hush();
  settings.night = field<HTMLInputElement>('night').checked;
  save('settings', settings);
  restartReminder();
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    if (awake) void keepAwake();
    render();
  }
});
setInterval(render, 500);
setInterval(() => { frame++; paintHourglass(); }, 160);
render();

if (import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.register('./sw.js');
