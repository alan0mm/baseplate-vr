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

// ---------- Le lobby : une grande salle (18 x 14 m), murs de 4 m, poutres au plafond, porte au nord ----------
// (l'ordinateur, le tableau, le mannequin et les portails sont dedans ; le parcours, la tour… sont dehors)
{
  const FLOOR = ['#9b6b43', '#7f5634'], PLASTER = ['#d9cfc0', '#c4b9a8'], BEAM = ['#6b4429', '#583720'],
    TRIM = ['#4f6d8f', '#3f5a78'], CUSH = ['#b0413e', '#8f3331'];
  const X0 = -11.5, X1 = 7.5, Z0 = -5.5, Z1 = 8.5, H = 4, T = 0.4, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
  const W = X1 - X0, D = Z1 - Z0;
  slab(cx, 0.02, cz, W, D, FLOOR, 0.04);                                  // parquet
  add(X0 - T / 2, H / 2, cz, T, H, D + 2 * T, PLASTER);                   // mur ouest
  add(X1 + T / 2, H / 2, cz, T, H, D + 2 * T, PLASTER);                   // mur est
  add(cx, H / 2, Z1 + T / 2, W, H, T, PLASTER);                           // mur sud
  // mur nord avec une porte de 3 m (x de 3 à 6) vers le parcours
  const DX0 = 3, DX1 = 6, DH = 3;
  add((X0 + DX0) / 2, H / 2, Z0 - T / 2, DX0 - X0, H, T, PLASTER);
  add((DX1 + X1) / 2, H / 2, Z0 - T / 2, X1 - DX1, H, T, PLASTER);
  add((DX0 + DX1) / 2, (DH + H) / 2, Z0 - T / 2, DX1 - DX0, H - DH, T, PLASTER);   // au-dessus de la porte
  // plinthes bleues en bas des murs
  add(X0 + 0.05, 0.15, cz, 0.12, 0.3, D, TRIM); add(X1 - 0.05, 0.15, cz, 0.12, 0.3, D, TRIM);
  add(cx, 0.15, Z1 - 0.05, W, 0.3, 0.12, TRIM);
  // poutres du plafond (on voit le ciel entre elles) et une poutre tout autour
  for (let x = X0 + 1.5; x < X1; x += 3) add(x, H + 0.15, cz, 0.3, 0.3, D + 2 * T, BEAM);
  add(cx, H + 0.15, Z0 - T / 2, W + 2 * T, 0.3, T, BEAM); add(cx, H + 0.15, Z1 + T / 2, W + 2 * T, 0.3, T, BEAM);
  // colonnes dans les coins
  [[X0 + 0.4, Z0 + 0.4], [X1 - 0.4, Z0 + 0.4], [X0 + 0.4, Z1 - 0.4], [X1 - 0.4, Z1 - 0.4]].forEach(([x, z]) => pillar(x, z, 0.6, H, 0.6, BEAM));
  // mezzanine au sud-ouest (1,8 m), à atteindre en grimpant sur les caisses
  slab(-6, 1.8, 7.3, 10, 2.4, FLOOR, 0.3);
  add(-6, 2.1, 6.05, 10, 0.3, 0.1, BEAM);                                 // rebord
  [-10.6, -6, -1.4].forEach(x => pillar(x, 6.2, 0.3, 1.65, 0.3, BEAM));   // poteaux sous la mezzanine
  pillar(1.3, 7.6, 0.8, 0.8, 0.8, BOX); pillar(1.3, 6.8, 0.8, 1.3, 0.8, BOX);   // caisses pour monter
  // bancs le long du mur est
  [0, 3].forEach(z => { pillar(6.9, z, 0.8, 0.45, 2, BEAM); add(6.9, 0.5, z, 0.8, 0.1, 2, CUSH); });
  // un tapis rouge entre l'entrée et l'ordinateur
  slab(-1.95, 0.05, 2.5, 2.2, 5, CUSH, 0.03);
}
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
// les maps de Be the monster sont agrandies de K (le monstre est très grand) : les places des choses s'écartent,
// mais les fentes, tunnels, marches et branches gardent leur taille (pour les gorilles)
export const MAP_K = 1.6;
const K = MAP_K;
// murs invisibles et plafonds (rien n'est dessiné, ça bloque seulement)
export const INVISIBLE = [];
const fence = (ox, oz, R, top) => {
  INVISIBLE.push([ox, top / 2, oz - R - 0.5, 2 * R + 2, top + 2, 1], [ox, top / 2, oz + R + 0.5, 2 * R + 2, top + 2, 1]);
  INVISIBLE.push([ox - R - 0.5, top / 2, oz, 1, top + 2, 2 * R + 2], [ox + R + 0.5, top / 2, oz, 1, top + 2, 2 * R + 2]);
  INVISIBLE.push([ox, top + 0.5, oz, 2 * R + 2, 1, 2 * R + 2]);                     // le plafond
};
export const MAP2 = { x: 0, z: 320, size: Math.round(26 * K) };
export const SLIT = 0.45, TUNNEL_H = 0.9;
{
  const ox = MAP2.x, oz = MAP2.z, R = 12 * K, H = 4;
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
  [-7.5 * K, 7.5 * K].forEach(x => { wallZ(-5 * K, -s, x, 0, 3, DIV); wallZ(s, 5 * K, x, 0, 3, DIV); });
  wallX(-4 * K, -s, -7.5 * K, 0, 3, DIV); wallX(s, 4 * K, -7.5 * K, 0, 3, DIV);

  // tunnels bas (4 m de long, 1 m de large, 0,9 m de haut) : il faut se baisser
  const tunnelX = (x0, x1, z) => {
    wallX(x0, x1, z - 0.65, 0, TUNNEL_H, TUB); wallX(x0, x1, z + 0.65, 0, TUNNEL_H, TUB);
    add(ox + (x0 + x1) / 2, TUNNEL_H + 0.15, oz + z, x1 - x0, 0.3, 1.6, TUB);
  };
  tunnelX(-10 * K, -6 * K, 9 * K);
  tunnelX(6 * K, 10 * K, -9.5 * K);

  // forêts de poteaux : 0,45 m entre deux poteaux, on se faufile
  const posts = (cx, cz) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) pillar(ox + cx + i * 1.05, oz + cz + j * 1.05, 0.6, 2.5, 0.6, POST); };
  posts(-9 * K, -9 * K);
  posts(9 * K, 8.5 * K);
  posts(-14, 4); posts(14, -3);                                              // (deux de plus : la map est plus grande)
  fence(ox, oz, R, 9);
}

