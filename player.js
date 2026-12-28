export function createPlayer(scene, camera) {
  const group = new THREE.Group();
  group.position.set(0, 0, 2.2);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0c29e, roughness: 0.7 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x3a5a40, roughness: 0.8 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2b2d42, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x2d1e17, roughness: 0.9 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.26), jacketMat);
  body.position.y = 1.04;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), skinMat);
  head.position.y = 1.54;
  head.castShadow = true;
  group.add(head);

  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.34), hairMat);
  hair.position.y = 1.71;
  group.add(hair);

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.18), pantsMat);
  legL.position.set(-0.12, 0.36, 0);
  legL.castShadow = true;
  group.add(legL);

  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.18), pantsMat);
  legR.position.set(0.12, 0.36, 0);
  legR.castShadow = true;
  group.add(legR);

  scene.add(group);

  const state = {
    mode: '3p', // '3p' | '1p'
    yaw: Math.PI,
    pitch: 0.08,
    targetPos: null,
    speed: 3.1,
    walkCycle: 0,
    gyroEnabled: false,
    gyroBaseBeta: null,
    gyroBaseGamma: null,
    gyroSens: 0.8,
    invertX: false,
    invertY: false
  };

  function setMode(mode) {
    state.mode = mode === '1p' ? '1p' : '3p';
    group.visible = state.mode === '3p';
  }

  function setTarget(vec3) {
    const x = Math.max(-7.5, Math.min(7.5, vec3.x));
    const z = Math.max(-4.1, Math.min(7.5, vec3.z));
    state.targetPos = new THREE.Vector3(x, 0, z);
  }

  function rotate(dx, dy) {
    const sx = state.invertX ? 1 : -1;
    const sy = state.invertY ? -1 : 1;
    state.yaw += sx * dx * 0.0065;
    state.pitch = Math.max(-0.55, Math.min(0.65, state.pitch + sy * dy * 0.005));
  }

  function recalibrateGyro() {
    state.gyroBaseBeta = null;
    state.gyroBaseGamma = null;
  }

  function onDeviceOrientation(e) {
    if (!state.gyroEnabled || e.beta === null || e.gamma === null) return;
    if (state.gyroBaseBeta === null) {
      state.gyroBaseBeta = e.beta;
      state.gyroBaseGamma = e.gamma;
    }
    const dGamma = THREE.MathUtils.degToRad(e.gamma - state.gyroBaseGamma);
    const dBeta = THREE.MathUtils.degToRad(e.beta - state.gyroBaseBeta);

    // Segni corretti per visuale naturale in verticale
    const dirX = state.invertX ? -1 : 1;
    const dirY = state.invertY ? 1 : -1;

    state.yaw += dirX * dGamma * 0.045 * state.gyroSens;
    state.pitch = Math.max(-0.48, Math.min(0.58, dirY * dBeta * 0.55 * state.gyroSens));
  }

  async function toggleGyro() {
    if (state.gyroEnabled) {
      state.gyroEnabled = false;
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      return false;
    }
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      try {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== 'granted') return false;
      } catch {
        return false;
      }
    }
    recalibrateGyro();
    state.gyroEnabled = true;
    window.addEventListener('deviceorientation', onDeviceOrientation);
    return true;
  }

  function update(dt) {
    let moving = false;
    if (state.targetPos) {
      const toTarget = new THREE.Vector3().subVectors(state.targetPos, group.position);
      toTarget.y = 0;
      const dist = toTarget.length();
      if (dist > 0.08) {
        moving = true;
        toTarget.normalize();
        const step = Math.min(dist, state.speed * dt);
        group.position.addScaledVector(toTarget, step);
        const targetYaw = Math.atan2(toTarget.x, toTarget.z);
        let diff = targetYaw - state.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        state.yaw += diff * Math.min(1, dt * 8);
      } else {
        state.targetPos = null;
      }
    }

    group.rotation.y = state.yaw;

    if (moving) {
      state.walkCycle += dt * 9.5;
      const swing = Math.sin(state.walkCycle) * 0.42;
      legL.rotation.x = swing;
      legR.rotation.x = -swing;
    } else {
      legL.rotation.x *= 0.85;
      legR.rotation.x *= 0.85;
    }

    if (state.mode === '3p') {
      const camDist = 3.9;
      const camHeight = 2.05 + state.pitch * 1.6;
      const desired = new THREE.Vector3(
        group.position.x - Math.sin(state.yaw) * camDist,
        Math.max(0.9, camHeight),
        group.position.z - Math.cos(state.yaw) * camDist
      );
      camera.position.lerp(desired, Math.min(1, dt * 10));
      camera.lookAt(group.position.x, 1.35 + state.pitch * 0.8, group.position.z);
    } else {
      camera.position.set(group.position.x, 1.62, group.position.z);
      const lookX = group.position.x + Math.sin(state.yaw) * Math.cos(state.pitch) * 4;
      const lookY = 1.62 - Math.sin(state.pitch) * 4;
      const lookZ = group.position.z + Math.cos(state.yaw) * Math.cos(state.pitch) * 4;
      camera.lookAt(lookX, lookY, lookZ);
    }
  }

  return { group, state, setMode, setTarget, rotate, toggleGyro, recalibrateGyro, update };
}