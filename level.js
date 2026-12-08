// La carte : chaque bloc = [cx, cy, cz, sx, sy, sz, couleur, couleur des lignes]  (centre, taille)
const WALL = ['#c8a77a', '#b08f62'], BOX = ['#d46a4a', '#b5543a'], STEP = ['#5f8fc9', '#4a77ad'],
  PLAT = ['#6aa85b', '#548c47'], TRUNK = ['#7a5232', '#634127'], LEAF = ['#3f8f3a', '#33772f'],
  ROCK = ['#9a9aa6', '#83838e'], GOLD = ['#e0b84a', '#c49d36'], PINK = ['#c86a9a', '#ad5683'];

export const LEVEL = [];
const add = (x, y, z, sx, sy, sz, c) => LEVEL.push([x, y, z, sx, sy, sz, ...c]);
// bloc posé au sol, dont le dessus est à la hauteur top
const pillar = (x, z, sx, top, sz, c) => add(x, top / 2, z, sx, top, sz, c);
// dalle dont le dessus est à la hauteur top
const slab = (x, top, z, sx, sz, c, th = 0.4) => add(x, top - th / 2, z, sx, th, sz, c);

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

// ---------- Parcours (au nord) : des piliers de plus en plus hauts ----------
// chaque pilier fait 2 x 2 m et monte de 0,6 m ; les trous grandissent vers la fin
{
  const xs = [0, 1.8, -0.6, 1.2, -1.8, 0, 2.2, 0.6, -1.4, 0.4, 2.0, 0];
  let z = -15;
  xs.forEach((x, i) => {
    const top = 0.6 * (i + 1);
    pillar(x, z, 2, top, 2, i % 2 ? PINK : STEP);
    z -= i < 6 ? 2.6 : 3.2;                        // trou de 0,6 m puis de 1,2 m
  });
  const top = 0.6 * xs.length + 0.6;               // grande plateforme d'arrivée
  pillar(0, z - 1.5, 6, top, 6, GOLD);
  add(0, top + 1.5, z - 3.6, 0.15, 3, 0.15, ROCK); // mât du drapeau
  add(0.6, top + 2.6, z - 3.6, 1.2, 0.7, 0.05, BOX); // drapeau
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
  };
  offs.forEach(o => ledge(cx + o, cz - half - 0.5));        // face nord, vers l'est
  offs.forEach(o => ledge(cx + half + 0.5, cz + o));        // face est, vers le sud
  offs.forEach(o => ledge(cx - o, cz + half + 0.5));        // face sud, vers l'ouest
  offs.forEach(o => ledge(cx - half - 0.5, cz - o));        // face ouest, vers le nord
  const top = step * n + 0.8;
  pillar(cx, cz, 4, top, 4, ROCK);                          // la tour
}

// ---------- Forêt (à l'ouest) : sauter d'arbre en arbre ----------
{
  // [x, z, hauteur du feuillage]
  const trees = [[-20, 0, 1.6], [-23, -3.5, 2.4], [-27, -5, 3.2], [-31, -3, 4.0], [-33, 1, 4.8],
                 [-31, 5, 5.6], [-27, 7, 6.4], [-23, 6, 7.2], [-21, 10, 8.0]];
  trees.forEach(([x, z, top], i) => {
    pillar(x, z, 0.8, top - 0.5, 0.8, TRUNK);              // tronc
    slab(x, top, z, 3, 3, LEAF, 0.5);                      // feuillage (on peut marcher dessus)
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
  }
  // la cheminée reste ouverte en haut ; une plateforme d'arrivée est collée à son bout
  pillar(cx + 3 + 1.5, cz, 3, h, 3, PLAT);
}

// ---------- Mur d'escalade (nord-ouest) : 14 m de haut, des prises en zigzag ----------
// les murs ne retiennent qu'1 seconde : il faut monter de prise en prise (le dessus des prises porte)
{
  const cx = -28, cz = -28, h = 14;
  add(cx, h / 2, cz, 10, h, 1, ROCK);
  const face = cz + 0.5;                                     // le côté qui regarde le lobby
  const xs = [-1.5, 0.5, 2.5, 0.5, -1.5, -3.0, -1.0, 1.0, 3.0, 1.0];
  xs.forEach((x, i) => slab(cx + x, 1.3 * (i + 1), face + 0.3, 0.8, 0.6, i % 2 ? BOX : STEP, 0.25));
  slab(cx, h + 0.3, cz - 1, 10, 3, PLAT, 0.3);              // le sommet
  add(cx + 4, h + 1.8, cz - 2, 0.15, 3, 0.15, ROCK);         // drapeau
  add(cx + 4.6, h + 2.9, cz - 2, 1.2, 0.7, 0.05, GOLD);
}

// ---------- Labyrinthe (nord-est) : 8 x 8 cases de 2 m, toujours le même, trésor doré à la sortie ----------
{
  const N = 8, S = 2, ox = 22, oz = -36, h = 2.4, t = 0.4;   // coin nord-ouest en (ox, oz)
  // labyrinthe parfait tiré une fois pour toutes (graine fixe : tout le monde a le même)
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const right = [...Array(N)].map(() => Array(N).fill(true));   // mur à droite de la case
  const down = [...Array(N)].map(() => Array(N).fill(true));    // mur sous la case
  const seen = [...Array(N)].map(() => Array(N).fill(false));
  const stack = [[0, N - 1]];
  seen[N - 1][0] = true;
  while (stack.length) {
    const [x, z] = stack[stack.length - 1];
    const next = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => [x + dx, z + dz])
      .filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && !seen[b][a]);
    if (!next.length) { stack.pop(); continue; }
    const [nx, nz] = next[Math.floor(rnd() * next.length)];
    if (nx > x) right[z][x] = false; else if (nx < x) right[z][nx] = false;
    else if (nz > z) down[z][x] = false; else down[nz][x] = false;
    seen[nz][nx] = true;
    stack.push([nx, nz]);
  }
  const W = PINK;
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const px = ox + x * S, pz = oz + z * S;
    if (right[z][x] && x < N - 1) add(px + S, h / 2, pz + S / 2, t, h, S + t, W);
    if (down[z][x] && z < N - 1) add(px + S / 2, h / 2, pz + S, S + t, h, t, W);
  }
  // le tour, avec une entrée au sud-ouest et une sortie au nord-est
  add(ox + N * S / 2 + S / 2, h / 2, oz, (N - 1) * S + t, h, t, W);            // nord (ouvert à l'est)
  add(ox + N * S / 2 - S / 2, h / 2, oz + N * S, (N - 1) * S + t, h, t, W);    // sud (ouvert à l'ouest)
  add(ox, h / 2, oz + N * S / 2, t, h, N * S + t, W);                          // ouest
  add(ox + N * S, h / 2, oz + N * S / 2, t, h, N * S + t, W);                  // est
  pillar(ox + N * S - S / 2, oz - 2, 2, 0.6, 2, GOLD);                         // le trésor à la sortie
}