// ================= MAP 3 : « LA FORÊT » (loin à l'ouest) =================
// De grands arbres à escalader : les branches font comme des barreaux d'échelle.
// Au milieu, une cabane dans l'arbre reliée à 3 arbres par des ponts étroits. Des troncs couchés et des buissons pour se cacher.
export const MAP3 = { x: -320, z: 0, size: Math.round(44 * K) };
{
  const ox = MAP3.x, oz = MAP3.z, R = 20 * K;
  const GROUND = ['#4f6b3a', '#435c31'], HEDGE = ['#2f6b2c', '#275a25'], BARK = ['#6b4429', '#583720'],
    CANOPY = ['#3f8f3a', '#33772f'], WOOD = ['#a8794a', '#8c623a'], STONE = ['#8a8f86', '#767a72'], BUSH = ['#4c9e3f', '#3f8634'];
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  add(ox, -0.5, oz, MAP3.size, 1, MAP3.size, GROUND);                           // le sol
  add(ox, 2.5, oz - R, 2 * R + 0.8, 5, 0.8, HEDGE); add(ox, 2.5, oz + R, 2 * R + 0.8, 5, 0.8, HEDGE);   // la haie autour
  add(ox - R, 2.5, oz, 0.8, 5, 2 * R, HEDGE); add(ox + R, 2.5, oz, 0.8, 5, 2 * R, HEDGE);

  // un arbre : tronc, branches en spirale (tous les 1,3 m), feuillage sur lequel on peut marcher
  const tree = (x, z, h, turn = 0) => {
    pillar(ox + x, oz + z, 0.9, h, 0.9, BARK);
    const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    for (let i = 1; i * 1.3 < h - 0.6; i++) {
      const [dx, dz] = dirs[(i + turn) % 4];
      slab(ox + x + dx * 0.95, i * 1.3, oz + z + dz * 0.95, dx ? 1.1 : 0.5, dz ? 1.1 : 0.5, WOOD, 0.25);
    }
    slab(ox + x, h + 0.5, oz + z, 3.6, 3.6, CANOPY, 0.6);
  };

  // la cabane du milieu : un gros tronc, une plateforme à 5 m avec des rambardes basses
  const HOUSE = 5;
  pillar(ox, oz, 1.4, HOUSE - 0.3, 1.4, BARK);
  // pour monter : un poteau au sud de la plateforme, avec des marches à gauche puis à droite
  pillar(ox, oz + 3.1, 0.5, HOUSE, 0.5, BARK);
  for (let i = 1; i * 1.2 < HOUSE - 0.6; i++) slab(ox + (i % 2 ? 0.6 : -0.6), i * 1.2, oz + 3.1, 0.7, 0.6, WOOD, 0.25);
  slab(ox, HOUSE, oz, 5, 5, WOOD, 0.3);
  [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([sx, sz]) => add(ox + sx * 2.3, HOUSE + 2.2, oz + sz * 2.3, 0.3, 4.4, 0.3, BARK));   // poteaux du toit
  slab(ox, HOUSE + 4.6, oz, 5.6, 5.6, CANOPY, 0.4);                              // le toit en feuilles

  // 3 arbres autour (est, ouest, nord), reliés à la cabane par des ponts droits de 0,8 m de large
  const linked = [[9, 0], [-9, 0], [0, -9]];
  linked.forEach(([x, z], i) => {
    tree(x, z, HOUSE - 0.5, i);                                                  // son feuillage est à la hauteur de la cabane
    if (x) slab(ox + x / 2, HOUSE, oz, Math.abs(x) - 4.2, 0.8, WOOD, 0.2);
    else slab(ox, HOUSE, oz + z / 2, 0.8, Math.abs(z) - 4.2, WOOD, 0.2);
  });

  // la forêt : des arbres sur une grille un peu tordue (on garde de la place au centre et à l'arrivée au sud)
  for (let gx = -26; gx <= 26; gx += 6.5) for (let gz = -26; gz <= 26; gz += 6.5) {
    const x = gx + (rnd() - 0.5) * 3, z = gz + (rnd() - 0.5) * 3;
    if (Math.hypot(x, z) < 6.5 || (Math.abs(x) < 4 && z > 10 * K)) continue;
    if (linked.some(([lx, lz]) => Math.hypot(x - lx, z - lz) < 4.5)) continue;
    tree(x, z, 5 + Math.floor(rnd() * 5), Math.floor(rnd() * 4));
  }
  // des troncs couchés, des rochers et des buissons pour se cacher
  [[-12, 4, 0], [5, -12, 1], [13, 9, 0], [-5, 14, 1]].forEach(([x, z, along]) =>
    add(ox + x * K, 0.35, oz + z * K, along ? 0.7 : 5, 0.7, along ? 5 : 0.7, BARK));
  [[11, -4], [-13, -12], [3, 13.5], [-15, 9]].forEach(([x, z]) => pillar(ox + x * K, oz + z * K, 1.6, 1.1, 1.3, STONE));
  for (let i = 0; i < 34; i++) {
    const x = (rnd() - 0.5) * 34 * K, z = (rnd() - 0.5) * 34 * K;
    if (Math.hypot(x, z) < 4 || (Math.abs(x) < 3 && z > 12 * K)) continue;
    pillar(ox + x, oz + z, 1.2 + rnd() * 0.6, 0.9 + rnd() * 0.4, 1.2 + rnd() * 0.6, BUSH);
  }
  fence(ox, oz, R, 14);
}

