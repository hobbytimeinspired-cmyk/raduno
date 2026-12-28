import { buildWorld } from './world.js';
import { createPlayer } from './player.js';

const canvas = document.getElementById('game-canvas');
const toastEl = document.getElementById('toast');
const errorBox = document.getElementById('error-box');
const btnView = document.getElementById('btn-view');
const btnGyro = document.getElementById('btn-gyro');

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
  showError('Three.js non è stato caricato.');
} else {
  try {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 80);

    const world = buildWorld(scene);
    const player = createPlayer(scene, camera);

    // Piano invisibile per tap-to-move
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    // Bottoni HUD
    btnView.addEventListener('click', () => {
      const next = player.state.mode === '3p' ? '1p' : '3p';
      player.setMode(next);
      btnView.textContent = next === '1p' ? '1ªP' : '3ªP';
      showToast(next === '1p' ? 'Prima persona' : 'Terza persona');
    });

    btnGyro.addEventListener('click', async () => {
      const active = await player.toggleGyro();
      btnGyro.textContent = active ? 'Giro ON' : 'Giro';
      showToast(active ? 'Giroscopio attivo' : 'Giroscopio spento');
    });

    // Drag per guardarsi intorno + Tap per camminare o interagire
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
      player.rotate(dx, dy);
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
            showToast('Moneta raccolta');
          } else {
            showToast(label);
          }
          return;
        }

        // Altrimenti cammina verso il punto toccato a terra
        const hitPoint = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
          player.setTarget(hitPoint);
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
      player.update(dt);
      renderer.render(scene, camera);
    }
    requestAnimationFrame(animate);
  } catch (err) {
    showError(err && err.stack ? err.stack : String(err));
  }
}