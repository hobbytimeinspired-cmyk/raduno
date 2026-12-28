const NPCS_CONFIG = [
  {
    id: 'marco',
    name: 'Marco',
    role: 'Barista',
    pos: [0.35, 0, -4.35],
    yaw: 0,
    jacket: 0x2b2d42,
    hair: 0x1d1a18,
    skin: 0xe6b89c,
    greeting: 'Ehi! Che ti porto, un caffè al volo o stai solo facendo un giro?',
    replies: [
      'Qui al tramonto è l’ora migliore, prima che arrivi il caos.',
      'Se vedi una moneta per terra vicino al tavolino è sempre la solita che rotola via.',
      'Il tavolo da biliardo è libero se vuoi fare due tiri più tardi.'
    ]
  },
  {
    id: 'elena',
    name: 'Elena',
    role: 'Al tavolino',
    pos: [1.35, 0, -2.05],
    yaw: -0.9,
    jacket: 0x9e3528,
    hair: 0x4a2c20,
    skin: 0xf2ccb0,
    greeting: 'Ciao! Mi stavo godendo il caffè ancora caldo. Come va?',
    replies: [
      'Oggi c’è una luce bellissima in piazza.',
      'Luca ha detto che vuole organizzare una partita a carte dopo.',
      'Se ti vuoi sedere, sposta pure la sedia lì davanti.'
    ]
  },
  {
    id: 'luca',
    name: 'Luca',
    role: 'Al biliardo',
    pos: [-2.45, 0, -1.75],
    yaw: 1.15,
    jacket: 0x2f6690,
    hair: 0x3b2f2f,
    skin: 0xe5b293,
    greeting: 'Oh, eccoti! Hai voglia di una sfida al biliardo o preferisci le carte?',
    replies: [
      'Sto ancora cercando di capire come tirare dritto con la sponda sinistra.',
      'Quando hai voglia di fumare una sigaretta fuori, fammi un fischio.',
      'Questo bar non cambia mai, ed è proprio quello che mi piace.'
    ]
  }
];

function buildNpcMesh(cfg) {
  const group = new THREE.Group();
  group.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
  group.rotation.y = cfg.yaw;

  const skinMat = new THREE.MeshStandardMaterial({ color: cfg.skin, roughness: 0.72 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: cfg.jacket, roughness: 0.82 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x222226, roughness: 0.88 });
  const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hair, roughness: 0.9 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.26), jacketMat);
  body.position.y = 1.04;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), skinMat);
  head.position.y = 1.54;
  head.castShadow = true;
  group.add(head);

  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.13, 0.34), hairMat);
  hair.position.y = 1.72;
  group.add(hair);

  // Occhi semplici per dare espressione al primo piano
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1b1614 });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.02), eyeMat);
  eyeL.position.set(-0.07, 1.56, 0.165);
  group.add(eyeL);

  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.02), eyeMat);
  eyeR.position.set(0.07, 1.56, 0.165);
  group.add(eyeR);

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.18), pantsMat);
  legL.position.set(-0.12, 0.36, 0);
  legL.castShadow = true;
  group.add(legL);

  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.18), pantsMat);
  legR.position.set(0.12, 0.36, 0);
  legR.castShadow = true;
  group.add(legR);

  return group;
}