// ================= MAP 4 : « LE CAMP » (l'attente de BE THE MONSTER, loin à l'est) =================
// Une clairière en plein air, la nuit, entourée d'un muret de pierres et de torches.
// Au milieu : le TOTEM, avec un écran sur chacune de ses 4 faces (le temps, le mode, la map, les votes).
// Autour du totem : 4 DALLES de couleur. On vote en marchant dessus (pas besoin des mains).
// Les écrans, les dalles qui brillent et les panneaux sont faits dans index.html.
export const MAP4 = { x: 320, z: 0, size: 18 };
export const CAMP = { R: 10, TOTEM: 1.4, TOTEM_H: 4.2, PAD: 2.2, PAD_D: 5 };
{
  const ox = MAP4.x, oz = MAP4.z, { R, TOTEM, TOTEM_H } = CAMP;
  const SAND = ['#c9b48a', '#b9a47a'], STONE = ['#6f6a63', '#5e5a54'], TOTEM_C = ['#3d2b52', '#33244a'], LOG = ['#6b4429', '#583720'];
  add(ox, -0.5, oz, 2 * R + 2, 1, 2 * R + 2, SAND);                                     // le sol de sable
  add(ox, 0.4, oz - R, 2 * R + 0.8, 0.8, 0.8, STONE); add(ox, 0.4, oz + R, 2 * R + 0.8, 0.8, 0.8, STONE);   // le muret
  add(ox - R, 0.4, oz, 0.8, 0.8, 2 * R, STONE); add(ox + R, 0.4, oz, 0.8, 0.8, 2 * R, STONE);
  // le totem : un socle en marches, puis la colonne (on peut grimper dessus)
  add(ox, 0.2, oz, TOTEM + 1.6, 0.4, TOTEM + 1.6, STONE);
  add(ox, 0.5, oz, TOTEM + 0.8, 0.2, TOTEM + 0.8, STONE);
  pillar(ox, oz, TOTEM, TOTEM_H, TOTEM, TOTEM_C);
  // les 4 poteaux des torches, aux coins
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => pillar(ox + sx * (R - 1.2), oz + sz * (R - 1.2), 0.3, 2.2, 0.3, LOG));
  // des troncs pour s'asseoir, entre les dalles
  add(ox, 0.25, oz - 6.5, 3, 0.5, 0.6, LOG); add(ox - 6.5, 0.25, oz, 0.6, 0.5, 3, LOG); add(ox + 6.5, 0.25, oz, 0.6, 0.5, 3, LOG);
  fence(ox, oz, R, 10);
}

