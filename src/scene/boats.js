import * as THREE from 'three';
import { CHANNEL_X, TIER_Z } from './channels.js';
import { makeTextSprite } from './labels.js';

function buildSkiffMesh(isPip) {
  const root = new THREE.Group();

  // Main Hull
  const hullColor = isPip ? 0x264b47 : 0x1e404a;
  const hullMat = new THREE.MeshStandardMaterial({
    color: hullColor,
    roughness: 0.55,
    metalness: 0.25,
  });
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(isPip ? 1.25 : 1.0, 0.38, isPip ? 2.25 : 2.45),
    hullMat
  );
  hull.position.y = 0.16;
  root.add(hull);

  // Tapered Bow
  const bow = new THREE.Mesh(new THREE.ConeGeometry(isPip ? 0.68 : 0.54, 0.95, 4), hullMat);
  bow.rotation.x = -Math.PI / 2;
  bow.rotation.z = Math.PI / 4;
  bow.scale.set(1, 1, 0.4);
  bow.position.set(0, 0.18, -1.5);
  root.add(bow);

  // Cabin silhouette: Noor = angular hood; Pip = round cap
  const cabinMat = new THREE.MeshStandardMaterial({
    color: isPip ? 0x86d5bf : 0xffd59e,
    roughness: 0.45,
    metalness: 0.15,
  });
  const cabin = isPip
    ? new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), cabinMat)
    : new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.72, 4), cabinMat);
  cabin.position.set(0, isPip ? 0.36 : 0.62, 0.2);
  if (!isPip) cabin.rotation.y = Math.PI / 4;
  root.add(cabin);

  // Warm Lantern & Forward Searchlight Cone
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffae54 });
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), lanternMat);
  lantern.position.set(0, 0.62, -0.95);
  root.add(lantern);

  const searchGeo = new THREE.ConeGeometry(0.85, 3.6, 12, 1, true);
  searchGeo.translate(0, -1.8, 0);
  searchGeo.rotateX(Math.PI / 2);
  const searchMat = new THREE.MeshBasicMaterial({
    color: 0xffae54,
    transparent: true,
    opacity: 0.13,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const searchCone = new THREE.Mesh(searchGeo, searchMat);
  searchCone.position.set(0, 0.55, -1.05);
  root.add(searchCone);

  const light = new THREE.PointLight(0xffae54, 7.5, 12, 1.5);
  light.position.set(0, 0.9, -0.95);
  root.add(light);

  // Active-turn halo ring beneath skiff
  const haloMat = new THREE.MeshBasicMaterial({
    color: isPip ? 0x86d5bf : 0xffae54,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const halo = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.42, 28), haloMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.05;
  root.add(halo);

  // Floating Name Sprite ("NOOR" / "PIP")
  const label = makeTextSprite(isPip ? 'PIP' : 'NOOR', {
    color: isPip ? '#86d5bf' : '#ffae54',
    border: isPip ? '#86d5bf' : '#ffae54',
    scale: 2.3,
  });
  label.position.set(0, 2.05, 0);
  root.add(label);

  // Expanding water wake
  const wakeMat = new THREE.MeshBasicMaterial({
    color: isPip ? 0x86d5bf : 0xffae54,
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const wake = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.6, 8, 1, true), wakeMat);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, 0.04, 2.15);
  root.add(wake);

  return {
    root,
    lanternMat,
    searchMat,
    light,
    halo,
    haloMat,
    wakeMat,
    target: new THREE.Vector3(isPip ? 2.6 : -2.6, 0.05, 9.2),
    sunk: false,
    docked: false,
    active: false,
  };
}

/**
 * Manages the 3D Noor & Pip skiffs + glowing 3D preview trajectory path.
 */
export function createBoats(scene) {
  const noor = buildSkiffMesh(false);
  const pip = buildSkiffMesh(true);
  noor.root.position.copy(noor.target);
  pip.root.position.copy(pip.target);
  scene.add(noor.root);
  scene.add(pip.root);

  // Glowing 3D preview path curve from active boat to previewed buoy
  const pathPoints = 20;
  const pathGeo = new THREE.BufferGeometry();
  pathGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((pathPoints + 1) * 3), 3));
  const pathMat = new THREE.LineBasicMaterial({
    color: 0xffae54,
    transparent: true,
    opacity: 0,
  });
  const previewPath = new THREE.Line(pathGeo, pathMat);
  scene.add(previewPath);

  const boats = [noor, pip];
  let previewGoal = null;
  let previewIsDanger = false;

  function syncFromHistory(hist, previewRoute, isCounterfeit = false) {
    const state = hist[hist.length - 1];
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

    const activeIdx = state.dead || state.i >= 8 ? -1 : state.i % 2;
    noor.active = activeIdx === 0;
    pip.active = activeIdx === 1;

    // Noor target
    noor.sunk = Boolean(state.dead && state.i % 2 === 0);
    noor.docked = noorCrossings >= 4 && !noor.sunk;
    if (noor.sunk) {
      const doomedRoute = Number(state.map[state.i]);
      const doomedTier = Math.min(3, Math.floor(state.i / 2));
      noor.target.set(CHANNEL_X[doomedRoute], -1.35, TIER_Z[doomedTier]);
    } else if (noor.docked) {
      noor.target.set(-2.4, 0.28, -9.4);
    } else if (noorCrossings === 0) {
      noor.target.set(-2.8, 0.05, 9.2);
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
      pip.target.set(2.4, 0.28, -9.4);
    } else if (pipCrossings === 0) {
      pip.target.set(2.8, 0.05, 9.2);
    } else {
      pip.target.set(CHANNEL_X[pipRoute], 0.05, TIER_Z[pipCrossings - 1]);
    }

    // 3D Preview trajectory curve
    if (previewRoute !== null && activeIdx >= 0) {
      const tier = Math.min(3, Math.floor(state.i / 2));
      previewGoal = new THREE.Vector3(CHANNEL_X[previewRoute], 0.35, TIER_Z[tier]);
      previewIsDanger = Boolean(isCounterfeit);
    } else {
      previewGoal = null;
    }
  }

  function update(dt, t, reducedMotion) {
    const lerpRate = reducedMotion ? 1 : Math.min(1, dt * 4.0);

    boats.forEach((b, idx) => {
      const prevX = b.root.position.x;
      b.root.position.lerp(b.target, lerpRate);

      if (!b.sunk && !b.docked && !reducedMotion) {
        b.root.position.y = b.target.y + Math.sin(t * 2.4 + idx * 1.7) * 0.09;
      }

      const targetRoll = b.sunk ? 1.18 : (prevX - b.root.position.x) * 0.6;
      const targetPitch = b.sunk ? 0.42 : 0;
      b.root.rotation.z += (targetRoll - b.root.rotation.z) * Math.min(1, dt * 4.5);
      b.root.rotation.x += (targetPitch - b.root.rotation.x) * Math.min(1, dt * 4.5);

      // Active-turn pulsing halo under current boat
      if (b.active && !b.sunk) {
        const s = reducedMotion ? 1.05 : 0.95 + Math.sin(t * 4.2) * 0.14;
        b.halo.scale.setScalar(s);
        b.haloMat.opacity = 0.72;
      } else {
        b.haloMat.opacity = 0;
      }

      if (b.sunk) {
        b.lanternMat.color.setHex(0xff5a45);
        b.light.color.setHex(0xff5a45);
        b.light.intensity = reducedMotion ? 1.5 : 1.0 + Math.abs(Math.sin(t * 9)) * 2.2;
        b.searchMat.opacity = 0;
        b.wakeMat.opacity = 0.04;
      } else if (b.docked) {
        b.lanternMat.color.setHex(0x86d5bf);
        b.light.color.setHex(0x86d5bf);
        b.light.intensity = 7.5;
        b.searchMat.opacity = 0.05;
        b.wakeMat.opacity = 0.05;
      } else {
        b.lanternMat.color.setHex(0xffae54);
        b.light.color.setHex(0xffae54);
        b.light.intensity = b.active ? 9.0 : 5.5;
        b.searchMat.opacity = b.active ? 0.18 : 0.09;
        b.wakeMat.opacity = 0.3;
      }
    });

    // Render glowing 3D preview curve from active boat to selected buoy
    const activeBoat = boats.find((b) => b.active);
    if (previewGoal && activeBoat) {
      const startPos = activeBoat.root.position;
      const pos = pathGeo.attributes.position;
      for (let k = 0; k <= pathPoints; k++) {
        const u = k / pathPoints;
        const x = THREE.MathUtils.lerp(startPos.x, previewGoal.x, u);
        const z = THREE.MathUtils.lerp(startPos.z, previewGoal.z, u);
        const y = 0.35 + Math.sin(u * Math.PI) * 0.75;
        pos.setXYZ(k, x, y, z);
      }
      pos.needsUpdate = true;
      pathMat.color.setHex(previewIsDanger ? 0xff7b63 : 0xffae54);
      pathMat.opacity = 0.88;
    } else {
      pathMat.opacity = 0;
    }
  }

  return { noor, pip, syncFromHistory, update };
}