export function createDialogue(scene, camera, interactables, { onToast }) {
  const npcs = [];
  let activeNpc = null;
  let replyIndex = {};
  let recognition = null;
  let listening = false;

  // Costruisce i 3 personaggi e li rende cliccabili
  NPCS_CONFIG.forEach((cfg) => {
    const mesh = buildNpcMesh(cfg);
    scene.add(mesh);
    mesh.traverse((child) => {
      if (child.isMesh) {
        child.userData.interactId = 'npc';
        child.userData.npcId = cfg.id;
        child.userData.label = cfg.name;
        interactables.push(child);
      }
    });
    npcs.push({ ...cfg, mesh, bobPhase: Math.random() * Math.PI * 2 });
    replyIndex[cfg.id] = 0;
  });

  // Elementi UI
  const panel = document.getElementById('dialogue-panel');
  const nameEl = document.getElementById('dlg-name');
  const roleEl = document.getElementById('dlg-role');
  const textEl = document.getElementById('dlg-text');
  const inputEl = document.getElementById('dlg-input');
  const btnMic = document.getElementById('dlg-mic');
  const btnSend = document.getElementById('dlg-send');
  const btnClose = document.getElementById('dlg-close');

  function getNpc(id) {
    return npcs.find((n) => n.id === id) || null;
  }

  function buildSmartReply(npc, userMsg) {
    const lower = userMsg.toLowerCase();
    if (lower.includes('caffè') || lower.includes('caffe')) {
      return npc.id === 'marco'
        ? 'Arriva subito! Uno stretto caldo è sempre la scelta giusta.'
        : 'Un caffè adesso ci sta proprio bene.';
    }
    if (lower.includes('biliardo')) {
      return npc.id === 'luca'
        ? 'Ci sto! Dammi due secondi che prendo la stecca.'
        : 'Chiedi a Luca, è lì al tavolo verde che non vede l’ora.';
    }
    if (lower.includes('carte')) {
      return 'Una partita veloce a carte ci sta, basta essere in due.';
    }
    if (lower.includes('sigarett') || lower.includes('fumar')) {
      return 'Certo, qui all’aperto in piazza non dà fastidio a nessuno.';
    }
    if (lower.includes('ciao') || lower.includes('ehi') || lower.includes('salve')) {
      return npc.greeting;
    }
    const idx = replyIndex[npc.id] % npc.replies.length;
    replyIndex[npc.id] += 1;
    return npc.replies[idx];
  }

  function submitMessage(raw) {
    if (!activeNpc) return;
    const msg = (raw || '').trim();
    if (!msg) return;
    inputEl.value = '';
    textEl.textContent = buildSmartReply(activeNpc, msg);
  }

  function open(npcId) {
    const npc = getNpc(npcId);
    if (!npc) return;
    activeNpc = npc;
    nameEl.textContent = npc.name;
    roleEl.textContent = npc.role;
    textEl.textContent = npc.greeting;
    panel.classList.remove('hidden');
  }

  function close() {
    activeNpc = null;
    stopMic();
    panel.classList.add('hidden');
  }

  function stopMic() {
    if (recognition && listening) {
      try { recognition.stop(); } catch {}
    }
    listening = false;
    btnMic.textContent = '🎤';
    btnMic.classList.remove('active');
  }

  function toggleMic() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      onToast('Microfono non supportato su questo browser');
      return;
    }
    if (listening) {
      stopMic();
      return;
    }
    recognition = new SpeechRec();
    recognition.lang = 'it-IT';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      listening = true;
      btnMic.textContent = '⏹';
      btnMic.classList.add('active');
      onToast('Parla ora...');
    };

    recognition.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        inputEl.value = transcript;
        submitMessage(transcript);
      }
    };

    recognition.onerror = () => {
      onToast('Errore microfono o permesso negato');
      stopMic();
    };

    recognition.onend = () => stopMic();

    try {
      recognition.start();
    } catch {
      stopMic();
    }
  }

  btnMic.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleMic();
  });

  btnSend.addEventListener('click', (e) => {
    e.stopPropagation();
    submitMessage(inputEl.value);
  });

  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitMessage(inputEl.value);
  });

  btnClose.addEventListener('click', (e) => {
    e.stopPropagation();
    close();
  });

  function update(dt) {
    // Leggero respiro degli NPC
    npcs.forEach((n) => {
      n.bobPhase += dt * 2.1;
      n.mesh.position.y = Math.sin(n.bobPhase) * 0.015;
    });

    // Camera ravvicinata sul viso durante il dialogo
    if (activeNpc) {
      const p = activeNpc.mesh.position;
      const forwardX = Math.sin(activeNpc.yaw);
      const forwardZ = Math.cos(activeNpc.yaw);
      const desiredPos = new THREE.Vector3(
        p.x + forwardX * 1.45,
        1.64,
        p.z + forwardZ * 1.45
      );
      camera.position.lerp(desiredPos, Math.min(1, dt * 6));
      camera.lookAt(p.x, 1.5, p.z);
    }
  }

  return {
    open,
    close,
    update,
    isTalking: () => activeNpc !== null
  };
}