// ================= MAP 5 : « LES RUINES » (BE THE MONSTER, loin au sud-est) =================
// Un vieux temple dans le désert : un grand temple en marches au milieu (avec un toit sur colonnes),
// des colonnes cassées de toutes les hauteurs pour grimper, des bouts de murs en L pour se cacher, deux arches.
export const MAP5 = { x: 320, z: 320, size: Math.round(40 * K) };
{
  const ox = MAP5.x, oz = MAP5.z, R = 17 * K;
  const SAND = ['#d9c08c', '#c7ad78'], STONE = ['#b8a27a', '#a08a64'], DARK = ['#8c7a5a', '#766648'], MOSS = ['#7f9a5a', '#6a8449'];
  let seed = 23;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  add(ox, -0.5, oz, 2 * R + 4, 1, 2 * R + 4, SAND);                                     // le sable
  add(ox, 2, oz - R, 2 * R + 0.8, 4, 0.8, DARK); add(ox, 2, oz + R, 2 * R + 0.8, 4, 0.8, DARK);   // la vieille enceinte
  add(ox - R, 2, oz, 0.8, 4, 2 * R, DARK); add(ox + R, 2, oz, 0.8, 4, 2 * R, DARK);
  // le temple du milieu : 3 marches géantes, puis 4 colonnes et un toit plat (on peut monter dessus)
  [[9, 0.8], [7, 1.6], [5, 2.4]].forEach(([s, top]) => pillar(ox, oz, s, top, s, STONE));
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => pillar(ox + sx * 2, oz + sz * 2, 0.6, 5.2, 0.6, STONE));
  slab(ox, 5.6, oz, 5.2, 5.2, DARK, 0.4);
  // des marches pour monter sur le temple (au sud)
  for (let i = 0; i < 3; i++) pillar(ox, oz + 5.2 - i * 1, 1.4, 0.4 + i * 0.8, 1, STONE);
  // des colonnes cassées tout autour (de 1 à 5 m de haut)
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2 + rnd() * 0.2, r = (8.5 + rnd() * 5.5) * K;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x) < 2.5 && z > 11 * K) continue;                                         // on garde l'arrivée (sud) libre
    pillar(ox + x, oz + z, 0.9, 1 + Math.floor(rnd() * 5), 0.9, i % 4 ? STONE : MOSS);
  }
  // des bouts de murs en L (pour se cacher)
  [[-11, -11, 1, 1], [11, -11, -1, 1], [-11, 6, 1, -1], [11, 6, -1, -1], [0, -20, 1, 1], [-20, 0, 1, -1], [20, -2, -1, 1]].forEach(([x, z, sx, sz]) => {
    if (Math.abs(x) <= 11 && Math.abs(z) <= 11) { x *= K; z *= K; }
    add(ox + x + sx * 1.5, 1.4, oz + z, 3.4, 2.8, 0.5, STONE);
    add(ox + x, 1.4, oz + z + sz * 1.5, 0.5, 2.8, 3.4, STONE);
  });
  // deux arches (on passe dessous ou on grimpe dessus)
  [[-7 * K, -14 * K], [7 * K, -14 * K]].forEach(([x, z]) => {
    pillar(ox + x - 1.3, oz + z, 0.7, 3, 0.7, STONE); pillar(ox + x + 1.3, oz + z, 0.7, 3, 0.7, STONE);
    slab(ox + x, 3.5, oz + z, 3.4, 0.9, DARK, 0.5);
  });
  // des blocs tombés par terre
  for (let i = 0; i < 22; i++) {
    const x = (rnd() - 0.5) * 30 * K, z = (rnd() - 0.5) * 30 * K;
    if (Math.hypot(x, z) < 6.5 || (Math.abs(x) < 3 && z > 11 * K)) continue;
    add(ox + x, 0.35, oz + z, 1 + rnd(), 0.7, 0.8 + rnd(), DARK);
  }
  fence(ox, oz, R, 12);
}

