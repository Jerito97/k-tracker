/* De qué está hecho mi gusto: los géneros de TMDB agrupados, y el tipo que se gana si es lo mío. */

export interface Tipo {
  ko: string;
  nombre: string;
  frase: string;
}

export interface Gen {
  nombre: string;
  si: RegExp;
  tipo: Tipo;
}

/** "Drama" va al final: lo llevan casi todas, así que cuenta solo si no hay otro. */
export const GENES: Gen[] = [
  { nombre: "Romance", si: /romance/i, tipo: { ko: "로맨티스트", nombre: "Alma romántica", frase: "Una mirada bajo la lluvia y ya no hay vuelta atrás." } },
  { nombre: "Misterio", si: /misterio|crimen|suspens|thriller|mystery|crime/i, tipo: { ko: "탐정", nombre: "Mente detective", frase: "En el capítulo 2 ya sabías quién había sido." } },
  { nombre: "Risas", si: /comedia|comedy/i, tipo: { ko: "웃음 사냥꾼", nombre: "Cazarrisas", frase: "Si no te hizo reír, no era para vos." } },
  { nombre: "Fantasía", si: /fantas|ficci|sci-fi/i, tipo: { ko: "몽상가", nombre: "Cabeza en las nubes", frase: "Duendes, almas cambiadas, viajes en el tiempo: todo normal." } },
  { nombre: "Acción", si: /acci|action|aventura/i, tipo: { ko: "행동파", nombre: "Pura adrenalina", frase: "Una pelea en un pasillo y sos feliz." } },
  { nombre: "Terror", si: /terror|horror/i, tipo: { ko: "강심장", nombre: "Sangre fría", frase: "Zombis en un tren y vos con el tazón en la mano." } },
  { nombre: "Época", si: /histori|guerra|bélic|war/i, tipo: { ko: "시간 여행자", nombre: "Viaje en el tiempo", frase: "Con un hanbok en pantalla, el resto puede esperar." } },
  { nombre: "Infancia", si: /animaci|famil|kids|infantil/i, tipo: { ko: "동심", nombre: "Alma de dibujito", frase: "Crecer es opcional. Llorar con un dibujito, no." } },
  { nombre: "Vida real", si: /document|música|music|reality/i, tipo: { ko: "현실파", nombre: "Basado en hechos reales", frase: "Para qué inventar, si pasó de verdad." } },
  { nombre: "Drama", si: /drama/i, tipo: { ko: "눈물 수집가", nombre: "Lágrima fácil", frase: "Los pañuelos nunca estuvieron lejos." } },
];
