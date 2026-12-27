import * as THREE from 'three';

/**
 * Builds the midnight flooded delta environment:
 * - Vertex-animated dark petrol water plane
 * - Submerged delta rooftops, pilings & water tower
 * - Dry shoreline dock & rotating lighthouse beacon
 * - Storm rain streaks & procedural distant lightning flashes
 */
export function createWaterEnvironment(scene) {
  const group = new THREE.Group();
  scene.add(group);

  // 1. Animated Water Surface
  const waterGeo = new THREE.PlaneGeometry(76, 76, 48, 48);
  waterGeo.rotateX(-Math.PI / 2);
  const posAttr = waterGeo.attributes.position;
  const baseY = new Float32Array(posAttr.count);
  for (let i = 0; i < posAttr.count; i++) {
    baseY[i] = posAttr.getY(i);
  }

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0c454a,
    emissive: 0x052327,
    roughness: 0.22,
    metalness: 0.55,
    flatShading: true,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = -0.15;
  group.add(waterMesh);

  // 2. Dry Shoreline & Lighthouse Dock (z = -11.5)
  const dockMat = new THREE.MeshStandardMaterial({
    color: 0x244244,
    roughness: 0.8,
    metalness: 0.12,
  });
  const shoreline = new THREE.Mesh(new THREE.BoxGeometry(17, 1.3, 4.4), dockMat);
  shoreline.position.set(0, -0.25, -11.8);
  group.add(shoreline);

  const pierMat = new THREE.MeshStandardMaterial({ color: 0x243836, roughness: 0.9 });
  for (const px of [-2.4, 2.4]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 2.2), pierMat);
    pier.position.set(px, 0.22, -9.6);
    group.add(pier);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.4, 6), pierMat);
    post.position.set(px + (px < 0 ? -0.9 : 0.9), 0.9, -9.1);
    group.add(post);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffae54 })
    );
    bulb.position.set(px + (px < 0 ? -0.9 : 0.9), 1.65, -9.1);
    group.add(bulb);
  }

  // Lighthouse Tower
  const towerMat = new THREE.MeshStandardMaterial({
    color: 0x355c5e,
    roughness: 0.6,
    metalness: 0.15,
  });
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.05, 6.2, 10), towerMat);
  tower.position.set(0, 3.1, -12.2);
  group.add(tower);

  const lanternDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.58, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xffc67d })
  );
  lanternDome.position.set(0, 6.35, -12.2);
  group.add(lanternDome);

  // Rotating Lighthouse Beam
  const beaconPivot = new THREE.Group();
  beaconPivot.position.set(0, 6.35, -12.2);
  group.add(beaconPivot);

  const beamGeo = new THREE.ConeGeometry(3.4, 26, 16, 1, true);
  beamGeo.translate(0, -13, 0);
  beamGeo.rotateX(Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffae54,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.rotation.x = 0.22;
  beaconPivot.add(beamMesh);

  const lighthouseLight = new THREE.PointLight(0xffae54, 28, 38, 1.3);
  lighthouseLight.position.set(0, 6.4, -11.5);
  group.add(lighthouseLight);

  // 3. Submerged Rooftops, Pilings & Water Tower Silhouettes
  const ruinMat = new THREE.MeshStandardMaterial({
    color: 0x19393c,
    roughness: 0.85,
    metalness: 0.1,
  });
  const rooftops = [
    [-11.5, 0.2, 3.5, 2.8, 1.4, 2.2, 0.12],
    [-13.2, 0.1, -4.5, 3.2, 1.6, 2.6, -0.08],
    [11.8, 0.15, 2.2, 3.0, 1.5, 2.4, -0.15],
    [12.6, 0.05, -5.8, 2.6, 1.3, 2.0, 0.1],
  ];
  for (const [rx, ry, rz, w, h, d, tilt] of rooftops) {
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.7, h, 4), ruinMat);
    roof.position.set(rx, ry, rz);
    roof.rotation.y = Math.PI / 4 + tilt;
    roof.rotation.z = tilt * 0.5;
    group.add(roof);
  }

  // Half-submerged timber channel pilings for depth cues
  for (const [px, pz, h] of [
    [-8.4, 5.2, 1.4],
    [-8.6, -1.2, 1.1],
    [8.3, 4.4, 1.3],
    [8.7, -3.4, 1.5],
  ]) {
    const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, h, 6), ruinMat);
    piling.position.set(px, h * 0.35, pz);
    piling.rotation.z = (px < 0 ? 1 : -1) * 0.09;
    group.add(piling);
  }

  // Flooded water tower silhouette on left flank
  const wtGroup = new THREE.Group();
  wtGroup.position.set(-10.8, 0, -8.5);
  for (const [lx, lz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 5), ruinMat);
    leg.position.set(lx, 1.8, lz);
    wtGroup.add(leg);
  }
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.6, 10), ruinMat);
  tank.position.y = 4.4;
  wtGroup.add(tank);
  group.add(wtGroup);

  // 4. Storm Rain Particles
  const rainCount = 320;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 34;
    rainPos[i * 3 + 1] = Math.random() * 14;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 30;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.PointsMaterial({
    color: 0x86d5bf,
    size: 0.08,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  group.add(rainPoints);

  // 5. Distant Storm Lightning Flash Light
  const lightningLight = new THREE.DirectionalLight(0xcfeef0, 0);
  lightningLight.position.set(14, 22, -16);
  group.add(lightningLight);

  let flashIntensity = 0;
  let nextLightningIn = 7 + Math.random() * 7;

  function triggerLightning(strength = 3.2) {
    flashIntensity = Math.max(flashIntensity, strength);
  }

  function update(dt, t, reducedMotion, dangerLevel = 0) {
    if (!reducedMotion) {
      // Animate water waves
      const amp = 0.16 + dangerLevel * 0.16;
      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const z = posAttr.getZ(i);
        const wave =
          Math.sin(x * 0.35 + t * 1.45) * amp +
          Math.cos(z * 0.28 + t * 1.15) * amp * 0.85;
        posAttr.setY(i, baseY[i] + wave);
      }
      posAttr.needsUpdate = true;

      // Rotate lighthouse sweep
      beaconPivot.rotation.y = Math.sin(t * 0.45) * 0.85;

      // Fall rain
      const rp = rainGeo.attributes.position;
      for (let i = 0; i < rainCount; i++) {
        let y = rp.getY(i) - dt * (9.5 + dangerLevel * 3.5);
        if (y < -0.2) y = 13.5 + Math.random() * 2;
        rp.setY(i, y);
      }
      rp.needsUpdate = true;

      // Periodic distant storm lightning
      nextLightningIn -= dt;
      if (nextLightningIn <= 0) {
        triggerLightning(2.2 + Math.random() * 1.6);
        nextLightningIn = 9 + Math.random() * 11;
      }
      if (flashIntensity > 0.02) {
        flashIntensity *= Math.pow(0.06, dt);
        lightningLight.intensity = flashIntensity;
      } else {
        lightningLight.intensity = 0;
      }
    } else {
      lightningLight.intensity = 0;
    }

    waterMat.emissive.setHex(dangerLevel > 0.2 ? 0x2a0b0d : 0x052327);
  }

  return { group, triggerLightning, update };
}
