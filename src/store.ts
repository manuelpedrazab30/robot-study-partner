export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem('robot.' + key);
    if (raw === null) return fallback;
    const value = JSON.parse(raw);
    return fallback && typeof fallback === 'object' && !Array.isArray(fallback) ? { ...fallback, ...value } : value;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown): void {
  try {
    localStorage.setItem('robot.' + key, JSON.stringify(value));
  } catch {
    // Sin espacio o modo privado: la app sigue funcionando sin guardar.
  }
}

export const dayKey = (now: number): string => {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