// ================= MAP 6 : « LE CHANTIER » (BE THE MONSTER, loin au sud-ouest) =================
// Un chantier la nuit : des conteneurs empilés (on grimpe dessus, on se cache entre), un échafaudage à 3 étages,
// une grue avec une échelle et un long bras tout en haut, des tuyaux et des palettes.
export const MAP6 = { x: -320, z: 320, size: Math.round(40 * K) };
{
  const ox = MAP6.x, oz = MAP6.z, R = 17 * K;
  const CONCRETE = ['#8d8f91', '#7c7e80'], FENCE = ['#5c6670', '#4d565f'], STEEL = ['#e0a526', '#c28d1c'],
    PIPE = ['#9aa3ab', '#858d94'], WOOD = ['#a8794a', '#8c623a'];
  const CONT = [['#c92a2a', '#a61e1e'], ['#1971c2', '#145a9c'], ['#2b8a3e', '#22702f'], ['#e8590c', '#c24a09']];
  add(ox, -0.5, oz, 2 * R + 4, 1, 2 * R + 4, CONCRETE);                                // le béton
  add(ox, 2, oz - R, 2 * R + 0.6, 4, 0.6, FENCE); add(ox, 2, oz + R, 2 * R + 0.6, 4, 0.6, FENCE);   // la palissade
  add(ox - R, 2, oz, 0.6, 4, 2 * R, FENCE); add(ox + R, 2, oz, 0.6, 4, 2 * R, FENCE);
  // les conteneurs (6 m x 2,4 m x 2,6 m) : en rangées, parfois l'un sur l'autre
  const cont = (x, z, along, level, c) => add(ox + x * K, 1.3 + level * 2.6, oz + z * K, along ? 2.4 : 6, 2.6, along ? 6 : 2.4, CONT[c % 4]);
  cont(-11, -10, 0, 0, 0); cont(-11, -10, 0, 1, 1); cont(-11, -6.5, 0, 0, 2);
  cont(10, -11, 1, 0, 3); cont(13.5, -11, 1, 0, 1); cont(13.5, -11, 1, 1, 0);
  cont(-12, 6, 1, 0, 1); cont(-8.5, 8, 1, 0, 3);
  cont(9, 7, 0, 0, 2); cont(9, 10.5, 0, 0, 0); cont(9, 7, 0, 1, 3);
  // l'échafaudage (3 étages de 2 m, avec un trou d'un côté pour monter)
  {
    const sx = -2 * K, sz = -11 * K, W = 4;
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => pillar(ox + sx + a * W / 2, oz + sz + b * W / 2, 0.15, 6.2, 0.15, STEEL));
    [2, 4, 6].forEach((y, i) => slab(ox + sx + (i % 2 ? 0.6 : -0.6), y, oz + sz, W - 1.2, W, WOOD, 0.15));
    for (let i = 1; i <= 5; i++) slab(ox + sx + W / 2 + 0.35, i * 1.1, oz + sz + W / 2 - 0.4, 0.5, 0.5, STEEL, 0.15);   // une petite échelle
  }
  // la grue : une tour avec des barreaux, puis un long bras tout en haut
  {
    const gx = 5 * K, gz = -2 * K, H = 11;
    pillar(ox + gx, oz + gz, 1.2, H, 1.2, STEEL);
    for (let i = 1; i * 1.2 < H - 0.6; i++) slab(ox + gx + (i % 2 ? 0.85 : -0.85), i * 1.2, oz + gz, 0.5, 0.8, STEEL, 0.15);
    slab(ox + gx - 5, H + 0.3, oz + gz, 12, 1, STEEL, 0.3);                          // le bras
    add(ox + gx - 9.5, H - 0.45, oz + gz, 0.08, 1.1, 0.08, PIPE);                     // le câble…
    add(ox + gx - 9.5, H - 1.6, oz + gz, 1.2, 1, 1.2, CONCRETE);                     // …et la charge qui pend
  }
  // des gros tuyaux couchés et des piles de palettes
  add(ox - 3 * K, 0.5, oz + 4 * K, 7, 1, 1, PIPE); add(ox - 3 * K, 1.5, oz + 4 * K, 5, 1, 1, PIPE);
  add(ox + 1 * K, 0.5, oz + 9 * K, 1, 1, 5, PIPE);
  [[-6, -1], [2, 12.5], [-14.5, -1], [14, 1]].forEach(([x, z], i) => pillar(ox + x * K, oz + z * K, 1.2, 0.4 + (i % 3) * 0.5, 1.2, WOOD));
  // des conteneurs en plus, dans la place gagnée
  cont(-15, -1, 1, 0, 2); cont(-15, -1, 1, 1, 0); cont(15, -3, 1, 0, 1); cont(-8, 15, 0, 0, 3);
  fence(ox, oz, R, 16);
}

