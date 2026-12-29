/** Lo que depende del teléfono: pantalla encendida, sonido y movimiento. */
let lock: WakeLockSentinel | null = null;

export async function keepAwake(): Promise<boolean> {
  if (!('wakeLock' in navigator)) return false;
  try {
    if (!lock || lock.released) lock = await navigator.wakeLock.request('screen');
    return true;
  } catch {
    return false;
  }
}

let audio: AudioContext | null = null;

export function unlockAudio(): void {
  // En iOS, "playback" hace que suene aunque el teléfono esté en silencio.
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'playback';
  audio ??= new AudioContext();
  void audio.resume();
}

export function beep(notes: number[]): void {
  if (!audio) return;
  void audio.resume();
  notes.forEach((freq, i) => {
    const at = audio!.currentTime + i * 0.14;
    const osc = audio!.createOscillator();
    const gain = audio!.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.18, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.13);
    osc.connect(gain).connect(audio!.destination);
    osc.start(at);
    osc.stop(at + 0.14);
  });
}

/** Debe llamarse desde un toque: iOS pide permiso para el acelerómetro. */
export async function onShake(callback: () => void): Promise<void> {
  const motion = window.DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
  if (!motion) return;
  try {
    if (motion.requestPermission && (await motion.requestPermission()) !== 'granted') return;
  } catch {
    return;
  }
  window.addEventListener('devicemotion', (e) => {
    const a = e.acceleration;
    if (a && Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0) > 14) callback();
  });
}

/** Voz del sistema en español. Las frases se encolan; `hush` las corta. */
export function speak(text: string): void {
  if (!('speechSynthesis' in window) || !text) return;
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.startsWith('es'));
  const voice = ['es-CO', 'es-US', 'es-MX'].map((lang) => voices.find((v) => v.lang.replace('_', '-') === lang)).find(Boolean) ?? voices[0];
  const line = new SpeechSynthesisUtterance(text);
  line.lang = voice?.lang ?? 'es-US';
  if (voice) line.voice = voice;
  line.pitch = 1.4; // un poco más agudo, para que suene a robot
  line.rate = 1.02;
  speechSynthesis.speak(line);
}

export function hush(): void {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}
