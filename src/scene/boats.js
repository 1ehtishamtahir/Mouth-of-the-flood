import * as THREE from 'three';
import { CHANNEL_X, TIER_Z } from './channels.js';

function buildSkiffMesh(isPip) {
  const root = new THREE.Group();

  // Hull
  const hullColor = isPip ? 0x264442 : 0x1b3b40;
  const hullMat = new THREE.MeshStandardMaterial({
    color: hullColor,
    roughness: 0.65,
    metalness: 0.2,
  });
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(isPip ? 1.15 : 0.92, 0.34, isPip ? 2.15 : 2.3),
    hullMat
  );
  hull.position.y = 0.14;
  root.add(hull);

  // Tapered bow
  const bow = new THREE.Mesh(
    new THREE.ConeGeometry(isPip ? 0.62 : 0.5, 0.9, 4),
    hullMat
  );
  bow.rotation.x = -Math.PI / 2;
  bow.rotation.z = Math.PI / 4;
  bow.scale.set(1, 1, 0.38);
  bow.position.set(0, 0.16, -1.42);
  root.add(bow);

  // Cabin silhouette: Noor = angular hood; Pip = round cap
  const cabinMat = new THREE.MeshStandardMaterial({
    color: isPip ? 0x86d5bf : 0xd9e8df,
    roughness: 0.55,
    metalness: 0.1,
  });
  const cabin = isPip
    ? new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), cabinMat)
    : new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.65, 4), cabinMat);
  cabin.position.set(0, isPip ? 0.32 : 0.58, 0.22);
  if (!isPip) cabin.rotation.y = Math.PI / 4;
  root.add(cabin);

  // Warm Amber Lantern
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffae54 });
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), lanternMat);
  lantern.position.set(0, 0.55, isPip ? 0.85 : -0.95);
  root.add(lantern);

  const light = new THREE.PointLight(0xffae54, 5.5, 9.5, 1.6);
  light.position.copy(lantern.position);
  light.position.y += 0.25;
  root.add(light);

  // Glowing wake trail behind skiff
  const wakeMat = new THREE.MeshBasicMaterial({
    color: isPip ? 0x86d5bf : 0xffae54,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const wake = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.4, 8, 1, true), wakeMat);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, 0.04, 2.05);
  root.add(wake);

  return {
    root,
    lanternMat,
    light,
    wakeMat,
    target: new THREE.Vector3(isPip ? 2.6 : -2.6, 0.05, 9.2),
    sunk: false,
    docked: false,
  };
}

/**
 * Manages the 3D Noor & Pip skiffs:
 * - Smooth movement across Bell/Mill/Jetty channels & 4 crossing tiers
 * - Dry shoreline docking at the lighthouse
 * - Capsize & sink animation on unjammed counterfeit, cleanly reversible on Rewind
 */
export function createBoats(scene) {
  const noor = buildSkiffMesh(false);
  const pip = buildSkiffMesh(true);
  noor.root.position.copy(noor.target);
  pip.root.position.copy(pip.target);
  scene.add(noor.root);
  scene.add(pip.root);

  const boats = [noor, pip];

  function syncFromHistory(hist, previewRoute) {
    const state = hist[hist.length - 1];
    // Reconstruct each boat's last crossing tier & channel from history
    let noorCrossings = 0;
    let noorRoute = 0;
    let pipCrossings = 0;
    let pipRoute = 2;

    for (let k = 1; k < hist.length; k++) {
      const snap = hist[k];
      if (snap.dead) break;
      const call = snap.tape[snap.tape.length - 1];
      if (!call) continue;
      if (call.i % 2 === 0) {
        noorCrossings++;
        noorRoute = call.route;
      } else {
        pipCrossings++;
        pipRoute = call.route;
      }
    }

    // Noor target
    noor.sunk = Boolean(state.dead && state.i % 2 === 0);
    noor.docked = noorCrossings >= 4 && !noor.sunk;
    if (noor.sunk) {
      const doomedRoute = Number(state.map[state.i]);
      const doomedTier = Math.min(3, Math.floor(state.i / 2));
      noor.target.set(CHANNEL_X[doomedRoute], -1.35, TIER_Z[doomedTier]);
    } else if (noor.docked) {
      noor.target.set(-2.4, 0.25, -9.4);
    } else if (noorCrossings === 0) {
      const x = state.i === 0 && previewRoute !== null ? CHANNEL_X[previewRoute] * 0.45 : -2.6;
      noor.target.set(x, 0.05, 9.2);
    } else {
      noor.target.set(CHANNEL_X[noorRoute], 0.05, TIER_Z[noorCrossings - 1]);
    }

    // Pip target
    pip.sunk = Boolean(state.dead && state.i % 2 === 1);
    pip.docked = pipCrossings >= 4 && !pip.sunk;
    if (pip.sunk) {
      const doomedRoute = Number(state.map[state.i]);
      const doomedTier = Math.min(3, Math.floor(state.i / 2));
      pip.target.set(CHANNEL_X[doomedRoute], -1.35, TIER_Z[doomedTier]);
    } else if (pip.docked) {
      pip.target.set(2.4, 0.25, -9.4);
    } else if (pipCrossings === 0) {
      const x = state.i === 1 && previewRoute !== null ? CHANNEL_X[previewRoute] * 0.45 : 2.6;
      pip.target.set(x, 0.05, 9.2);
    } else {
      pip.target.set(CHANNEL_X[pipRoute], 0.05, TIER_Z[pipCrossings - 1]);
    }
  }

  function update(dt, t, reducedMotion) {
    const lerpRate = reducedMotion ? 1 : Math.min(1, dt * 3.8);

    boats.forEach((b, idx) => {
      const prevX = b.root.position.x;
      b.root.position.lerp(b.target, lerpRate);

      // Gentle bobbing unless sunk or docked
      if (!b.sunk && !b.docked && !reducedMotion) {
        b.root.position.y = b.target.y + Math.sin(t * 2.4 + idx * 1.7) * 0.09;
      }

      // Capsize roll/pitch when sunk; upright when safe/rewound
      const targetRoll = b.sunk ? 1.18 : (prevX - b.root.position.x) * 0.6;
      const targetPitch = b.sunk ? 0.42 : 0;
      b.root.rotation.z += (targetRoll - b.root.rotation.z) * Math.min(1, dt * 4.5);
      b.root.rotation.x += (targetPitch - b.root.rotation.x) * Math.min(1, dt * 4.5);

      // Lantern glow state
      if (b.sunk) {
        b.lanternMat.color.setHex(0xff5a45);
        b.light.color.setHex(0xff5a45);
        b.light.intensity = reducedMotion ? 1.5 : 1.0 + Math.abs(Math.sin(t * 9)) * 2.2;
        b.wakeMat.opacity = 0.04;
      } else if (b.docked) {
        b.lanternMat.color.setHex(0x86d5bf);
        b.light.color.setHex(0x86d5bf);
        b.light.intensity = 6.5;
        b.wakeMat.opacity = 0.05;
      } else {
        b.lanternMat.color.setHex(0xffae54);
        b.light.color.setHex(0xffae54);
        b.light.intensity = 5.5;
        b.wakeMat.opacity = 0.28;
      }
    });
  }

  return { noor, pip, syncFromHistory, update };
}
