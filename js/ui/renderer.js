(function (root) {
  const ET = (root.ExpressoTriagem = root.ExpressoTriagem || {});

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function boxCardHTML(box, isCurrent) {
    const cls = `box-card c-${esc(box.cor)}${isCurrent ? " current" : ""}`;
    const tags = [];
    if (box.fragil) tags.push('<span class="tag-mini tag-fragil">frágil</span>');
    if (box.urgente) tags.push('<span class="tag-mini tag-urgente">urgente</span>');
    return `
      <div class="${cls}" title="${esc(box.id)} • ${esc(box.cor)} • ${box.peso} kg${box.fragil ? " • frágil" : ""}${box.urgente ? " • urgente" : ""}">
        <div class="box-id">${esc(box.id)}</div>
        <div class="box-color-label">${esc(box.cor)}</div>
        <div class="box-weight">${box.peso} kg</div>
        ${tags.length ? `<div class="box-tags">${tags.join("")}</div>` : ""}
      </div>
    `;
  }

  ET.renderer = {
    renderLevelNav(container, activeId, completedMap, onSelect) {
      container.innerHTML = "";
      for (const lvl of ET.LEVELS) {
        const btn = document.createElement("button");
        btn.type = "button";
        const info = completedMap[lvl.id];
        btn.className = "level-pill" +
          (lvl.id === activeId ? " active" : "") +
          (info && info.stars >= 2 ? " done" : "");
        const mark = info && info.stars >= 2 ? " ★" : "";
        btn.textContent = lvl.id === "sandbox" ? "Bancada Livre" : `${lvl.shortLabel}${mark}`;
        btn.title = lvl.title;
        btn.addEventListener("click", () => onSelect(lvl.id));
        container.appendChild(btn);
      }
    },

    renderMission(level) {
      document.getElementById("levelConcept").textContent = level.concept;
      document.getElementById("levelDifficulty").textContent = level.difficulty;
      document.getElementById("levelTitle").textContent = level.title;
      document.getElementById("levelDesc").textContent = level.description;

      const rulesList = document.getElementById("rulesList");
      rulesList.innerHTML = level.rulesSummary
        .map((r) => `<span class="rule-chip">${esc(r)}</span>`)
        .join("");

      const targetChip = document.getElementById("targetChip");
      if (level.targetBlocks !== null) {
        targetChip.classList.remove("hidden");
        document.getElementById("targetBlocksText").textContent = `${level.targetBlocks} bloco(s)`;
      } else {
        targetChip.classList.add("hidden");
      }

      document.getElementById("btnSolution").classList.toggle("hidden", !level.solutionBlocks || !level.solutionBlocks.length);
      document.getElementById("sandboxControls").classList.toggle("hidden", level.id !== "sandbox");
      document.getElementById("hintText").textContent = `Dica: ${level.hint}`;
      document.getElementById("hintBanner").classList.add("hidden");
    },

    renderFactory(engine) {
      const remaining = engine.remainingCount();
      document.getElementById("queueCount").textContent = String(remaining);

      const queueEl = document.getElementById("queueBoxes");
      const waiting = engine.boxes.slice(engine.cursor + 1);
      if (waiting.length === 0) {
        queueEl.innerHTML = '<div class="scanner-empty">Sem mais caixas atrás do leitor.</div>';
      } else {
        queueEl.innerHTML = waiting.map((b) => boxCardHTML(b, false)).join("");
      }

      const scannerEl = document.getElementById("scannerBay");
      const current = engine.currentBox();
      if (current) {
        scannerEl.innerHTML = boxCardHTML(current, true);
        document.getElementById("scannerTag").textContent = `Lendo ${current.id}`;
      } else {
        scannerEl.innerHTML = '<div class="scanner-empty">Fila vazia</div>';
        document.getElementById("scannerTag").textContent = "Concluído";
      }

      const fb = document.getElementById("lastFeedback");
      fb.textContent = engine.lastFeedback.text;
      fb.className = "last-feedback" +
        (engine.lastFeedback.kind === "ok" ? " fb-ok" : engine.lastFeedback.kind === "err" ? " fb-err" : "");

      const rampsGrid = document.getElementById("rampsGrid");
      rampsGrid.innerHTML = engine.level.ramps
        .map((rId) => {
          const ramp = ET.RAMPS[rId];
          const count = engine.rampCounts[rId] || 0;
          let flash = "";
          if (engine.lastRampEvent && engine.lastRampEvent.rampId === rId) {
            flash = engine.lastRampEvent.ok ? " flash-ok" : " flash-err";
          }
          return `
            <div class="ramp-card${flash}" style="border-color:${ramp.border}; background:${ramp.bg}; color:${ramp.text}">
              <div class="ramp-name">${esc(ramp.short)}</div>
              <div class="ramp-count">${count}</div>
              <div class="ramp-sub">caixa(s)</div>
            </div>
          `;
        })
        .join("");

      const varsStrip = document.getElementById("varsStrip");
      const chips = [
        `<span class="var-chip">processadas: <strong>${engine.processed}/${engine.boxes.length}</strong></span>`,
        `<span class="var-chip var-ok">acertos: <strong>${engine.correct}</strong></span>`,
        `<span class="var-chip ${engine.errors > 0 ? "var-err" : ""}">erros: <strong>${engine.errors}</strong></span>`,
        `<span class="var-chip">passos: <strong>${engine.steps}</strong></span>`
      ];
      if (engine.level.allowVariables || engine.alerts > 0 || engine.vars.especiais > 0) {
        chips.push(`<span class="var-chip var-alert">alertas: <strong>${engine.alerts}</strong></span>`);
        chips.push(`<span class="var-chip var-special">especiais: <strong>${engine.vars.especiais}</strong></span>`);
      }
      varsStrip.innerHTML = chips.join("");

      const labelMap = {
        idle: "Pronto",
        running: "Executando...",
        paused: "Pausado",
        finished: "Finalizado",
        error: "Erro / Alerta"
      };
      document.getElementById("simStateLabel").textContent = labelMap[engine.status] || engine.status;
    },

    renderCode(blocks, usesVars, activeBlockId) {
      const pt = ET.translateToPortugol(blocks, usesVars);
      const py = ET.translateToPython(blocks, usesVars);

      const activePtLine = activeBlockId ? pt.lineByBlockId[activeBlockId] : null;
      const activePyLine = activeBlockId ? py.lineByBlockId[activeBlockId] : null;

      document.getElementById("tabPortugol").innerHTML = pt.lines
        .map((l) => `<div class="code-line${l.num === activePtLine ? " active-line" : ""}"><span class="line-num">${l.num}</span><span>${esc(l.text)}</span></div>`)
        .join("");

      document.getElementById("tabPython").innerHTML = py.lines
        .map((l) => `<div class="code-line${l.num === activePyLine ? " active-line" : ""}"><span class="line-num">${l.num}</span><span>${esc(l.text)}</span></div>`)
        .join("");
    },

    renderTrace(logs) {
      const el = document.getElementById("tabTrace");
      if (!logs || logs.length === 0) {
        el.innerHTML = '<div class="trace-item">Nenhuma instrução executada ainda.</div>';
        return;
      }
      el.innerHTML = logs
        .map((item) => `<div class="trace-item t-${esc(item.kind)}"><strong>#${item.step}</strong> ${esc(item.text)}</div>`)
        .join("");
    },

    renderStatusBanner(text, kind) {
      const el = document.getElementById("statusBanner");
      if (!text) {
        el.classList.add("hidden");
        el.textContent = "";
        return;
      }
      el.textContent = text;
      el.className = `status-banner status-${kind || "warn"}`;
    },

    renderTeacherModal() {
      const body = document.getElementById("teacherBody");
      const rows = ET.LEVELS.filter((l) => l.id !== "sandbox")
        .map(
          (l) => `
            <tr>
              <td><strong>${esc(l.shortLabel)}</strong></td>
              <td>${esc(l.concept)}</td>
              <td>${esc(l.targetBlocks)} blocos</td>
              <td>${esc(l.teacherNotes.commonMistake)}</td>
              <td>${esc(l.teacherNotes.tip)}</td>
            </tr>
          `
        )
        .join("");

      body.innerHTML = `
        <p><strong>Expresso Triagem</strong> foi projetado para turmas de Ensino Médio e disciplinas introdutórias de Algoritmos / Programação (CS1), conectando pensamento computacional visual (estilo Scratch) à leitura imediata de <strong>Portugol</strong> e <strong>Python</strong>.</p>
        <p><strong>Alinhamento BNCC Computação:</strong> algoritmos sequenciais, laços definidos e indefinidos, estruturas condicionais aninhadas, álgebra booleana (<code>E</code>/<code>OU</code>), rastreio de estado (teste de mesa) e depuração.</p>
        <table class="teacher-table">
          <thead>
            <tr>
              <th>Nível</th>
              <th>Conceito</th>
              <th>Meta</th>
              <th>Erro mais comum</th>
              <th>Sugestão de mediação</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <p><strong>Dica de dinâmica em sala:</strong> antes de clicar em <em>Executar</em>, peça à turma para prever o destino das duas primeiras caixas e depois percorra o algoritmo usando <em>Passo</em> com a aba <em>Rastreio</em> aberta.</p>
        <p>O repositório inclui um roteiro completo em <code>docs/PLANO_DE_AULA.md</code>.</p>
      `;
    }
  };
})(window);
