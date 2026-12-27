import * as THREE from 'three';
import { createWaterEnvironment } from './water.js';
import { createChannels } from './channels.js';
import { createBoats } from './boats.js';

/**
 * Orchestrates the Three.js 3D Delta Scene for Station 08:
 * - Direct 3D raycast hover/click on Bell/Mill/Jetty buoys
 * - Dynamic cinematic camera focus + impact shake on jam/loss
 * - Storm lightning, counterfeit interference arcs, WebGL fallback
 */
export function createDeltaScene(container, { onSelectRoute } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return {
      webgl: false,
      sync() {},
      triggerJam() {},
      setReducedMotion() {},
      destroy() {},
    };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth || 800, container.clientHeight || 600);
  renderer.setClearColor(0x062024, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.42;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x062024, 0.017);

  const camera = new THREE.PerspectiveCamera(
    48,
    (container.clientWidth || 800) / (container.clientHeight || 600),
    0.1,
    140
  );
  // Framed so the entire delta (lighthouse -> buoys -> boats) sits cleanly above the slim bottom bar
  const baseCamPos = new THREE.Vector3(0, 12.6, 17.8);
  const baseLookAt = new THREE.Vector3(0, -1.6, 1.6);
  const curLookAt = baseLookAt.clone();
  const targetLookAt = baseLookAt.clone();
  camera.position.copy(baseCamPos);
  camera.lookAt(curLookAt);

  // Crisp moonlit storm lighting so water, skiffs, buoys & landmarks pop clearly
  scene.add(new THREE.HemisphereLight(0xb2f0e4, 0x0c3438, 1.45));
  const moon = new THREE.DirectionalLight(0xdff8f2, 1.85);
  moon.position.set(-10, 20, 10);
  scene.add(moon);
  const rim = new THREE.DirectionalLight(0xffae54, 0.55);
  rim.position.set(12, 8, -14);
  scene.add(rim);

  const water = createWaterEnvironment(scene);
  const channels = createChannels(scene);
  const boats = createBoats(scene);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(-9, -9);

  let reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
  let dangerLevel = 0;
  let targetDanger = 0;
  let victoryMode = false;
  let shakeIntensity = 0;
  let mouseX = 0;
  let mouseY = 0;
  let rafId = 0;
  let lastTime = performance.now();

  function updatePointer(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    mouseX = pointer.x;
    mouseY = -pointer.y;
    return true;
  }

  function pickBuoy() {
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(channels.pickTargets, false);
    for (const h of hits) {
      const { tier, route } = h.object.userData;
      if (channels.isRouteClickable(tier, route)) {
        return route;
      }
    }
    return null;
  }

  function onPointerMove(e) {
    if (!updatePointer(e)) return;
    const hitRoute = pickBuoy();
    channels.setHoveredRoute(hitRoute);
    renderer.domElement.style.cursor = hitRoute !== null ? 'pointer' : 'default';
  }

  function onPointerDown(e) {
    if (!updatePointer(e)) return;
    const hitRoute = pickBuoy();
    if (hitRoute !== null && typeof onSelectRoute === 'function') {
      onSelectRoute(hitRoute);
    }
  }

  renderer.domElement.addEventListener('pointermove', onPointerMove, { passive: true });
  renderer.domElement.addEventListener('pointerdown', onPointerDown);

  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  ro?.observe(container);
  window.addEventListener('resize', resize);

  function animate(now) {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const t = now / 1000;

    dangerLevel += (targetDanger - dangerLevel) * Math.min(1, dt * 4);

    if (!reducedMotion) {
      let desiredPos = baseCamPos.clone();
      if (victoryMode) {
        desiredPos.set(Math.sin(t * 0.35) * 4.5, 6.8, 7.2);
        targetLookAt.set(0, 1.4, -10.5);
      } else {
        const splicePos = channels.getSpliceTarget();
        if (splicePos) {
          desiredPos.set(splicePos.x * 0.25, 11.4, 16.2);
          targetLookAt.set(splicePos.x * 0.35, -1.4, splicePos.z * 0.4 + 1.2);
        } else {
          desiredPos.set(
            baseCamPos.x + mouseX * 0.95 + Math.sin(t * 0.35) * 0.22,
            baseCamPos.y - mouseY * 0.45 + Math.cos(t * 0.28) * 0.14,
            baseCamPos.z
          );
          targetLookAt.copy(baseLookAt);
        }
      }

      camera.position.lerp(desiredPos, Math.min(1, dt * 2.6));
      curLookAt.lerp(targetLookAt, Math.min(1, dt * 3.0));

      // Impact camera shake on jammer burst or boat loss
      if (shakeIntensity > 0.01) {
        camera.position.x += (Math.random() - 0.5) * shakeIntensity;
        camera.position.y += (Math.random() - 0.5) * shakeIntensity * 0.7;
        shakeIntensity *= Math.pow(0.02, dt);
      }
      camera.lookAt(curLookAt);
    }

    water.update(dt, t, reducedMotion, dangerLevel);
    channels.update(dt, t, reducedMotion);
    boats.update(dt, t, reducedMotion);
    renderer.render(scene, camera);
  }
  rafId = requestAnimationFrame(animate);

  let wasDead = false;

  return {
    webgl: true,
    sync({ hist, previewRoute, isCounterfeit }) {
      const state = hist[hist.length - 1];
      targetDanger = state.dead ? 1 : isCounterfeit ? 0.65 : 0;
      victoryMode = !state.dead && state.i === 8;
      if (state.dead && !wasDead) {
        shakeIntensity = 0.55;
        water.triggerLightning(4.0);
      }
      wasDead = Boolean(state.dead);
      channels.sync(state, previewRoute, isCounterfeit);
      boats.syncFromHistory(hist, previewRoute, isCounterfeit);
    },
    triggerJam() {
      shakeIntensity = 0.35;
      channels.triggerJamWave();
    },
    setReducedMotion(flag) {
      reducedMotion = Boolean(flag);
    },
    destroy() {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.dispose();
    },
  };
}
