import * as THREE from 'three';
import { createWaterEnvironment } from './water.js';
import { createChannels } from './channels.js';
import { createBoats } from './boats.js';

/**
 * Orchestrates the Three.js 3D Delta Scene for Station 08.
 * Gracefully degrades to static backdrop if WebGL is unavailable.
 */
export function createDeltaScene(container) {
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
  renderer.setClearColor(0x031617, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x031617, 0.032);

  const camera = new THREE.PerspectiveCamera(
    46,
    (container.clientWidth || 800) / (container.clientHeight || 600),
    0.1,
    120
  );
  const baseCamPos = new THREE.Vector3(0, 9.4, 15.2);
  camera.position.copy(baseCamPos);
  camera.lookAt(0, 0.2, -2.6);

  // Midnight storm lighting
  const hemi = new THREE.HemisphereLight(0x86d5bf, 0x031617, 0.55);
  scene.add(hemi);

  const moon = new THREE.DirectionalLight(0xa7d9cc, 0.9);
  moon.position.set(-10, 18, 8);
  scene.add(moon);

  const water = createWaterEnvironment(scene);
  const channels = createChannels(scene);
  const boats = createBoats(scene);

  let reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
  let dangerLevel = 0;
  let targetDanger = 0;
  let mouseX = 0;
  let mouseY = 0;
  let rafId = 0;
  let lastTime = performance.now();

  function onPointerMove(e) {
    const rect = container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    mouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    mouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
  }
  window.addEventListener('pointermove', onPointerMove, { passive: true });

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
      const targetX = baseCamPos.x + mouseX * 0.9 + Math.sin(t * 0.35) * 0.22;
      const targetY = baseCamPos.y - mouseY * 0.45 + Math.cos(t * 0.28) * 0.14;
      camera.position.x += (targetX - camera.position.x) * Math.min(1, dt * 2.5);
      camera.position.y += (targetY - camera.position.y) * Math.min(1, dt * 2.5);
      camera.lookAt(0, 0.2, -2.6);
    }

    water.update(dt, t, reducedMotion, dangerLevel);
    channels.update(dt, t, reducedMotion);
    boats.update(dt, t, reducedMotion);
    renderer.render(scene, camera);
  }
  rafId = requestAnimationFrame(animate);

  return {
    webgl: true,
    sync({ hist, previewRoute, isCounterfeit }) {
      const state = hist[hist.length - 1];
      targetDanger = state.dead ? 1 : isCounterfeit ? 0.65 : 0;
      channels.sync(state, previewRoute, isCounterfeit);
      boats.syncFromHistory(hist, previewRoute);
    },
    triggerJam() {
      channels.triggerJamWave();
    },
    setReducedMotion(flag) {
      reducedMotion = Boolean(flag);
    },
    destroy() {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      renderer.dispose();
    },
  };
}
