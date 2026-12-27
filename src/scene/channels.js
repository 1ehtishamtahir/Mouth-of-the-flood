import * as THREE from 'three';
import { makeTextSprite } from './labels.js';

export const CHANNEL_X = [-5.2, 0, 5.2]; // 0: Bell, 1: Mill, 2: Jetty
export const TIER_Z = [6.4, 2.2, -2.0, -6.2]; // Crossings 1..4 toward lighthouse
const CHANNEL_LABELS = ['[1] BELL', '[2] MILL', '[3] JETTY'];

/**
 * Creates 3D Bell / Mill / Jetty channel markers (4 tiers x 3 channels)
 * with raycastable hit targets, counterfeit interference arc & jammer shockwave FX.
 */
export function createChannels(scene) {
  const group = new THREE.Group();
  scene.add(group);

  const buoys = []; // buoys[tier][route]
  const pickTargets = []; // invisible larger click spheres for easy 3D picking
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x102c2c,
    roughness: 0.7,
    metalness: 0.3,
  });

  // Submerged channel guide rails
  for (let r = 0; r < 3; r++) {
    const laneGeo = new THREE.PlaneGeometry(0.16, 15.8);
    laneGeo.rotateX(-Math.PI / 2);
    const laneMat = new THREE.MeshBasicMaterial({
      color: 0x345854,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const lane = new THREE.Mesh(laneGeo, laneMat);
    lane.position.set(CHANNEL_X[r], -0.02, 0.1);
    group.add(lane);

    // Floating 3D channel signpost at the entrance of each waterway
    const sign = makeTextSprite(CHANNEL_LABELS[r], {
      color: '#f6efd6',
      border: '#86d5bf',
      scale: 2.05,
    });
    sign.position.set(CHANNEL_X[r], 1.45, 7.6);
    group.add(sign);
  }

  // Floating "FLOODED" hazard tag that snaps above the current turn's blocked buoy
  const floodedTag = makeTextSprite('✕ FLOODED', {
    color: '#ff9878',
    bg: 'rgba(58,20,18,0.92)',
    border: '#ff5a45',
    scale: 1.9,
  });
  floodedTag.visible = false;
  group.add(floodedTag);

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
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 12), beaconMat);
      beacon.position.y = 1.05;
      bGroup.add(beacon);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x86d5bf,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.58, 22), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.03;
      bGroup.add(ring);

      // Generous invisible hit sphere for direct 3D mouse clicking
      const hitMesh = new THREE.Mesh(
        new THREE.SphereGeometry(1.15, 8, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.y = 0.65;
      hitMesh.userData = { tier, route: r };
      bGroup.add(hitMesh);
      pickTargets.push(hitMesh);

      group.add(bGroup);
      buoys[tier][r] = { group: bGroup, beaconMat, ringMat, state: 'idle', tier, route: r };
    }
  }

  // Counterfeit Danger Pulse Ring & 3D Radio Interference Arc
  const spliceRingMat = new THREE.MeshBasicMaterial({
    color: 0xff5a45,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const spliceRing = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.18, 28), spliceRingMat);
  spliceRing.rotation.x = -Math.PI / 2;
  spliceRing.position.y = 0.09;
  group.add(spliceRing);

  const spliceLight = new THREE.PointLight(0xff4a36, 0, 14, 1.5);
  spliceLight.position.y = 1.6;
  group.add(spliceLight);

  // Curved glowing counterfeit signal arc from Station 08 foreground to threatened buoy
  const arcSegments = 28;
  const arcGeo = new THREE.BufferGeometry();
  arcGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((arcSegments + 1) * 3), 3));
  const arcMat = new THREE.LineBasicMaterial({
    color: 0xff6e54,
    transparent: true,
    opacity: 0,
  });
  const spliceArc = new THREE.Line(arcGeo, arcMat);
  group.add(spliceArc);

  // Jammer Shockwave Ring
  const jamRingMat = new THREE.MeshBasicMaterial({
    color: 0xffae54,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const jamRing = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.4, 36), jamRingMat);
  jamRing.rotation.x = -Math.PI / 2;
  jamRing.position.set(0, 0.14, 1.0);
  group.add(jamRing);

  let jamWaveProgress = 1;
  let spliceActive = false;
  let activeTier = 0;
  let activeBlocked = -1;
  let hoveredRoute = null;
  let spliceTargetPos = new THREE.Vector3(0, 1.0, 0);

  function triggerJamWave() {
    jamWaveProgress = 0;
  }

  function setHoveredRoute(route) {
    hoveredRoute = route;
  }

  function isRouteClickable(tier, route) {
    return tier === activeTier && route !== activeBlocked;
  }

  function sync(state, previewRoute, isCounterfeit) {
    activeTier = Math.min(3, Math.floor(state.i / 2));
    activeBlocked = state.i < 8 && !state.dead ? Number(state.map[state.i]) : -1;

    if (activeBlocked >= 0) {
      floodedTag.position.set(CHANNEL_X[activeBlocked], 2.25, TIER_Z[activeTier]);
      floodedTag.visible = true;
    } else {
      floodedTag.visible = false;
    }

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
          if (r === activeBlocked) {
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
            b.beaconMat.emissiveIntensity = 2.2;
            b.ringMat.color.setHex(0xffae54);
            b.ringMat.opacity = 0.85;
          } else {
            b.state = 'safe';
            b.beaconMat.color.setHex(0x86d5bf);
            b.beaconMat.emissive.setHex(0x1f5c52);
            b.beaconMat.emissiveIntensity = 0.95;
            b.ringMat.color.setHex(0x86d5bf);
            b.ringMat.opacity = 0.38;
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

    const targetTurn = state.dead ? state.i : state.i + 1;
    if ((isCounterfeit || state.dead) && targetTurn < 8) {
      const targetTier = Math.min(3, Math.floor(targetTurn / 2));
      const targetRoute = Number(state.map[targetTurn]);
      spliceTargetPos.set(CHANNEL_X[targetRoute], 1.1, TIER_Z[targetTier]);
      spliceRing.position.set(CHANNEL_X[targetRoute], 0.1, TIER_Z[targetTier]);
      spliceLight.position.set(CHANNEL_X[targetRoute], 1.7, TIER_Z[targetTier]);
      spliceActive = true;
    } else {
      spliceActive = false;
      spliceRingMat.opacity = 0;
      spliceLight.intensity = 0;
      arcMat.opacity = 0;
    }
  }

  function update(dt, t, reducedMotion) {
    for (let tier = 0; tier < 4; tier++) {
      for (let r = 0; r < 3; r++) {
        const b = buoys[tier][r];
        if (!reducedMotion) {
          b.group.position.y = Math.sin(t * 1.9 + tier * 1.3 + r * 2.1) * 0.08;
        } else {
          b.group.position.y = 0;
        }
        const isHovered = tier === activeTier && r === hoveredRoute && b.state !== 'blocked';
        const targetScale = isHovered ? 1.24 : 1.0;
        b.group.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), Math.min(1, dt * 10));

        if (b.state === 'blocked' && !reducedMotion) {
          b.beaconMat.emissiveIntensity = 1.4 + Math.sin(t * 5.2) * 0.7;
        }
      }
    }

    if (spliceActive) {
      const pulse = reducedMotion ? 1.15 : 1.0 + ((t * 1.4) % 1) * 1.45;
      spliceRing.scale.setScalar(pulse);
      spliceRingMat.opacity = reducedMotion ? 0.7 : Math.max(0, 0.85 * (1 - ((t * 1.4) % 1)));
      spliceLight.intensity = reducedMotion ? 5 : 4.2 + Math.sin(t * 7) * 2.5;

      // Update crackling counterfeit radio arc from foreground repeater to targeted buoy
      const pos = arcGeo.attributes.position;
      const start = new THREE.Vector3(0, 3.2, 11.5);
      for (let k = 0; k <= arcSegments; k++) {
        const u = k / arcSegments;
        const x = THREE.MathUtils.lerp(start.x, spliceTargetPos.x, u);
        const z = THREE.MathUtils.lerp(start.z, spliceTargetPos.z, u);
        const arch = Math.sin(u * Math.PI) * 3.4;
        const jitter = reducedMotion ? 0 : Math.sin(u * 22 + t * 18) * 0.16 * Math.sin(u * Math.PI);
        const y = THREE.MathUtils.lerp(start.y, spliceTargetPos.y, u) + arch + jitter;
        pos.setXYZ(k, x + jitter * 0.6, y, z);
      }
      pos.needsUpdate = true;
      arcMat.opacity = reducedMotion ? 0.7 : 0.45 + Math.abs(Math.sin(t * 9)) * 0.45;
    }

    if (jamWaveProgress < 1) {
      jamWaveProgress = Math.min(1, jamWaveProgress + dt * 1.35);
      const s = 1 + jamWaveProgress * 17;
      jamRing.scale.setScalar(s);
      jamRingMat.opacity = (1 - jamWaveProgress) * 0.88;
    } else {
      jamRingMat.opacity = 0;
    }
  }

  return {
    group,
    pickTargets,
    isRouteClickable,
    setHoveredRoute,
    sync,
    triggerJamWave,
    update,
    getSpliceTarget: () => (spliceActive ? spliceTargetPos : null),
  };
}