// ---------- Les portails : on y entre avec la tête → on arrive à « to » ----------
// x, z = centre du portail ; w = largeur ; h = hauteur ; il est tourné vers le sud (+z)
export const PORTALS = [
  { x: 4, z: 5, w: 2, h: 2.6, to: [MAP2.x, 0, MAP2.z + 8.5], label: 'LE TERRIER', color: '#e8590c' },
  { x: MAP2.x, z: MAP2.z + 11.2, w: 2, h: 2.6, to: [4, 0, 2.6], label: 'LOBBY', color: '#7048e8' },
  { x: -9, z: 2, w: 2, h: 2.6, to: [MAP3.x, 0, MAP3.z + 14.5], label: 'LA FORET', color: '#2f9e44' },
  { x: MAP3.x, z: MAP3.z + 17.2, w: 2, h: 2.6, to: [-9, 0, -0.4], label: 'LOBBY', color: '#7048e8' },
  { x: MAP4.x, z: MAP4.z + 8.6, w: 2, h: 2.6, to: [-1.95, 0, -0.6], label: 'LOBBY', color: '#7048e8' },   // retour au clavier
];
// les cadres des portails ne font pas partie de la carte fixe : ils disparaissent en Be the monster
export const PORTAL_BLOCKS = [];
PORTALS.forEach(p => {
  PORTAL_BLOCKS.push([p.x - p.w / 2 - 0.2, p.h / 2, p.z, 0.4, p.h, 0.4, ...GOLD]);   // montants
  PORTAL_BLOCKS.push([p.x + p.w / 2 + 0.2, p.h / 2, p.z, 0.4, p.h, 0.4, ...GOLD]);
  PORTAL_BLOCKS.push([p.x, p.h + 0.2, p.z, p.w + 0.8, 0.4, 0.4, ...GOLD]);            // linteau
});

