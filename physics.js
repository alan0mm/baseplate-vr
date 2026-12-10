// Physique de Baseplate VR, séparée du rendu pour pouvoir la tester (voir test.html).
// Tout se passe dans l'espace du monde ; le joueur = rig (position) + tête et mains locales.
import * as THREE from 'three';

// ---------- Réglages du mouvement ----------
export const CFG = {
  GRAVITY: 9.8,         // m/s²
  HAND_RADIUS: 0.10,    // taille des mains (m)
  HEAD_RADIUS: 0.13,    // la tête est une boule qui ne traverse rien
  BODY_RADIUS: 0.18,    // le torse, sous la tête
  BODY_DROP: 0.35,      // distance tête → centre du torse
  JUMP_MULT: 1.1,       // force du lancer quand on lâche (comme GorillaLocomotion)
  MAX_SPEED: 6.5,       // vitesse max après un lancer (m/s) (comme GorillaLocomotion)
  MAX_FALL: 25.0,       // vitesse de chute max (m/s)
  AIR_DRAG: 0,          // pas de frein en l'air (comme GorillaLocomotion)
  GROUND_DRAG: 6.0,     // frein quand le corps glisse au sol
  BOUNCE: 0.15,         // rebond du corps sur les murs ; jamais sur le sol
  HISTORY: 6,           // images utilisées pour calculer l'élan
  FLOOR_MIN_UP: 0.6,    // une surface « porte » si elle est tournée vers le haut
  CEILING_MAX: 0.3,     // tournée vers le bas au-delà de ça = plafond (aucune prise)
  WALL_GRIP_TIME: 1.0,  // prise totale aux murs (s) avant de devoir retoucher le sol
  WALL_STEP: 0.1,       // le compteur de mur avance par pas de 0,1 s
  WALL_JUMP_COST: 0.1,  // chaque saut de mur enlève 0,1 s au compteur (1 s → 0,9 → 0,8…)
  SLIDE_TIME: 0.2,      // la glisse dure 0,2 s…
  SLIDE_DECAY: 1.0,     // …pendant laquelle elle ralentit à peine
  STOP_DECAY: 20.0,     // puis la friction revient très vite
  RUN_CARRY: true,      // en courant (mains qui alternent), on garde l'élan en retouchant le sol
  RUN_MIN_SPEED: 1.5,   // m/s : en dessous, poser la main arrête net comme avant
  SLIDE_MIN_SPEED: 12.0,// bras plus rapide que ça en touchant le sol → on glisse
  NO_SLIDE_SPEED: 2.0,  // main posée au sol à moins de 2 m/s (par rapport au corps) → elle tient, jamais de glisse
  LIFT_SPEED: 0.2,      // main qui remonte plus vite que ça → elle lâche le sol
  MAX_STEP: 0.06,       // le corps n'avance jamais de plus que ça d'un coup (anti-traversée)
  LEDGE_RELEASE: true,  // une main qui glisse au-delà du bord lâche
  CLIP_DRIVEN: true,    // l'élan ne pousse pas dans les obstacles
  // idées reprises de GorillaLocomotion (Another Axiom, licence MIT) :
  BODY_HISTORY: true,   // l'élan = comment le corps a VRAIMENT bougé sous les mains (pas ce que la main voulait)
  LAUNCH_MIN: 0.4,      // m/s : en dessous, lâcher ne lance pas (pas de petite dérive)
  UNSTICK_DIST: 1.0,    // main tirée à plus d'1 m de sa prise (à travers un mur…) → elle lâche
  MAX_ARM: 1.5,         // une main ne s'éloigne jamais de plus de 1,5 m de la tête
  // v31 : murs et sauts plus proches de GorillaLocomotion
  STICK_MARGIN: 0.04,   // une main accrochée tient tant qu'on ne la tire pas à plus de 4 cm de la surface (les mains tremblent en VR)
  WALL_SLIDE_MAX: 1.2,  // prise au mur finie : la main contre le mur freine la chute (on glisse à 1,2 m/s au plus)…
  WALL_SLIDE_DRAG: 3.0, // …et freine aussi sur les côtés
  WALL_PUSH: true,      // pendant la glisse, pousser le mur avec la main relance (saut de mur)
  HISTORY_WEIGHTED: false, // l'élan : les dernières images comptent plus (le saut suit le geste de la fin)
};
// l'ancienne physique (avant les tests), pour comparer
export const LEGACY = { ...CFG, MAX_STEP: 1e9, MAX_FALL: 1e9, LEDGE_RELEASE: false, CLIP_DRIVEN: false,
  BODY_HISTORY: false, LAUNCH_MIN: 0, UNSTICK_DIST: 1e9, MAX_ARM: 1e9,
  STICK_MARGIN: 0.01, WALL_SLIDE_MAX: 1e9, WALL_SLIDE_DRAG: 0, WALL_PUSH: false, HISTORY_WEIGHTED: false };