// ---------- Îles du ciel (à l'est, depuis le haut de la tour) : de plus en plus haut et loin ----------
{
  let x = 30.75, top = 13.6, z = 0;     // la 1re île est à 1,4 m du bord de la tour (x = 32)
  const gaps = [1.4, 1.6, 1.8, 2.0, 2.0, 2.2, 2.4, 2.6];
  gaps.forEach((g, i) => {
    x += 2.5 + g;
    top += 0.6;
    z += i % 2 ? 2 : -2;
    slab(x, top, z, 2.5, 2.5, i % 2 ? LEAF : PLAT, 0.5);
  });
  slab(x + 6, top + 0.6, z, 6, 6, GOLD, 0.6);                 // la grande île d'arrivée
  add(x + 6, top + 2.1, z - 2.5, 0.15, 3, 0.15, ROCK);
  add(x + 6.6, top + 3.2, z - 2.5, 1.2, 0.7, 0.05, BOX);
}

// ---------- Pyramide (sud-est) : 7 étages d'1 m, de plus en plus petits ----------
{
  const cx = 36, cz = 36;
  for (let i = 0; i < 7; i++) {
    const s = 14 - i * 2;
    pillar(cx, cz, s, i + 1, s, i % 2 ? STEP : ROCK);
  }
  pillar(cx, cz, 1, 7.6, 1, GOLD);                              // la pointe
}

