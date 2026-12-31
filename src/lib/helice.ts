/** La doble hélice de fideos: dos ondas que se cruzan. Es la misma en las historias y en la imagen. */

export interface Helice {
  /** Camino completo de cada fideo, y los tramos del de atrás que pasan por delante. */
  a: string;
  b: string;
  adelante: string;
  /** Los fideos que unen los dos lados. */
  peldanos: { y: number; x1: number; x2: number }[];
  /** Donde más se separan: ahí van los pósters, de a dos. */
  puntas: { y: number; x1: number; x2: number }[];
}

export function helice(centro: number, ancho: number, periodo: number, alto: number): Helice {
  const x = (y: number, lado: 1 | -1) => centro + lado * ancho * Math.sin((2 * Math.PI * y) / periodo);
  const tramo = (desde: number, hasta: number, lado: 1 | -1) => {
    const pasos = Math.max(2, Math.ceil((hasta - desde) / (periodo / 28)));
    return Array.from({ length: pasos + 1 }, (_, i) => {
      const y = desde + ((hasta - desde) * i) / pasos;
      return `${i ? "L" : "M"}${x(y, lado).toFixed(1)} ${y.toFixed(1)}`;
    }).join("");
  };
  const cruces = Array.from({ length: Math.ceil(alto / periodo) + 1 }, (_, i) => (i + 0.5) * periodo).filter((y) => y < alto);
  const cada = (inicio: number, paso: number) => {
    const ys: number[] = [];
    for (let y = inicio; y < alto; y += paso) ys.push(y);
    return ys.map((y) => ({ y, x1: Math.min(x(y, 1), x(y, -1)), x2: Math.max(x(y, 1), x(y, -1)) }));
  };
  return {
    a: tramo(0, alto, 1),
    b: tramo(0, alto, -1),
    adelante: cruces.map((y) => tramo(y - periodo / 7, Math.min(alto, y + periodo / 7), -1)).join(""),
    peldanos: cada(periodo / 12, periodo / 6),
    puntas: cada(periodo / 4, periodo / 2),
  };
}
