(function (root) {
  const ET = (root.ExpressoTriagem = root.ExpressoTriagem || {});

  let persisted = ET.storage.load();
  ET.audio.setEnabled(persisted.sound);

  let currentLevel = ET.LEVELS[0];
  let blocks = [];
  let customBoxes = [];
  let selectedZoneId = "root";
  let engine = null;
  let runTimer = null;
  let sandboxSeq = 5;

  const workspace = ET.createWorkspace({
    onPaletteClick(type) {
      stopTimer();
      let list = workspace.getZoneList(blocks, selectedZoneId);
      if (!list) {
        selectedZoneId = "root";
        list = blocks;
      }
      const blk = ET.createBlock(type, currentLevel);
      list.push(blk);
      ET.audio.pop();
      // Facilita para o usuário: se acabou de criar um bloco composto vazio, já foca nele
      if (blk.type === "repeat" || blk.type === "while_boxes" || blk.type === "if" || blk.type === "if_else") {
        selectedZoneId = `${blk.id}:body`;
      }
      syncAll(true);
    },
    onAdded(blk) {
      ET.audio.pop();
      if (blk.type === "repeat" || blk.type === "while_boxes" || blk.type === "if" || blk.type === "if_else") {
        selectedZoneId = `${blk.id}:body`;
      }
      syncAll(true);
    },
    onSelectZone(zoneId) {
      selectedZoneId = zoneId;
      workspace.renderWorkspace(blocks, currentLevel, selectedZoneId, engine.activeBlockId);
    },
    onChange(rerenderWorkspace) {
      stopTimer();
      resetEngineState();
      ET.storage.saveDraft(currentLevel.id, blocks);
      if (rerenderWorkspace) {
        syncAll(false);
      } else {
        ET.renderer.renderCode(blocks, currentLevel.allowVariables, engine.activeBlockId);
        ET.renderer.renderFactory(engine);
      }
    },
    onRemove() {
      stopTimer();
      ET.audio.pop();
      if (!workspace.getZoneList(blocks, selectedZoneId)) {
        selectedZoneId = "root";
      }
      syncAll(true);
    }
  });

  function stopTimer() {
    if (runTimer) {
      clearTimeout(runTimer);
      runTimer = null;
    }
    document.getElementById("btnRun").classList.remove("hidden");
    document.getElementById("btnPause").classList.add("hidden");
  }

  function resetEngineState() {
    const activeBoxes = currentLevel.id === "sandbox" ? customBoxes : currentLevel.boxes;
    engine = new ET.TriagemEngine(currentLevel, blocks, activeBoxes);
    ET.renderer.renderStatusBanner("", "");
  }

  function syncAll(resetSim) {
    if (resetSim) {
      ET.storage.saveDraft(currentLevel.id, blocks);
      resetEngineState();
    }
    ET.renderer.renderLevelNav(document.getElementById("levelNav"), currentLevel.id, persisted.completed, loadLevel);
    workspace.renderWorkspace(blocks, currentLevel, selectedZoneId, engine.activeBlockId);
    ET.renderer.renderFactory(engine);
    ET.renderer.renderCode(blocks, currentLevel.allowVariables, engine.activeBlockId);
    ET.renderer.renderTrace(engine.logs);
  }

  function loadLevel(levelId) {
    stopTimer();
    const found = ET.LEVELS.find((l) => l.id === levelId) || ET.LEVELS[0];
    currentLevel = found;
    selectedZoneId = "root";

    if (currentLevel.id === "sandbox") {
      customBoxes = currentLevel.boxes.map((b) => ({ ...b }));
    }

    const savedDraft = persisted.drafts[currentLevel.id];
    blocks = Array.isArray(savedDraft) && savedDraft.length > 0
      ? ET.cloneBlocksWithNewIds(savedDraft)
      : ET.cloneBlocksWithNewIds(currentLevel.starterBlocks);

    ET.renderer.renderMission(currentLevel);
    workspace.renderPalette(currentLevel);
    resetEngineState();
    syncAll(false);
  }

  function handleStepResult(res) {
    if (res.event === "send_ok") ET.audio.ok();
    else if (res.event === "send_err") ET.audio.err();
    else if (res.event !== "finished" && res.event !== "error") ET.audio.step();

    workspace.renderWorkspace(blocks, currentLevel, selectedZoneId, engine.activeBlockId);
    ET.renderer.renderFactory(engine);
    ET.renderer.renderCode(blocks, currentLevel.allowVariables, engine.activeBlockId);
    ET.renderer.renderTrace(engine.logs);

    if (engine.status === "error") {
      stopTimer();
      ET.audio.err();
      ET.renderer.renderStatusBanner(engine.errorMessage, "error");
      return true;
    }

    if (engine.status === "finished") {
      stopTimer();
      const report = engine.evaluateCompletion();
      if (report.passed && currentLevel.id !== "sandbox") {
        ET.audio.win();
        persisted = ET.storage.saveProgress(currentLevel.id, report.stars, report.usedBlocks);
        ET.renderer.renderLevelNav(document.getElementById("levelNav"), currentLevel.id, persisted.completed, loadLevel);
      }
      showResultModal(report);
      return true;
    }
    return false;
  }

  function stepOnce() {
    if (engine.status === "finished" || engine.status === "error") {
      resetEngineState();
    }
    engine.status = "paused";
    const res = engine.step();
    handleStepResult(res);
  }

  function runContinuous() {
    if (blocks.length === 0) {
      ET.renderer.renderStatusBanner("Adicione pelo menos um bloco antes de executar.", "warn");
      return;
    }
    if (engine.status === "finished" || engine.status === "error") {
      resetEngineState();
    }
    engine.status = "running";
    document.getElementById("btnRun").classList.add("hidden");
    document.getElementById("btnPause").classList.remove("hidden");

    const tick = () => {
      if (engine.status !== "running") return;
      const res = engine.step();
      const stopped = handleStepResult(res);
      if (!stopped && engine.status === "running") {
        const sliderVal = parseInt(document.getElementById("speedRange").value, 10) || 550;
        const delay = 1250 - sliderVal; // direita = mais rápido
        runTimer = setTimeout(tick, Math.max(120, delay));
      }
    };
    tick();
  }

  function showResultModal(report) {
    const stars = report.stars > 0 ? "★".repeat(report.stars) + "☆".repeat(3 - report.stars) : "—";
    document.getElementById("resultStars").textContent = currentLevel.id === "sandbox" ? "🧪" : stars;
    document.getElementById("resultTitle").textContent = report.title;
    document.getElementById("resultMessage").textContent = report.message;

    const metaVal = report.targetBlocks !== null ? `${report.usedBlocks}/${report.targetBlocks}` : String(report.usedBlocks);
    document.getElementById("resultStats").innerHTML = `
      <div class="stat-box"><strong>${engine.correct}/${engine.boxes.length}</strong><span>Acertos</span></div>
      <div class="stat-box"><strong>${metaVal}</strong><span>Blocos usados</span></div>
      <div class="stat-box"><strong>${engine.steps}</strong><span>Passos</span></div>
    `;

    const idx = ET.LEVELS.findIndex((l) => l.id === currentLevel.id);
    const hasNext = idx >= 0 && idx < ET.LEVELS.length - 1;
    const nextBtn = document.getElementById("btnResultNext");
    nextBtn.classList.toggle("hidden", !hasNext);
    nextBtn.textContent = currentLevel.id === "lvl7" ? "Ir para Bancada Livre →" : "Próximo nível →";

    document.getElementById("resultModal").classList.remove("hidden");
  }

  // ===== Eventos da Interface =====
  document.getElementById("btnRun").addEventListener("click", runContinuous);
  document.getElementById("btnStep").addEventListener("click", () => {
    stopTimer();
    stepOnce();
  });
  document.getElementById("btnPause").addEventListener("click", () => {
    if (engine) engine.status = "paused";
    stopTimer();
    ET.renderer.renderFactory(engine);
  });
  document.getElementById("btnResetSim").addEventListener("click", () => {
    stopTimer();
    resetEngineState();
    syncAll(false);
  });
  document.getElementById("btnClearWorkspace").addEventListener("click", () => {
    stopTimer();
    blocks = [];
    selectedZoneId = "root";
    syncAll(true);
  });

  document.getElementById("btnHint").addEventListener("click", () => {
    document.getElementById("hintBanner").classList.toggle("hidden");
  });
  document.getElementById("btnCloseHint").addEventListener("click", () => {
    document.getElementById("hintBanner").classList.add("hidden");
  });

  document.getElementById("btnSolution").addEventListener("click", () => {
    if (!currentLevel.solutionBlocks || !currentLevel.solutionBlocks.length) return;
    stopTimer();
    blocks = ET.cloneBlocksWithNewIds(currentLevel.solutionBlocks);
    selectedZoneId = "root";
    syncAll(true);
    ET.renderer.renderStatusBanner("Solução modelo carregada! Clique em 'Passo' para acompanhar cada decisão.", "ok");
  });

  document.getElementById("btnAudio").addEventListener("click", (e) => {
    const next = !ET.audio.isEnabled();
    ET.audio.setEnabled(next);
    ET.storage.saveSound(next);
    e.currentTarget.textContent = next ? "Som: On" : "Som: Off";
    e.currentTarget.setAttribute("aria-pressed", String(next));
  });

  document.getElementById("btnResetProgress").addEventListener("click", () => {
    persisted = ET.storage.clearAll();
    document.getElementById("btnAudio").textContent = "Som: On";
    ET.audio.setEnabled(true);
    loadLevel("lvl1");
  });

  // Modais
  document.getElementById("btnTeacher").addEventListener("click", () => {
    ET.renderer.renderTeacherModal();
    document.getElementById("teacherModal").classList.remove("hidden");
  });
  document.getElementById("btnCloseTeacher").addEventListener("click", () => {
    document.getElementById("teacherModal").classList.add("hidden");
  });
  document.getElementById("teacherModal").addEventListener("click", (e) => {
    if (e.target.id === "teacherModal") e.currentTarget.classList.add("hidden");
  });

  document.getElementById("btnResultStay").addEventListener("click", () => {
    document.getElementById("resultModal").classList.add("hidden");
  });
  document.getElementById("btnResultNext").addEventListener("click", () => {
    document.getElementById("resultModal").classList.add("hidden");
    const idx = ET.LEVELS.findIndex((l) => l.id === currentLevel.id);
    if (idx >= 0 && idx < ET.LEVELS.length - 1) {
      loadLevel(ET.LEVELS[idx + 1].id);
    }
  });

  // Abas Código / Rastreio
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      const target = btn.dataset.tab;
      document.getElementById("tabPortugol").classList.toggle("hidden", target !== "portugol");
      document.getElementById("tabPython").classList.toggle("hidden", target !== "python");
      document.getElementById("tabTrace").classList.toggle("hidden", target !== "trace");
    });
  });

  // Bancada Livre: gerador de caixas
  document.getElementById("btnSbAdd").addEventListener("click", () => {
    const cor = document.getElementById("sbColor").value;
    const peso = Math.max(1, Math.min(30, parseInt(document.getElementById("sbWeight").value, 10) || 5));
    const fragil = document.getElementById("sbFragile").checked;
    const urgente = document.getElementById("sbUrgent").checked;
    customBoxes.push({ id: `L-${String(sandboxSeq++).padStart(2, "0")}`, cor, peso, fragil, urgente });
    stopTimer();
    resetEngineState();
    syncAll(false);
  });

  document.getElementById("btnSbRandom").addEventListener("click", () => {
    const colors = ["azul", "amarelo", "vermelho", "verde"];
    customBoxes = [];
    for (let i = 0; i < 6; i++) {
      customBoxes.push({
        id: `R-${String(i + 1).padStart(2, "0")}`,
        cor: colors[Math.floor(Math.random() * colors.length)],
        peso: 2 + Math.floor(Math.random() * 15),
        fragil: Math.random() < 0.35,
        urgente: Math.random() < 0.3
      });
    }
    stopTimer();
    resetEngineState();
    syncAll(false);
  });

  document.getElementById("btnSbClear").addEventListener("click", () => {
    customBoxes = [];
    stopTimer();
    resetEngineState();
    syncAll(false);
  });

  // Estado inicial do botão de som e carregamento do nível 1
  const audioBtn = document.getElementById("btnAudio");
  audioBtn.textContent = ET.audio.isEnabled() ? "Som: On" : "Som: Off";
  audioBtn.setAttribute("aria-pressed", String(ET.audio.isEnabled()));

  loadLevel("lvl1");
})(window);
