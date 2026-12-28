function makeCobbleTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5c5247';
  ctx.fillRect(0, 0, 512, 512);

  const size = 64;
  for (let row = 0; row < 8; row++) {
    const offset = (row % 2) * (size / 2);
    for (let col = -1; col < 9; col++) {
      const shade = 128 + Math.floor(Math.sin(row * 13.7 + col * 7.3) * 18);
      const warm = Math.floor(Math.cos(row * 5.1 + col * 11.2) * 10);
      ctx.fillStyle = `rgb(${shade + 12 + warm}, ${shade + 4}, ${shade - 8})`;
      const x = col * size + offset + 3;
      const y = row * size + 3;
      ctx.fillRect(x, y, size - 6, size - 6);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 7);
  return tex;
}

function makeAwningTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  const stripes = 8;
  const w = c.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#9e3528' : '#f4ead5';
    ctx.fillRect(i * w, 0, w, c.height);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function makeSignTexture(text) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#241b16';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#d4a85a';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 108);
  ctx.fillStyle = '#f8e6c6';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66);
  return new THREE.CanvasTexture(c);
}

function tagInteractable(obj, id, label, list) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.userData.interactId = id;
      child.userData.label = label;
      list.push(child);
    }
  });
}

export function buildWorld(scene) {
  const interactables = [];
  const steamPuffs = [];

  // Cielo e nebbia golden hour
  scene.background = new THREE.Color(0xe6a67e);
  scene.fog = new THREE.FogExp2(0xd99a74, 0.022);

  // Luci
  const hemi = new THREE.HemisphereLight(0xffe1bd, 0x4e3c30, 0.85);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffcb8a, 1.1);
  sun.position.set(10, 13, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 1024;
  sun.shadow.mapSize.height = 1024;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 36;
  sun.shadow.camera.left = -10;
  sun.shadow.camera.right = 10;
  sun.shadow.camera.top = 10;
  sun.shadow.camera.bottom = -10;
  scene.add(sun);

  // Pavimento in sanpietrini
  const groundMat = new THREE.MeshStandardMaterial({
    map: makeCobbleTexture(),
    roughness: 0.88,
    metalness: 0.05
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Materiali condivisi
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xd9b88c, roughness: 0.9 });
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x776d61, roughness: 0.95 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5f3c24, roughness: 0.72 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x262424, roughness: 0.45, metalness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xffd28a,
    emissive: 0xff9e3d,
    emissiveIntensity: 0.42,
    roughness: 0.2
  });

  // Facciata bar con apertura porta reale
  const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(4.3, 5.2, 0.5), wallMat);
  wallLeft.position.set(-2.85, 2.6, -5.2);
  wallLeft.castShadow = true;
  wallLeft.receiveShadow = true;
  scene.add(wallLeft);

  const wallRight = new THREE.Mesh(new THREE.BoxGeometry(4.3, 5.2, 0.5), wallMat);
  wallRight.position.set(2.85, 2.6, -5.2);
  wallRight.castShadow = true;
  wallRight.receiveShadow = true;
  scene.add(wallRight);

  const wallTop = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.8, 0.5), wallMat);
  wallTop.position.set(0, 3.8, -5.2);
  wallTop.castShadow = true;
  scene.add(wallTop);

  // Zoccolo in pietra
  const plinthL = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.55, 0.58), plinthMat);
  plinthL.position.set(-2.85, 0.275, -5.2);
  scene.add(plinthL);

  const plinthR = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.55, 0.58), plinthMat);
  plinthR.position.set(2.85, 0.275, -5.2);
  scene.add(plinthR);

  // Interno caldo visibile quando la porta si apre
  const interiorBack = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 3.6, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x3f2818, roughness: 0.9 })
  );
  interiorBack.position.set(0, 1.8, -6.9);
  scene.add(interiorBack);

  const interiorLight = new THREE.PointLight(0xffb566, 1.2, 7.5);
  interiorLight.position.set(0, 2.1, -6.1);
  scene.add(interiorLight);

  // Finestre illuminate ai lati
  [-2.8, 2.8].forEach((wx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.5, 0.14), woodMat);
    frame.position.set(wx, 1.65, -4.94);
    scene.add(frame);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 1.26), glassMat);
    pane.position.set(wx, 1.65, -4.86);
    scene.add(pane);
  });

  // Insegna e tenda rigata
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.62, 0.12),
    new THREE.MeshStandardMaterial({ map: makeSignTexture('BAR PIAZZA'), roughness: 0.6 })
  );
  sign.position.set(0, 4.05, -4.88);
  scene.add(sign);

  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 0.06, 1.95),
    new THREE.MeshStandardMaterial({ map: makeAwningTexture(), roughness: 0.85 })
  );
  awning.position.set(0, 3.25, -4.15);
  awning.rotation.x = 0.42;
  awning.castShadow = true;
  scene.add(awning);

  // Lanterna calda accanto alla porta
  const lanternBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xffd58a })
  );
  lanternBulb.position.set(1.05, 2.42, -4.65);
  scene.add(lanternBulb);

  const lanternLight = new THREE.PointLight(0xffb866, 0.9, 6.5);
  lanternLight.position.set(1.05, 2.42, -4.5);
  scene.add(lanternLight);

  // Porta apribile a cerniera
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.7, 0, -5.05);
  scene.add(doorPivot);

  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.36, 2.36, 0.08), woodMat);
  doorPanel.position.set(0.68, 1.18, 0);
  doorPanel.castShadow = true;
  doorPivot.add(doorPanel);

  const handle = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xd4a85a, metalness: 0.85, roughness: 0.25 })
  );
  handle.position.set(1.16, 1.05, 0.08);
  doorPivot.add(handle);

  const doorState = { open: false, targetAngle: 0 };
  tagInteractable(doorPivot, 'door', 'Porta del bar', interactables);

  // Tavolino da bistrot
  const tableGroup = new THREE.Group();
  tableGroup.position.set(1.9, 0, -2.1);
  scene.add(tableGroup);

  const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.06, 20), darkMetal);
  tBase.position.y = 0.03;
  tableGroup.add(tBase);

  const tPole = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.72, 12), darkMetal);
  tPole.position.y = 0.39;
  tPole.castShadow = true;
  tableGroup.add(tPole);

  const tTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 0.04, 24),
    new THREE.MeshStandardMaterial({ color: 0xf2ece2, roughness: 0.35 })
  );
  tTop.position.y = 0.76;
  tTop.castShadow = true;
  tTop.receiveShadow = true;
  tableGroup.add(tTop);

  // Tazzina di caffè con vapore
  const cupGroup = new THREE.Group();
  cupGroup.position.set(1.82, 0.78, -2.02);
  scene.add(cupGroup);

  const ceramic = new THREE.MeshStandardMaterial({ color: 0xfdfaf4, roughness: 0.22 });
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.015, 18), ceramic);
  saucer.position.y = 0.008;
  cupGroup.add(saucer);

  const cupBody = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.038, 0.075, 18), ceramic);
  cupBody.position.y = 0.05;
  cupGroup.add(cupBody);

  const cupHandle = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.008, 8, 14), ceramic);
  cupHandle.position.set(0.05, 0.052, 0);
  cupGroup.add(cupHandle);

  const crema = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.044, 0.006, 16),
    new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.18 })
  );
  crema.position.y = 0.086;
  cupGroup.add(crema);

  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false })
    );
    cupGroup.add(puff);
    steamPuffs.push({
      mesh: puff,
      phase: i * 0.25,
      speed: 0.35 + i * 0.04,
      offsetX: (i - 1.5) * 0.01
    });
  }
  tagInteractable(cupGroup, 'cup', 'Caffè espresso', interactables);

  // Sedia scorrevole
  const chairGroup = new THREE.Group();
  chairGroup.position.set(1.9, 0, -1.35);
  scene.add(chairGroup);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.42), woodMat);
  seat.position.y = 0.45;
  seat.castShadow = true;
  chairGroup.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.04), woodMat);
  back.position.set(0, 0.69, 0.19);
  back.castShadow = true;
  chairGroup.add(back);

  [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.45, 0.035), darkMetal);
    leg.position.set(lx, 0.225, lz);
    leg.castShadow = true;
    chairGroup.add(leg);
  });

  const chairState = { pulled: false, baseZ: -1.35, pulledZ: -0.78, targetZ: -1.35 };
  tagInteractable(chairGroup, 'chair', 'Sedia del tavolino', interactables);

  // Moneta da 1€ discreta appoggiata sui sanpietrini
  const coinGroup = new THREE.Group();
  coinGroup.position.set(-0.35, 0.008, -1.35);
  scene.add(coinGroup);

  const coinRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.068, 0.012, 22),
    new THREE.MeshStandardMaterial({ color: 0xc9a34c, metalness: 0.85, roughness: 0.28 })
  );
  coinGroup.add(coinRim);

  const coinCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.014, 20),
    new THREE.MeshStandardMaterial({ color: 0xd5dbe0, metalness: 0.85, roughness: 0.26 })
  );
  coinGroup.add(coinCore);
  tagInteractable(coinGroup, 'coin', 'Moneta da 1€', interactables);

  // Tavolo da biliardo (lato sinistro)
  const poolGroup = new THREE.Group();
  poolGroup.position.set(-3.6, 0, -2.0);
  scene.add(poolGroup);

  const poolBody = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.18, 1.15), woodMat);
  poolBody.position.y = 0.8;
  poolBody.castShadow = true;
  poolGroup.add(poolBody);

  const poolCloth = new THREE.Mesh(
    new THREE.BoxGeometry(1.76, 0.04, 0.92),
    new THREE.MeshStandardMaterial({ color: 0x1e6b43, roughness: 0.9 })
  );
  poolCloth.position.y = 0.89;
  poolGroup.add(poolCloth);

  [[-0.85, -0.44], [0.85, -0.44], [-0.85, 0.44], [0.85, 0.44]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.72, 0.11), woodMat);
    leg.position.set(lx, 0.36, lz);
    leg.castShadow = true;
    poolGroup.add(leg);
  });

  const ballColors = [0xf5f5f5, 0xe63946, 0xf4a261, 0x2a9d8f];
  ballColors.forEach((col, i) => {
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 12, 12),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.2 })
    );
    ball.position.set(-0.2 + i * 0.11, 0.945, (i % 2 === 0 ? -0.05 : 0.06));
    poolGroup.add(ball);
  });
  tagInteractable(poolGroup, 'pool', 'Tavolo da biliardo', interactables);

  // Tavolo da carte (lato destro)
  const cardGroup = new THREE.Group();
  cardGroup.position.set(4.1, 0, -2.0);
  scene.add(cardGroup);

  const cTop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 1.1), woodMat);
  cTop.position.y = 0.74;
  cTop.castShadow = true;
  cardGroup.add(cTop);

  const cFelt = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.02, 0.92),
    new THREE.MeshStandardMaterial({ color: 0x235c3d, roughness: 0.92 })
  );
  cFelt.position.y = 0.79;
  cardGroup.add(cFelt);

  const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.72, 12), darkMetal);
  cLeg.position.y = 0.36;
  cardGroup.add(cLeg);

  [[-0.12, 0.08, 0.2], [0.1, -0.06, -0.45], [0.02, 0.14, 0.8]].forEach(([cx, cz, rot]) => {
    const card = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.004, 0.1),
      new THREE.MeshStandardMaterial({ color: 0xfaf6ee, roughness: 0.5 })
    );
    card.position.set(cx, 0.805, cz);
    card.rotation.y = rot;
    cardGroup.add(card);
  });
  tagInteractable(cardGroup, 'cards', 'Tavolo da carte', interactables);

  // Vasi laterali
  [-5.6, 5.6].forEach((px) => {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.22, 0.48, 12),
      new THREE.MeshStandardMaterial({ color: 0x9c5538, roughness: 0.85 })
    );
    pot.position.set(px, 0.24, -4.35);
    pot.castShadow = true;
    scene.add(pot);

    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.46, 0),
      new THREE.MeshStandardMaterial({ color: 0x4b6e3f, roughness: 0.85 })
    );
    bush.position.set(px, 0.82, -4.35);
    bush.castShadow = true;
    scene.add(bush);
  });

  function updateWorld(dt) {
    // Porta e sedia fluide
    doorPivot.rotation.y += (doorState.targetAngle - doorPivot.rotation.y) * Math.min(1, dt * 6);
    chairGroup.position.z += (chairState.targetZ - chairGroup.position.z) * Math.min(1, dt * 7);

    // Vapore tazzina
    steamPuffs.forEach((p) => {
      p.phase = (p.phase + dt * p.speed) % 1;
      p.mesh.position.set(
        p.offsetX + Math.sin(p.phase * Math.PI * 2) * 0.014,
        0.105 + p.phase * 0.16,
        0
      );
      const s = 0.7 + p.phase * 0.9;
      p.mesh.scale.set(s, s, s);
      p.mesh.material.opacity = (1 - p.phase) * 0.28;
    });
  }

  return {
    interactables,
    doorState,
    chairState,
    coinGroup,
    updateWorld
  };
}