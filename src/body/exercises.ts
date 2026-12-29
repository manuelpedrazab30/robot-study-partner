export interface Exercise { name: string; short: string; reps: string; seconds: number; how: string[] }

export const EXERCISES: Exercise[] = [
  {
    name: 'Mentón atrás', short: 'Lleva la cabeza hacia atrás, como haciendo papada.', reps: '10 lentas', seconds: 60,
    how: ['Mira al frente, hombros sueltos.', 'Desliza la cabeza hacia atrás sin bajar la mirada.', 'Sostén 3 segundos y suelta.'],
  },
  {
    name: 'Abre el pecho', short: 'Junta las omóplatos y abre los brazos.', reps: '5 de 10 segundos', seconds: 60,
    how: ['Párate o siéntate en el borde de la silla.', 'Entrelaza las manos detrás de la espalda o abre los brazos.', 'Sube el pecho y respira sin arquear la zona lumbar.'],
  },
  {
    name: 'Mira lejos (20-20-20)', short: 'Mira algo a 6 metros durante 20 segundos.', reps: '20 segundos', seconds: 20,
    how: ['Busca un punto lejano o una ventana.', 'Parpadea varias veces.', 'Afloja la frente y la mandíbula.'],
  },
  {
    name: 'Muñecas', short: 'Estira los antebrazos hacia arriba y hacia abajo.', reps: '2 por lado', seconds: 60,
    how: ['Extiende un brazo al frente.', 'Con la otra mano lleva los dedos hacia ti, 15 segundos.', 'Repite con la palma hacia abajo.'],
  },
  {
    name: 'Cadera y piernas', short: 'Levántate y estira la parte delantera de la cadera.', reps: '30 segundos por lado', seconds: 75,
    how: ['De pie, un pie adelante y otro atrás.', 'Dobla un poco la rodilla de adelante y mete la pelvis.', 'Cambia de lado.'],
  },
  {
    name: 'Cuello', short: 'Inclina la oreja hacia el hombro.', reps: '20 segundos por lado', seconds: 45,
    how: ['Siéntate derecho.', 'Inclina la cabeza sin subir el hombro contrario.', 'Sin rebotes. Si duele, para.'],
  },
];

export const POSTURE_CHECK = ['Pies apoyados en el piso', 'Espalda contra el respaldo', 'Pantalla a la altura de los ojos', 'Hombros sueltos'];
