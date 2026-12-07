// La carte : chaque bloc = [cx, cy, cz, sx, sy, sz, couleur, couleur des lignes]  (centre, taille)
// BANANAS = les bananes à ramasser [x, y, z]
const WALL = ['#c8a77a', '#b08f62'], BOX = ['#d46a4a', '#b5543a'], STEP = ['#5f8fc9', '#4a77ad'],
  PLAT = ['#6aa85b', '#548c47'], TRUNK = ['#7a5232', '#634127'], LEAF = ['#3f8f3a', '#33772f'],
  ROCK = ['#9a9aa6', '#83838e'], GOLD = ['#e0b84a', '#c49d36'], PINK = ['#c86a9a', '#ad5683'];

export const LEVEL = [];
export const BANANAS = [];
const add = (x, y, z, sx, sy, sz, c) => LEVEL.push([x, y, z, sx, sy, sz, ...c]);
// bloc posé au sol, dont le dessus est à la hauteur top
const pillar = (x, z, sx, top, sz, c) => add(x, top / 2, z, sx, top, sz, c);
// dalle dont le dessus est à la hauteur top
const slab = (x, top, z, sx, sz, c, th = 0.4) => add(x, top - th / 2, z, sx, th, sz, c);
// banane posée sur une surface à la hauteur top
const banana = (x, top, z) => BANANAS.push([x, top + 0.35, z]);

// ---------- Le sol : 200 x 200 m (le dessus est à y = 0) ----------
add(0, -0.5, 0, 200, 1, 200, ['#8f9499', '#7a7f84']);

// ---------- Zone de départ (les obstacles d'origine) ----------
add(0, 1.5, -8, 10, 3, 0.4, WALL);                 // grand mur devant
add(-5, 1.5, -5, 0.4, 3, 6, WALL);                 // mur à gauche
add(3, 0.4, -4, 0.8, 0.8, 0.8, BOX);               // caisses
add(4, 0.4, -4, 0.8, 0.8, 0.8, BOX);
add(3.5, 1.2, -4, 0.8, 0.8, 0.8, BOX);
for (let i = 0; i < 6; i++) { const h = 0.5 * (i + 1); add(7, h / 2, -2 - i * 0.8, 2, h, 0.8, STEP); } // escalier
add(7, 3.25, -8, 4, 0.5, 3, PLAT);                 // plateforme en haut de l'escalier
add(-6, 2.5, 4, 0.6, 5, 0.6, WALL);                // piliers pour grimper
add(-4, 2.5, 6, 0.6, 5, 0.6, WALL);
add(-5, 5.15, 5, 3, 0.3, 3, PLAT);                 // plateforme sur les piliers
add(0, 1.6, 8, 4, 0.4, 2, PLAT);                   // tunnel : un toit…
add(-1.8, 0.7, 8, 0.4, 1.4, 2, WALL);              // …sur deux murs
add(1.8, 0.7, 8, 0.4, 1.4, 2, WALL);
banana(3.5, 1.6, -4);                              // sur les caisses
banana(7, 3.5, -8.5);                              // en haut de l'escalier
banana(-5, 5.3, 5);                                // sur les piliers
banana(0, 0, 8);                                   // dans le tunnel
banana(0, 1.8, 8);                                 // sur le tunnel (toit : dessus à 1,8 m)

// ---------- Parcours (au nord) : des piliers de plus en plus hauts ----------
// chaque pilier fait 2 x 2 m et monte de 0,6 m ; les trous grandissent vers la fin
{
  const xs = [0, 1.8, -0.6, 1.2, -1.8, 0, 2.2, 0.6, -1.4, 0.4, 2.0, 0];
  let z = -15;
  xs.forEach((x, i) => {
    const top = 0.6 * (i + 1);
    pillar(x, z, 2, top, 2, i % 2 ? PINK : STEP);
    if (i % 3 === 2) banana(x, top, z);
    z -= i < 6 ? 2.6 : 3.2;                        // trou de 0,6 m puis de 1,2 m
  });
  const top = 0.6 * xs.length + 0.6;               // grande plateforme d'arrivée
  pillar(0, z - 1.5, 6, top, 6, GOLD);
  add(0, top + 1.5, z - 3.6, 0.15, 3, 0.15, ROCK); // mât du drapeau
  add(0.6, top + 2.6, z - 3.6, 1.2, 0.7, 0.05, BOX); // drapeau
  banana(-1.5, top, z - 1);
  banana(1.5, top, z - 1);
  banana(0, top, z - 2.5);
}

