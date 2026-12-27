import * as THREE from 'three';

export const CHANNEL_X = [-5.2, 0, 5.2]; // 0: Bell, 1: Mill, 2: Jetty
export const TIER_Z = [6.4, 2.2, -2.0, -6.2]; // Crossings 1..4 toward lighthouse

/**
 * Creates 3D Bell / Mill / Jetty channel markers (4 crossing tiers x 3 channels),
 * plus counterfeit danger pulse & jammer shockwave FX.
 */
export function createChannels(scene) {
  const group = new THREE.Group();
  scene.add(group);

  const buoys = []; // buoys[tier][route]
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x102c2c,
    roughness: 0.7,
    metalness: 0.3,
  });

  // Subtle submerged channel guide rails
  for (let r = 0; r < 3; r++) {
    const laneGeo = new THREE.PlaneGeometry(0.14, 15.5);
    laneGeo.rotateX(-Math.PI / 2);
    const laneMat = new THREE.MeshBasicMaterial({
      color: 0x345854,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    });
    const lane = new THREE.Mesh(laneGeo, laneMat);
    lane.position.set(CHANNEL_X[r], -0.02, 0.1);
    group.add(lane);
  }

  // 12 Buoys (4 tiers x 3 routes)
  for (let tier = 0; tier < 4; tier++) {
    buoys[tier] = [];
    for (let r = 0; r < 3; r++) {
      const bGroup = new THREE.Group();
      bGroup.position.set(CHANNEL_X[r], 0, TIER_Z[tier]);

      const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.38, 8), baseMat);
      hull.position.y = 0.08;
      bGroup.add(hull);

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.8, 6), baseMat);
      mast.position.y = 0.58;
      bGroup.add(mast);

      const beaconMat = new THREE.MeshStandardMaterial({
        color: 0x436362,
        emissive: 0x102c2c,
        emissiveIntensity: 0.8,
        roughness: 0.3,
      });
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), beaconMat);
      beacon.position.y = 1.05;
      bGroup.add(beacon);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x86d5bf,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 20), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.03;
      bGroup.add(ring);

      group.add(bGroup);
      buoys[tier][r] = { group: bGroup, beaconMat, ringMat, state: 'idle' };
    }
  }

  // Counterfeit Danger Pulse Ring (highlights waiting boat's targeted flooded buoy)
  const spliceRingMat = new THREE.MeshBasicMaterial({
    color: 0xff5a45,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const spliceRing = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.15, 28), spliceRingMat);
  spliceRing.rotation.x = -Math.PI / 2;
  spliceRing.position.y = 0.09;
  group.add(spliceRing);

  const spliceLight = new THREE.PointLight(0xff4a36, 0, 12, 1.5);
  spliceLight.position.y = 1.5;
  group.add(spliceLight);

  // Jammer Shockwave Ring (bursts outward when Jam + send cancels a forgery)
  const jamRingMat = new THREE.MeshBasicMaterial({
    color: 0xffae54,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const jamRing = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.35, 36), jamRingMat);
  jamRing.rotation.x = -Math.PI / 2;
  jamRing.position.set(0, 0.14, 1.0);
  group.add(jamRing);

  let jamWaveProgress = 1; // 0..1 when active
  let spliceActive = false;

  function triggerJamWave() {
    jamWaveProgress = 0;
  }

  function sync(state, previewRoute, isCounterfeit) {
    const activeTier = Math.min(3, Math.floor(state.i / 2));
    const currentBlocked = state.i < 8 ? Number(state.map[state.i]) : -1;

    for (let tier = 0; tier < 4; tier++) {
      for (let r = 0; r < 3; r++) {
        const b = buoys[tier][r];
        if (tier < activeTier || (state.i === 8 && !state.dead)) {
          b.state = 'cleared';
          b.beaconMat.color.setHex(0x86d5bf);
          b.beaconMat.emissive.setHex(0x2d7a67);
          b.beaconMat.emissiveIntensity = 0.9;
          b.ringMat.color.setHex(0x86d5bf);
          b.ringMat.opacity = 0.25;
        } else if (tier === activeTier && state.i < 8 && !state.dead) {
          if (r === currentBlocked) {
            b.state = 'blocked';
            b.beaconMat.color.setHex(0xff9878);
            b.beaconMat.emissive.setHex(0xd93829);
            b.beaconMat.emissiveIntensity = 1.8;
            b.ringMat.color.setHex(0xff5a45);
            b.ringMat.opacity = 0.65;
          } else if (r === previewRoute) {
            b.state = 'preview';
            b.beaconMat.color.setHex(0xffd59e);
            b.beaconMat.emissive.setHex(0xffae54);
            b.beaconMat.emissiveIntensity = 2.1;
            b.ringMat.color.setHex(0xffae54);
            b.ringMat.opacity = 0.82;
          } else {
            b.state = 'safe';
            b.beaconMat.color.setHex(0x86d5bf);
            b.beaconMat.emissive.setHex(0x1f5c52);
            b.beaconMat.emissiveIntensity = 0.95;
            b.ringMat.color.setHex(0x86d5bf);
            b.ringMat.opacity = 0.35;
          }
        } else {
          b.state = 'idle';
          b.beaconMat.color.setHex(0x3a5a59);
          b.beaconMat.emissive.setHex(0x0c2223);
          b.beaconMat.emissiveIntensity = 0.4;
          b.ringMat.color.setHex(0x436362);
          b.ringMat.opacity = 0.14;
        }
      }
    }

    // Position counterfeit danger pulse on the waiting boat's targeted flooded buoy
    const targetTurn = state.dead ? state.i : state.i + 1;
    if ((isCounterfeit || state.dead) && targetTurn < 8) {
      const targetTier = Math.min(3, Math.floor(targetTurn / 2));
      const targetRoute = Number(state.map[targetTurn]);
      spliceRing.position.set(CHANNEL_X[targetRoute], 0.1, TIER_Z[targetTier]);
      spliceLight.position.set(CHANNEL_X[targetRoute], 1.6, TIER_Z[targetTier]);
      spliceActive = true;
    } else {
      spliceActive = false;
      spliceRingMat.opacity = 0;
      spliceLight.intensity = 0;
    }
  }

  function update(dt, t, reducedMotion) {
    // Gentle buoy bobbing
    for (let tier = 0; tier < 4; tier++) {
      for (let r = 0; r < 3; r++) {
        const b = buoys[tier][r];
        if (!reducedMotion) {
          b.group.position.y = Math.sin(t * 1.9 + tier * 1.3 + r * 2.1) * 0.08;
        } else {
          b.group.position.y = 0;
        }
        if (b.state === 'blocked' && !reducedMotion) {
          b.beaconMat.emissiveIntensity = 1.4 + Math.sin(t * 5.2) * 0.7;
        }
      }
    }

    // Counterfeit danger pulse
    if (spliceActive) {
      const pulse = reducedMotion ? 1.15 : 1.0 + ((t * 1.4) % 1) * 1.4;
      spliceRing.scale.setScalar(pulse);
      spliceRingMat.opacity = reducedMotion ? 0.7 : Math.max(0, 0.85 * (1 - ((t * 1.4) % 1)));
      spliceLight.intensity = reducedMotion ? 5 : 4 + Math.sin(t * 7) * 2.5;
    }

    // Jammer shockwave expansion
    if (jamWaveProgress < 1) {
      jamWaveProgress = Math.min(1, jamWaveProgress + dt * 1.35);
      const s = 1 + jamWaveProgress * 16;
      jamRing.scale.setScalar(s);
      jamRingMat.opacity = (1 - jamWaveProgress) * 0.85;
    } else {
      jamRingMat.opacity = 0;
    }
  }

  return { group, sync, triggerJamWave, update };
}