// ================= MAP 2 : « LE TERRIER » (petite arène fermée, loin au sud) =================
// Faite pour semer les GRANDS : fentes de 0,45 m et tunnels de 0,9 m de haut.
// Un joueur normal (corps 0,36 m de large, 0,66 m de haut) passe ; un grand (0,58 m, 1,06 m) est bloqué.
export const MAP2 = { x: 0, z: 320, size: 26 };
export const SLIT = 0.45, TUNNEL_H = 0.9;
{
  const ox = MAP2.x, oz = MAP2.z, R = 12, H = 4;
  const FLOOR = ['#5a4b6b', '#4b3e5a'], OUT = ['#3f3550', '#342b43'], HUT = ['#c8a77a', '#b08f62'],
    DIV = ['#5f8fc9', '#4a77ad'], TUB = ['#d46a4a', '#b5543a'], POST = ['#6aa85b', '#548c47'];
  // mur entre deux points (sur x ou sur z), de y0 à y1
  const wallX = (x0, x1, z, y0, y1, c, t = 0.3) => add(ox + (x0 + x1) / 2, (y0 + y1) / 2, oz + z, x1 - x0, y1 - y0, t, c);
  const wallZ = (z0, z1, x, y0, y1, c, t = 0.3) => add(ox + x, (y0 + y1) / 2, oz + (z0 + z1) / 2, t, y1 - y0, z1 - z0, c);
  const s = SLIT / 2;

  add(ox, -0.5, oz, MAP2.size, 1, MAP2.size, FLOOR);                        // le sol
  wallX(-R, R, -R, 0, H, OUT, 0.4); wallX(-R, R, R, 0, H, OUT, 0.4);         // les murs du tour
  wallZ(-R, R, -R, 0, H, OUT, 0.4); wallZ(-R, R, R, 0, H, OUT, 0.4);

  // la cabane du centre (6 x 6) : une porte pour tout le monde, 2 fentes et un trou bas pour les petits
  const C = 3, HH = 2.4;
  wallX(-C, -0.7, C, 0, HH, HUT); wallX(0.7, C, C, 0, HH, HUT);              // sud : porte de 1,4 m
  wallX(-C, -s, -C, 0, HH, HUT); wallX(s, C, -C, 0, HH, HUT);                // nord : fente
  wallZ(-C, -s, C, 0, HH, HUT); wallZ(s, C, C, 0, HH, HUT);                  // est : fente
  wallZ(-C, -0.5, -C, 0, HH, HUT); wallZ(0.5, C, -C, 0, HH, HUT);            // ouest : trou bas…
  wallZ(-0.5, 0.5, -C, TUNNEL_H, HH, HUT);                                   // …sous ce morceau de mur
  slab(ox, HH + 0.3, oz, 2 * C + 0.4, 2 * C + 0.4, HUT, 0.3);               // le toit (on peut monter dessus)
  pillar(ox - C - 0.6, oz + 2.2, 1, 1.3, 1, TUB);                            // une marche pour grimper au toit

  // deux longs murs avec une fente au milieu : le grand doit faire le tour
  [-7.5, 7.5].forEach(x => { wallZ(-5, -s, x, 0, 3, DIV); wallZ(s, 5, x, 0, 3, DIV); });
  wallX(-4, -s, -7.5, 0, 3, DIV); wallX(s, 4, -7.5, 0, 3, DIV);

  // tunnels bas (4 m de long, 1 m de large, 0,9 m de haut) : il faut se baisser
  const tunnelX = (x0, x1, z) => {
    wallX(x0, x1, z - 0.65, 0, TUNNEL_H, TUB); wallX(x0, x1, z + 0.65, 0, TUNNEL_H, TUB);
    add(ox + (x0 + x1) / 2, TUNNEL_H + 0.15, oz + z, x1 - x0, 0.3, 1.6, TUB);
  };
  tunnelX(-10, -6, 9);
  tunnelX(6, 10, -9.5);

  // forêts de poteaux : 0,45 m entre deux poteaux, on se faufile
  const posts = (cx, cz) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) pillar(ox + cx + i * 1.05, oz + cz + j * 1.05, 0.6, 2.5, 0.6, POST); };
  posts(-9, -9);
  posts(9, 8.5);
}

// ---------- Les portails : on y entre avec la tête → on arrive à « to » ----------
// x, z = centre du portail ; w = largeur ; h = hauteur ; il est tourné vers le sud (+z)
export const PORTALS = [
  { x: 4, z: 5, w: 2, h: 2.6, to: [MAP2.x, 0, MAP2.z + 8.5], label: 'LE TERRIER', color: '#e8590c' },
  { x: MAP2.x, z: MAP2.z + 11.2, w: 2, h: 2.6, to: [4, 0, 2.6], label: 'LOBBY', color: '#7048e8' },
];
PORTALS.forEach(p => {
  add(p.x - p.w / 2 - 0.2, p.h / 2, p.z, 0.4, p.h, 0.4, GOLD);              // montants
  add(p.x + p.w / 2 + 0.2, p.h / 2, p.z, 0.4, p.h, 0.4, GOLD);
  add(p.x, p.h + 0.2, p.z, p.w + 0.8, 0.4, 0.4, GOLD);                       // linteau
});

// ---------- Le mannequin (un gorille debout dans le lobby, qu'on peut attraper) ----------
// pos = point au sol sous lui ; yaw = vers où il regarde (ici vers le point de départ)
export const DUMMY = { pos: [1.5, 0, -2.5], yaw: Math.atan2(-1.5, 2.5) };

// ---------- L'ordinateur du lobby : un bureau avec un clavier pour entrer le code d'une salle ----------
// x, z = centre du bureau ; top = hauteur du dessus ; on tape les touches avec les mains-boules
export const KEYPAD = { x: -2.3, z: -2.3, top: 0.75, size: 0.9, width: 1.1 };   // 5 colonnes de touches
add(KEYPAD.x, KEYPAD.top / 2, KEYPAD.z, KEYPAD.width, KEYPAD.top, KEYPAD.size, ROCK);

// ---------- Le petit bureau des modes de jeu (à gauche de l'ordinateur) : BE THE MONSTER / INFECTION ----------
export const MODE_DESK = { x: -3.75, z: -2.3, top: 0.75, width: 0.9, size: 0.7 };
add(MODE_DESK.x, MODE_DESK.top / 2, MODE_DESK.z, MODE_DESK.width, MODE_DESK.top, MODE_DESK.size, PINK);

export function solidOf([cx, cy, cz, sx, sy, sz], V3) {
  return { min: new V3(cx - sx / 2, cy - sy / 2, cz - sz / 2), max: new V3(cx + sx / 2, cy + sy / 2, cz + sz / 2) };
}