// ---------- Tour (à l'est) : un escalier de corniches qui fait le tour ----------
// 16 corniches de 1 x 1 m, chacune 0,8 m plus haute, sur les 4 faces d'une tour de 4 x 4 m
{
  const cx = 30, cz = 0, half = 2, step = 0.8;
  const offs = [-1.5, -0.5, 0.5, 1.5];
  let n = 0;
  const ledge = (x, z) => {
    n++;
    const top = step * n;
    slab(x, top, z, 1, 1, n % 2 ? WALL : ROCK, 0.3);
    if (n % 4 === 0) banana(x, top, z);
  };
  offs.forEach(o => ledge(cx + o, cz - half - 0.5));        // face nord, vers l'est
  offs.forEach(o => ledge(cx + half + 0.5, cz + o));        // face est, vers le sud
  offs.forEach(o => ledge(cx - o, cz + half + 0.5));        // face sud, vers l'ouest
  offs.forEach(o => ledge(cx - half - 0.5, cz - o));        // face ouest, vers le nord
  const top = step * n + 0.8;
  pillar(cx, cz, 4, top, 4, ROCK);                          // la tour
  banana(cx - 1, top, cz - 1);
  banana(cx + 1, top, cz + 1);
}

// ---------- Forêt (à l'ouest) : sauter d'arbre en arbre ----------
{
  // [x, z, hauteur du feuillage]
  const trees = [[-20, 0, 1.6], [-23, -3.5, 2.4], [-27, -5, 3.2], [-31, -3, 4.0], [-33, 1, 4.8],
                 [-31, 5, 5.6], [-27, 7, 6.4], [-23, 6, 7.2], [-21, 10, 8.0]];
  trees.forEach(([x, z, top], i) => {
    pillar(x, z, 0.8, top - 0.5, 0.8, TRUNK);              // tronc
    slab(x, top, z, 3, 3, LEAF, 0.5);                      // feuillage (on peut marcher dessus)
    if (i % 2 === 0 || i === trees.length - 1) banana(x, top, z);
  });
  pillar(-18, -1.5, 1.2, 0.8, 1.2, TRUNK);                 // souche pour monter au premier arbre
}

// ---------- Cheminée (au sud) : grimper entre deux murs, avec des petites prises ----------
{
  const cx = -10, cz = 32, gap = 1.6, h = 10;
  add(cx, h / 2, cz - gap / 2 - 0.2, 6, h, 0.4, WALL);     // mur de devant
  add(cx, h / 2, cz + gap / 2 + 0.2, 6, h, 0.4, WALL);     // mur de derrière
  // petites prises de 0,4 m, en alternance sur un mur puis l'autre, tous les 1,2 m
  for (let i = 1; i * 1.2 < h - 0.5; i++) {
    const side = i % 2 ? -1 : 1;
    const top = i * 1.2;
    slab(cx, top, cz + side * (gap / 2 - 0.2), 1.2, 0.4, ROCK, 0.25);
    if (i % 3 === 0) banana(cx, top, cz + side * (gap / 2 - 0.2));
  }
  // la cheminée reste ouverte en haut ; une plateforme d'arrivée est collée à son bout
  pillar(cx + 3 + 1.5, cz, 3, h, 3, PLAT);
  banana(cx + 4.5, h, cz);
}

export function solidOf([cx, cy, cz, sx, sy, sz], V3) {
  return { min: new V3(cx - sx / 2, cy - sy / 2, cz - sz / 2), max: new V3(cx + sx / 2, cy + sy / 2, cz + sz / 2) };
}