// ---------- Le mannequin (un gorille debout dans le lobby, qu'on peut attraper) ----------
// pos = point au sol sous lui ; yaw = vers où il regarde (ici vers le point de départ)
export const DUMMY = { pos: [1.5, 0.02, -2.5], yaw: Math.atan2(-1.5, 2.5) };

// ---------- L'ordinateur du lobby : un bureau avec un clavier pour entrer le code d'une salle ----------
// x, z = centre du bureau ; top = hauteur du dessus ; on tape les touches avec les mains-boules
export const KEYPAD = { x: -1.95, z: -2.3, top: 0.75, size: 0.8, width: 2.2 };   // le grand clavier (clavier.glb)
add(KEYPAD.x, KEYPAD.top / 2, KEYPAD.z, KEYPAD.width, KEYPAD.top, KEYPAD.size, ROCK);
// le clavier fait de Blender (outils/clavier_jeu.py) : 2,06 × 0,55 m, centré sur le bureau ;
// h = hauteur du bloc invisible sur lequel la main se pose (juste sous le dessus des touches)
export const KEYBOARD = { x: KEYPAD.x, z: KEYPAD.z, w: 2.064, d: 0.552, h: 0.118, offsetX: 0.036 };

// ---------- Le tableau des scores (à droite de l'ordinateur), tourné vers le départ ----------
export const BOARD = { x: 0.9, z: -3.4, y: 1.7, w: 1.8, h: 1.2 };
add(BOARD.x, (BOARD.y - BOARD.h / 2) / 2, BOARD.z - 0.08, 0.12, BOARD.y - BOARD.h / 2, 0.12, ROCK);   // le pied

// ---------- Le petit bureau des modes de jeu (à gauche de l'ordinateur) : BE THE MONSTER / INFECTION ----------
export const MODE_DESK = { x: -3.75, z: -2.3, top: 0.75, width: 0.9, size: 0.7 };
add(MODE_DESK.x, MODE_DESK.top / 2, MODE_DESK.z, MODE_DESK.width, MODE_DESK.top, MODE_DESK.size, PINK);

// ---------- Le petit bureau du choix du monstre (à gauche du pupitre des modes) ----------
export const SKIN_DESK = { x: -4.85, z: -2.3, top: 0.75, width: 0.6, size: 0.6 };
add(SKIN_DESK.x, SKIN_DESK.top / 2, SKIN_DESK.z, SKIN_DESK.width, SKIN_DESK.top, SKIN_DESK.size, PINK);

export function solidOf([cx, cy, cz, sx, sy, sz], V3) {
  return { min: new V3(cx - sx / 2, cy - sy / 2, cz - sz / 2), max: new V3(cx + sx / 2, cy + sy / 2, cz + sz / 2) };
}
