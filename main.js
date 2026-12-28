import { buildWorld } from './world.js';

const canvas = document.getElementById('game-canvas');
const toastEl = document.getElementById('toast');
const errorBox = document.getElementById('error-box');

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 1800);
}

function showError(msg) {
  errorBox.textContent = 'Errore avvio 3D:\n' + msg;
  errorBox.classList.remove('hidden');
}

if (typeof THREE === 'undefined') {
  showError('Three.js non è stato caricato. Controlla la connessione o lo script CDN in index.html.');
} else {
  try {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 80);

    const world = buildWorld(scene);

    // Camera orbitale di test (verrà sostituita da player.js nel Passo 2)
    const target = new THREE.Vector3(0.1, 1.15, -2.5);
    const orbit = { yaw: 0.18, pitch: 0.28, dist: 9.2 };

    function updateCamera() {
      camera.position.set(
        target.x + Math.sin(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist,
        target.y + Math.sin(orbit.pitch) * orbit.dist,
        target.z + Math.cos(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist
      );
      camera.lookAt(target);
    }
    updateCamera();

    // Drag per ruotare + Tap diretto su porta, sedia e moneta
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let down = false;
    let moved = 0;
    let lastX = 0;
    let lastY = 0;

    canvas.addEventListener('pointerdown', (e) => {
      down = true;
      moved = 0;
      lastX = e.clientX;
      lastY = e.clientY;
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      orbit.yaw -= dx * 0.007;
      orbit.pitch = Math.max(0.08, Math.min(1.05, orbit.pitch + dy * 0.006));
      updateCamera();
    });

    window.addEventListener('pointerup', (e) => {
      if (!down) return;
      down = false;
      if (moved < 10) {
        pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(world.interactables, false);
        if (hits.length > 0) {
          const { interactId, label } = hits[0].object.userData;
          if (interactId === 'door') {
            world.doorState.open = !world.doorState.open;
            world.doorState.targetAngle = world.doorState.open ? 1.25 : 0;
            showToast(world.doorState.open ? 'Porta aperta' : 'Porta chiusa');
          } else if (interactId === 'chair') {
            world.chairState.pulled = !world.chairState.pulled;
            world.chairState.targetZ = world.chairState.pulled ? world.chairState.pulledZ : world.chairState.baseZ;
            showToast(world.chairState.pulled ? 'Sedia spostata' : 'Sedia riavvicinata');
          } else if (interactId === 'coin') {
            world.coinGroup.visible = false;
            showToast('Moneta vista! (nel Passo 3 finisce in tasca)');
          } else {
            showToast(label);
          }
        }
      }
    });

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    let lastTime = performance.now();
    function animate(now) {
      requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      world.updateWorld(dt);
      renderer.render(scene, camera);
    }
    requestAnimationFrame(animate);
  } catch (err) {
    showError(err && err.stack ? err.stack : String(err));
  }
}