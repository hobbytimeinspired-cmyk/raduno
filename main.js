import { buildWorld } from './world.js';
import { createPlayer } from './player.js';
import { createInventory } from './inventory.js';
import { createDialogue } from './dialogue.js';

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
    const inventory = createInventory({ onToast: showToast });
    const dialogue = createDialogue(scene, camera, world.interactables, { onToast: showToast });

    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    // Visuale 1ªP / 3ªP
    btnView.addEventListener('click', () => {
      const next = player.state.mode === '3p' ? '1p' : '3p';
      player.setMode(next);
      btnView.textContent = next === '1p' ? '1ªP' : '3ªP';
      showToast(next === '1p' ? 'Prima persona' : 'Terza persona');
    });

    // Giroscopio ON / OFF
    btnGyro.addEventListener('click', async () => {
      const active = await player.toggleGyro();
      btnGyro.textContent = active ? 'Giro ON' : 'Giro';
      showToast(active ? 'Giroscopio attivo' : 'Giroscopio spento');
    });

    // Impostazioni giroscopio
    const btnSettings = document.getElementById('btn-settings');
    const settingsPanel = document.getElementById('settings-panel');
    const sensSlider = document.getElementById('sens-slider');
    const sensVal = document.getElementById('sens-val');
    const btnInvertX = document.getElementById('btn-invert-x');
    const btnInvertY = document.getElementById('btn-invert-y');
    const btnRecal = document.getElementById('btn-recal');
    const btnSettingsClose = document.getElementById('btn-settings-close');

    btnSettings.addEventListener('click', (e) => {
      e.stopPropagation();
      settingsPanel.classList.toggle('hidden');
    });
    btnSettingsClose.addEventListener('click', () => settingsPanel.classList.add('hidden'));

    sensSlider.addEventListener('input', () => {
      const v = parseFloat(sensSlider.value);
      player.state.gyroSens = v;
      sensVal.textContent = `${v.toFixed(1)}x`;
    });

    btnInvertX.addEventListener('click', () => {
      player.state.invertX = !player.state.invertX;
      btnInvertX.textContent = `Inverti X: ${player.state.invertX ? 'ON' : 'OFF'}`;
    });

    btnInvertY.addEventListener('click', () => {
      player.state.invertY = !player.state.invertY;
      btnInvertY.textContent = `Inverti Y: ${player.state.invertY ? 'ON' : 'OFF'}`;
    });

    btnRecal.addEventListener('click', () => {
      player.recalibrateGyro();
      showToast('Giroscopio ricalibrato');
    });

    // Controlli touch: drag per ruotare, tap per camminare o interagire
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
      if (!down || dialogue.isTalking()) return;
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
      if (moved < 10 && !dialogue.isTalking()) {
        pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);

        const hits = raycaster.intersectObjects(world.interactables, false);
        if (hits.length > 0) {
          const { interactId, label, npcId } = hits[0].object.userData;
          if (interactId === 'npc') {
            dialogue.open(npcId);
          } else if (interactId === 'door') {
            world.doorState.open = !world.doorState.open;
            world.doorState.targetAngle = world.doorState.open ? 1.25 : 0;
            showToast(world.doorState.open ? 'Porta aperta' : 'Porta chiusa');
          } else if (interactId === 'chair') {
            world.chairState.pulled = !world.chairState.pulled;
            world.chairState.targetZ = world.chairState.pulled ? world.chairState.pulledZ : world.chairState.baseZ;
            showToast(world.chairState.pulled ? 'Sedia spostata' : 'Sedia riavvicinata');
          } else if (interactId === 'coin') {
            world.coinGroup.visible = false;
            inventory.addCoin(1);
          } else {
            showToast(label);
          }
          return;
        }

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
      if (!dialogue.isTalking()) {
        player.update(dt);
      }
      dialogue.update(dt);
      renderer.render(scene, camera);
    }
    requestAnimationFrame(animate);
  } catch (err) {
    showError(err && err.stack ? err.stack : String(err));
  }
}