// ---------- Collision boule ↔ boîte ----------
const _q = new THREE.Vector3(), _d = new THREE.Vector3();
export function sphereBox(p, r, b) {
  _q.set(
    THREE.MathUtils.clamp(p.x, b.min.x, b.max.x),
    THREE.MathUtils.clamp(p.y, b.min.y, b.max.y),
    THREE.MathUtils.clamp(p.z, b.min.z, b.max.z)
  );
  _d.subVectors(p, _q);
  const dist = _d.length();
  if (dist > 0) {
    if (dist >= r) return null;
    return { depth: r - dist, normal: _d.clone().divideScalar(dist), point: _q.clone() };
  }
  // centre à l'intérieur : on sort par la face la plus proche
  const faces = [
    [p.x - b.min.x, new THREE.Vector3(-1, 0, 0)], [b.max.x - p.x, new THREE.Vector3(1, 0, 0)],
    [p.y - b.min.y, new THREE.Vector3(0, -1, 0)], [b.max.y - p.y, new THREE.Vector3(0, 1, 0)],
    [p.z - b.min.z, new THREE.Vector3(0, 0, -1)], [b.max.z - p.z, new THREE.Vector3(0, 0, 1)]
  ].sort((a, c) => a[0] - c[0]);
  const [gap, n] = faces[0];
  return { depth: gap + r, normal: n, point: p.clone().addScaledVector(n, gap) };
}

// ---------- Grille de recherche : on ne teste que les blocs proches (la carte a des centaines de blocs) ----------
// Les très grands blocs (le sol) sont testés à chaque fois ; les autres sont rangés dans des cases de 4 m.
const CELL = 4, BIG = 24;
const grids = new WeakMap();
function gridOf(solids) {
  let g = grids.get(solids);
  if (g && g.n === solids.length) return g;
  g = { n: solids.length, big: [], cells: new Map() };
  for (const b of solids) {
    if (b.max.x - b.min.x > BIG || b.max.z - b.min.z > BIG) { g.big.push(b); continue; }
    for (let x = Math.floor(b.min.x / CELL); x <= Math.floor(b.max.x / CELL); x++)
      for (let z = Math.floor(b.min.z / CELL); z <= Math.floor(b.max.z / CELL); z++) {
        const k = x * 100003 + z;
        if (!g.cells.has(k)) g.cells.set(k, []);
        g.cells.get(k).push(b);
      }
  }
  grids.set(solids, g);
  return g;
}
let stamp = 0;
// le bloc le plus enfoncé dans la boule (p, r), ou null
export function deepestIn(solids, p, r) {
  const g = gridOf(solids);
  let best = null;
  for (const b of g.big) { const hit = sphereBox(p, r, b); if (hit && (!best || hit.depth > best.depth)) best = hit; }
  stamp++;
  const x0 = Math.floor((p.x - r) / CELL), x1 = Math.floor((p.x + r) / CELL);
  const z0 = Math.floor((p.z - r) / CELL), z1 = Math.floor((p.z + r) / CELL);
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const list = g.cells.get(x * 100003 + z);
    if (!list) continue;
    for (const b of list) {
      if (b._s === stamp) continue;          // déjà testé (bloc sur plusieurs cases)
      b._s = stamp;
      const hit = sphereBox(p, r, b);
      if (hit && (!best || hit.depth > best.depth)) best = hit;
    }
  }
  return best;
}

