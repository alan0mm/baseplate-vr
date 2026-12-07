// La carte : chaque bloc = [cx, cy, cz, sx, sy, sz, couleurs]  (centre, taille)
const WALL = ['#c8a77a', '#b08f62'], BOX = ['#d46a4a', '#b5543a'], STEP = ['#5f8fc9', '#4a77ad'], PLAT = ['#6aa85b', '#548c47'];
export const LEVEL = [
  [0, -0.5, 0, 120, 1, 120, '#8f9499', '#7a7f84'],   // la baseplate (dessus à y = 0)
  [0, 1.5, -8, 10, 3, 0.4, ...WALL],                 // grand mur devant
  [-5, 1.5, -5, 0.4, 3, 6, ...WALL],                 // mur à gauche
  [3, 0.4, -4, 0.8, 0.8, 0.8, ...BOX],               // caisses
  [4, 0.4, -4, 0.8, 0.8, 0.8, ...BOX],
  [3.5, 1.2, -4, 0.8, 0.8, 0.8, ...BOX],
  ...[0, 1, 2, 3, 4, 5].map(i => { const h = 0.5 * (i + 1); return [7, h / 2, -2 - i * 0.8, 2, h, 0.8, ...STEP]; }), // escalier
  [7, 3.25, -8, 4, 0.5, 3, ...PLAT],                 // plateforme en haut de l'escalier
  [-6, 2.5, 4, 0.6, 5, 0.6, ...WALL],                // piliers pour grimper
  [-4, 2.5, 6, 0.6, 5, 0.6, ...WALL],
  [-5, 5.15, 5, 3, 0.3, 3, ...PLAT],                 // plateforme sur les piliers
  [0, 1.6, 8, 4, 0.4, 2, ...PLAT],                   // tunnel : un toit…
  [-1.8, 0.7, 8, 0.4, 1.4, 2, ...WALL],              // …sur deux murs
  [1.8, 0.7, 8, 0.4, 1.4, 2, ...WALL],
];
export function solidOf([cx, cy, cz, sx, sy, sz], V3) {
  return { min: new V3(cx - sx / 2, cy - sy / 2, cz - sz / 2), max: new V3(cx + sx / 2, cy + sy / 2, cz + sz / 2) };
}