// ---------- Objet qu'on peut attraper (le mannequin) ----------
// pos = le point sous ses pieds ; quat = son orientation ; il est fait de boules (en mètres, autour de pos).
// Lâché : il tombe, rebondit un peu, glisse, puis se redresse tout seul quand il touche le sol.
export const PROP_CFG = {
  GRAVITY: 9.8, BOUNCE: 0.25, FLOOR_FRICTION: 8, RIGHTING: 5, MAX_SPEED: 15, MAX_STEP: 0.05, FLOOR_MIN_UP: 0.6,
  BALLS: [[0, 0.2, 0, 0.2], [0, 0.42, 0, 0.2], [0, 0.66, 0.01, 0.17]],   // [x, y, z, rayon]
};
// un bras arraché : pos = le bout côté épaule, le bras va vers +Y (0,71 m jusqu'au bout de la boule) ;
// il ne se redresse pas, il reste couché là où il tombe
export const ARM_CFG = {
  ...PROP_CFG, RIGHTING: 0, FLOOR_FRICTION: 6, LAY_FLAT: 6,   // posé sur un bout, il bascule à plat
  BALLS: [[0, 0.06, 0, 0.09], [0, 0.22, 0, 0.08], [0, 0.38, 0, 0.08], [0, 0.54, 0, 0.08], [0, 0.71, 0, 0.1]],
};
export function createProp(solids, pos, yaw = 0, cfg = PROP_CFG) {
  const C = cfg;
  const deepest = (p, r) => deepestIn(solids, p, r);
  const P = {
    pos: new THREE.Vector3(...pos), quat: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
    vel: new THREE.Vector3(), held: false, grounded: false,
    balls: C.BALLS.map(([x, y, z, r]) => ({ off: new THREE.Vector3(x, y, z), r })),
  };
  const _w = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _fw = new THREE.Vector3();
  // centre d'une boule dans le monde
  P.ballWorld = (b, out = new THREE.Vector3()) => out.copy(b.off).applyQuaternion(P.quat).add(P.pos);
  // distance de la surface du mannequin à un point (négatif = dedans)
  P.distanceTo = p => Math.min(...P.balls.map(b => P.ballWorld(b, _w).distanceTo(p) - b.r));
  // sort le mannequin des blocs ; renvoie true s'il est posé sur un sol
  function resolve() {
    let grounded = false;
    for (let pass = 0; pass < 6; pass++) {
      let worst = null;
      for (const b of P.balls) {
        const hit = deepest(P.ballWorld(b, _w), b.r);
        if (hit && hit.depth > 1e-5 && (!worst || hit.depth > worst.depth)) worst = hit;
      }
      if (!worst) break;
      P.pos.addScaledVector(worst.normal, worst.depth);
      const into = P.vel.dot(worst.normal);
      if (into < 0) P.vel.addScaledVector(worst.normal, -into * (1 + (into < -1 ? C.BOUNCE : 0)));
      if (worst.normal.y >= C.FLOOR_MIN_UP) grounded = true;
    }
    return grounded;
  }
  P.step = dt => {
    dt = Math.min(dt, 1 / 30);
    if (P.held) { P.grounded = false; return P; }
    P.vel.y -= C.GRAVITY * dt;
    if (P.vel.length() > C.MAX_SPEED) P.vel.setLength(C.MAX_SPEED);
    const move = P.vel.clone().multiplyScalar(dt);
    const n = Math.max(1, Math.ceil(move.length() / C.MAX_STEP));
    move.divideScalar(n);
    let grounded = false;
    for (let i = 0; i < n; i++) { P.pos.add(move); if (resolve()) grounded = true; }
    P.grounded = grounded;
    if (grounded) {
      const f = Math.exp(-C.FLOOR_FRICTION * dt);
      P.vel.x *= f; P.vel.z *= f;
      if (P.vel.lengthSq() < 0.0025) P.vel.set(0, 0, 0);
      // se redresser : garder la direction du regard, remettre la tête en haut
      _fw.set(0, 0, 1).applyQuaternion(P.quat); _fw.y = 0;
      if (_fw.lengthSq() < 1e-4) _fw.set(0, 1, 0).applyQuaternion(P.quat).setY(0);   // couché sur le dos/ventre
      if (_fw.lengthSq() < 1e-6) _fw.set(0, 0, 1);
      const upright = new THREE.Quaternion().setFromAxisAngle(_up, Math.atan2(_fw.x, _fw.z));
      if (C.RIGHTING) P.quat.slerp(upright, 1 - Math.exp(-C.RIGHTING * dt));
      if (C.LAY_FLAT) {
        // bascule autour de son milieu pour se coucher (son axe Y devient horizontal)
        const mid = P.balls[P.balls.length >> 1];
        const center = P.ballWorld(mid, new THREE.Vector3());
        const axis = _w.set(0, 1, 0).applyQuaternion(P.quat);
        const flat = axis.clone().setY(0);
        if (flat.lengthSq() < 1e-6) flat.set(1, 0, 0).applyQuaternion(P.quat).setY(0);
        if (flat.lengthSq() < 1e-6) flat.set(1, 0, 0);
        const lie = new THREE.Quaternion().setFromUnitVectors(axis, flat.normalize()).multiply(P.quat);
        P.quat.slerp(lie, 1 - Math.exp(-C.LAY_FLAT * dt));
        P.pos.copy(center).sub(_w.copy(mid.off).applyQuaternion(P.quat));
      }
      resolve();
    }
    return P;
  };
  // lâcher avec une vitesse (celle de la main)
  P.release = v => { P.held = false; P.vel.copy(v); if (P.vel.length() > C.MAX_SPEED) P.vel.setLength(C.MAX_SPEED); };
  // à quel point il penche (radians, 0 = bien droit)
  P.tilt = () => _w.set(0, 1, 0).applyQuaternion(P.quat).angleTo(_up);
  P.deepest = deepest;
  return P;
}

export function createPhysics(solids, cfg = CFG) {
  const C = cfg;
  const deepest = (p, r) => deepestIn(solids, p, r);

  const S = {
    rig: new THREE.Vector3(),
    velocity: new THREE.Vector3(),
    history: [],
    slideLeft: 0,
    wallCounter: 0, wallTick: 0, wallJumps: 0,
    grounded: false,
    hands: [0, 1].map(() => ({
      anchored: false, kind: null, touching: false, vel: new THREE.Vector3(),
      anchor: new THREE.Vector3(), normal: new THREE.Vector3(), display: new THREE.Vector3(),
      world: new THREE.Vector3(), prev: new THREE.Vector3(), prevLocal: new THREE.Vector3(), hasPrev: false
    })),
    deepest,
  };
  const head = new THREE.Vector3(), torso = new THREE.Vector3(), tmp = new THREE.Vector3();
  const wallLimit = () => Math.max(0, C.WALL_GRIP_TIME - S.wallJumps * C.WALL_JUMP_COST);
  const resetWall = () => { S.wallCounter = 0; S.wallTick = 0; S.wallJumps = 0; };
  const floorFriction = dt => {
    if (S.slideLeft > 0) { S.slideLeft -= dt; return Math.exp(-C.SLIDE_DECAY * dt); }
    return Math.exp(-C.STOP_DECAY * dt);
  };

  // pousse le corps (tête + torse) hors des blocs ; renvoie les normales touchées
  function resolveBody(headLocal) {
    const normals = [];
    for (let pass = 0; pass < 8; pass++) {
      let moved = false;
      head.copy(headLocal).add(S.rig);
      torso.copy(head); torso.y -= C.BODY_DROP;
      for (const [p, r] of [[head, C.HEAD_RADIUS], [torso, C.BODY_RADIUS]]) {
        const hit = deepest(p, r);
        if (!hit || hit.depth < 1e-5) continue;
        S.rig.addScaledVector(hit.normal, hit.depth);
        const into = S.velocity.dot(hit.normal);
        const isFloor = hit.normal.y >= C.FLOOR_MIN_UP;
        const bounce = isFloor ? 0 : C.BOUNCE;
        if (into < 0) S.velocity.addScaledVector(hit.normal, -into * (1 + bounce));
        normals.push(hit.normal);
        moved = true;
        break; // recalculer après chaque correction
      }
      if (!moved) break;
    }
    return normals;
  }

  // déplace le corps de `delta` par petits pas, en résolvant les collisions à chaque pas
  function moveBody(delta, headLocal, normals) {
    const n = Math.max(1, Math.ceil(delta.length() / C.MAX_STEP));
    tmp.copy(delta).divideScalar(n);
    const stepV = tmp.clone();
    for (let i = 0; i < n; i++) {
      S.rig.add(stepV);
      for (const nn of resolveBody(headLocal)) normals.push(nn);
    }
  }

  function respawn() {
    S.rig.set(0, 0, 0);
    S.velocity.set(0, 0, 0);
    S.history.length = 0;
    S.hands.forEach(h => { h.anchored = false; h.hasPrev = false; });
    resetWall();
  }

  // dt en secondes ; headLocal = tête dans le rig ; handLocals = [main gauche, main droite] dans le rig
  function step(dt, headLocal, handLocals) {
    dt = Math.min(dt, 1 / 30);
    const hands = S.hands;
    // bras de longueur limitée : la main reste à MAX_ARM de la tête au plus
    handLocals = handLocals.map(l => {
      const d = l.distanceTo(headLocal);
      return d > C.MAX_ARM ? headLocal.clone().lerp(l, C.MAX_ARM / d) : l;
    });
    head.copy(headLocal).add(S.rig);
    const surfaceKind = (n, p) => {
      if (n.y >= C.FLOOR_MIN_UP) return p.y < head.y - 0.2 ? 'floor' : null;
      if (n.y > -C.CEILING_MAX) return 'wall';
      return null;
    };
    // une prise au sol tient seulement s'il y a encore du sol sous la main
    const supported = h => {
      tmp.copy(h.anchor).addScaledVector(h.normal, -C.HAND_RADIUS * 0.5);
      return !!deepest(tmp, C.HAND_RADIUS * 0.6);
    };

    hands.forEach(h => {
      if (h.anchored && h.kind === 'floor' && surfaceKind(h.normal, h.anchor) !== 'floor') h.anchored = false;
    });

    if (hands.some(h => h.anchored && h.kind === 'wall')) {
      S.wallTick += dt;
      while (S.wallTick >= C.WALL_STEP) { S.wallTick -= C.WALL_STEP; S.wallCounter += C.WALL_STEP; }
      if (S.wallCounter >= wallLimit() - 1e-6) {
        hands.forEach(h => { if (h.anchored && h.kind === 'wall') h.anchored = false; });
      }
    }

    // 1. D'ABORD les mains
    const push = new THREE.Vector3();
    let pushCount = 0;
    const driven = new THREE.Vector3();
    let drivenCount = 0;
    let floorTouch = false;
    let wallSlide = false;

    hands.forEach((h, i) => {
      const local = handLocals[i];
      h.world.copy(local).add(S.rig);
      if (h.hasPrev) h.vel.lerp(tmp.copy(local).sub(h.prevLocal).divideScalar(dt), 0.5);
      const handVel = h.vel;
      const lifting = handVel.y > C.LIFT_SPEED;
      const wasTouching = h.touching;
      h.touching = false;

      if (h.anchored) {
        tmp.subVectors(h.world, h.anchor);
        const away = tmp.dot(h.normal);
        if (away > C.STICK_MARGIN || (h.kind === 'floor' && lifting) || tmp.length() > C.UNSTICK_DIST) {
          h.anchored = false;
          if (h.kind === 'wall') S.wallJumps++;
        } else {
          // main un peu décollée (moins de STICK_MARGIN) : elle tient, mais ne tire pas le corps vers la surface
          if (away > 0) tmp.addScaledVector(h.normal, -away);
          push.add(tmp.clone().negate());
          driven.sub(tmp);
          drivenCount++;
          pushCount++;
          h.touching = true;
        }
      }

      if (!h.anchored) {
        let hit = deepest(h.world, C.HAND_RADIUS);
        if (!hit && h.hasPrev) {
          const steps = Math.ceil(h.prev.distanceTo(h.world) / C.HAND_RADIUS);
          for (let s = 1; s < steps && !hit; s++) {
            tmp.lerpVectors(h.prev, h.world, s / steps);
            hit = deepest(tmp, C.HAND_RADIUS);
          }
        }
        if (hit) {
          h.touching = true;
          h.normal.copy(hit.normal);
          const surface = hit.point.clone().addScaledVector(hit.normal, C.HAND_RADIUS);
          const kind = surfaceKind(h.normal, surface);
          if (kind === 'floor') { resetWall(); floorTouch = true; }

          const along = handVel.clone().addScaledVector(h.normal, -handVel.dot(h.normal));
          const fast = along.length() > C.SLIDE_MIN_SPEED;
          const slow = handVel.length() < C.NO_SLIDE_SPEED;     // h.vel = vitesse de la main par rapport au corps
          const gripFloor = kind === 'floor' && (slow || (!fast && !lifting));
          const gripWall = kind === 'wall' && S.wallCounter < wallLimit() - 1e-6;

          if (gripFloor || gripWall) {
            h.anchored = true;
            h.kind = kind;
            h.anchor.copy(surface);
            push.add(tmp.subVectors(surface, h.world));
            if (kind === 'wall') S.velocity.set(0, 0, 0);
            else if (!wasTouching) {
              // course : la main qui retape le sol garde l'élan (sinon chaque pas freinerait net)
              // …mais seulement si la main tape vite (≥ 2 m/s) : une main posée doucement arrête le corps, pas de glisse
              const run = C.RUN_CARRY && Math.hypot(S.velocity.x, S.velocity.z) > C.RUN_MIN_SPEED && !slow;
              if (run) { S.velocity.y = 0; S.slideLeft = C.SLIDE_TIME; }
              else { S.velocity.set(0, 0, 0); S.slideLeft = 0; }
            }
          } else {
            if (kind === 'floor' && fast && !wasTouching) {
              S.velocity.x = -along.x; S.velocity.z = -along.z;
              S.slideLeft = C.SLIDE_TIME;
            }
            const depth = tmp.subVectors(surface, h.world).dot(h.normal);
            if (depth > 0) push.addScaledVector(h.normal, depth);
            const into = S.velocity.dot(h.normal);
            if (into < 0) S.velocity.addScaledVector(h.normal, -into);
            if (kind === 'wall') {
              wallSlide = true;                       // plus de prise : la main frotte le mur (on glisse)
              // la main pousse le mur → c'est un geste : il compte pour l'élan (on part en arrière en lâchant)
              if (C.WALL_PUSH && depth > 0 && handVel.dot(h.normal) < -0.3) {
                driven.addScaledVector(h.normal, depth);
                drivenCount++;
              }
            }
          }
          pushCount++;
        }
      }
    });

    const normals = [];
    const actual = new THREE.Vector3();
    if (pushCount > 0) {
      push.divideScalar(pushCount);
      driven.divideScalar(pushCount);
      const before = S.rig.clone();
      moveBody(push, headLocal, normals);
      actual.subVectors(S.rig, before);            // ce que les mains ont vraiment fait bouger le corps
    }

    // 2. ENSUITE la vitesse du joueur
    const anyGrip = hands.some(h => h.anchored);
    const onWall = hands.some(h => h.anchored && h.kind === 'wall');
    if (!anyGrip) {
      S.velocity.y = Math.max(S.velocity.y - C.GRAVITY * dt, -C.MAX_FALL);
      const drag = Math.max(0, 1 - C.AIR_DRAG * dt);
      S.velocity.x *= drag; S.velocity.z *= drag;
      if (wallSlide) {                              // glisse contre le mur : la chute est freinée
        if (S.velocity.y < -C.WALL_SLIDE_MAX) S.velocity.y = -C.WALL_SLIDE_MAX;
        const f = Math.exp(-C.WALL_SLIDE_DRAG * dt);
        S.velocity.x *= f; S.velocity.z *= f;
      }
      moveBody(S.velocity.clone().multiplyScalar(dt), headLocal, normals);
    } else if (onWall) {
      S.velocity.set(0, 0, 0);
    } else {
      S.velocity.multiplyScalar(floorFriction(dt));
      if (S.velocity.lengthSq() < 0.0004) S.velocity.set(0, 0, 0);
      const slide = S.velocity.clone().multiplyScalar(dt);
      const from = S.rig.clone();
      moveBody(slide, headLocal, normals);
      const moved = S.rig.clone().sub(from);
      hands.forEach(h => {
        if (!h.anchored) return;
        h.anchor.add(moved);                       // la main glisse avec le corps…
        if (C.LEDGE_RELEASE && h.kind === 'floor' && !supported(h)) h.anchored = false; // …mais lâche au bord du vide
      });
    }

    if (floorTouch && !anyGrip) {
      const f = floorFriction(dt);
      S.velocity.x *= f; S.velocity.z *= f;
    }

    for (const nn of resolveBody(headLocal)) normals.push(nn);
    S.grounded = normals.some(n => n.y >= C.FLOOR_MIN_UP);
    if (S.grounded) resetWall();
    if (S.grounded && !anyGrip) {
      const f = Math.max(0, 1 - C.GROUND_DRAG * dt);
      S.velocity.x *= f; S.velocity.z *= f;
    }

    // l'élan ne garde pas la part du geste qui rentrait dans un obstacle
    if (C.CLIP_DRIVEN) for (const n of normals) {
      const into = driven.dot(n);
      if (into < 0) driven.addScaledVector(n, -into);
    }

    // 3. Élan : on pousse, on lâche, on est lancé.
    if (drivenCount > 0) {
      S.history.push((C.BODY_HISTORY ? actual : driven).divideScalar(dt));
      if (S.history.length > C.HISTORY) S.history.shift();
    } else if (S.history.length) {
      const launch = new THREE.Vector3();
      let wsum = 0;
      S.history.forEach((v, i) => { const w = C.HISTORY_WEIGHTED ? i + 1 : 1; launch.addScaledVector(v, w); wsum += w; });   // la plus récente pèse le plus
      launch.divideScalar(wsum);
      if (launch.length() < C.LAUNCH_MIN) launch.set(0, 0, 0);   // geste trop lent : on ne lance pas
      launch.multiplyScalar(C.JUMP_MULT);
      // (comme GorillaLocomotion : la vitesse du lancer remplace l'ancienne, elle ne s'ajoute pas)
      if (launch.length() > C.MAX_SPEED) launch.setLength(C.MAX_SPEED);
      S.velocity.copy(launch);
      S.history.length = 0;
    }

    // 4. Position affichée des mains (jamais dans un bloc)
    hands.forEach((h, i) => {
      if (h.anchored) {
        h.display.copy(h.anchor);
      } else {
        h.display.copy(handLocals[i]).add(S.rig);
        for (let k = 0; k < 3; k++) {
          const hit = deepest(h.display, C.HAND_RADIUS);
          if (!hit) break;
          h.display.addScaledVector(hit.normal, hit.depth);
        }
      }
      h.prevLocal.copy(handLocals[i]);
      h.prev.copy(h.prevLocal).add(S.rig);
      h.hasPrev = true;
    });

    if (S.rig.y < -25) respawn();
    return S;
  }

  return { S, step, respawn, deepest };
}
