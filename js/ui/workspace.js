(function (root) {
  const ET = (root.ExpressoTriagem = root.ExpressoTriagem || {});

  function getZoneList(rootBlocks, zoneId) {
    if (zoneId === "root") return rootBlocks;
    const [blkId, slot] = zoneId.split(":");
    const blk = ET.findBlockById(rootBlocks, blkId);
    if (!blk) return null;
    if (slot === "else") return blk.elseBody || (blk.elseBody = []);
    return blk.body || (blk.body = []);
  }

  function removeBlockFromTree(list, id) {
    for (let i = 0; i < list.length; i++) {
      const blk = list[i];
      if (blk.id === id) {
        return list.splice(i, 1)[0];
      }
      if (Array.isArray(blk.body)) {
        const res = removeBlockFromTree(blk.body, id);
        if (res) return res;
      }
      if (Array.isArray(blk.elseBody)) {
        const res = removeBlockFromTree(blk.elseBody, id);
        if (res) return res;
      }
    }
    return null;
  }

  function zoneDisplayLabel(rootBlocks, zoneId) {
    if (zoneId === "root") return "Programa principal";
    const [blkId, slot] = zoneId.split(":");
    const blk = ET.findBlockById(rootBlocks, blkId);
    if (!blk) return "Programa principal";
    if (blk.type === "repeat") return `Dentro de repita (${blk.count}x)`;
    if (blk.type === "while_boxes") return "Dentro de enquanto houver caixa";
    if (slot === "else") return "Ramo senão";
    return "Ramo então (se)";
  }

  ET.createWorkspace = function (callbacks) {
    let dragPayload = null; // { mode: 'new', type } | { mode: 'move', blockId }

    function buildConditionSelects(blk, level) {
      const wrap = document.createElement("span");
      wrap.style.display = "inline-flex";
      wrap.style.flexWrap = "wrap";
      wrap.style.alignItems = "center";
      wrap.style.gap = "4px";

      const makeSelect = (value, onChange) => {
        const sel = document.createElement("select");
        for (const cId of level.unlockedConditions) {
          const def = ET.CONDITION_MAP[cId];
          if (!def) continue;
          const opt = document.createElement("option");
          opt.value = cId;
          opt.textContent = def.label;
          if (cId === value) opt.selected = true;
          sel.appendChild(opt);
        }
        sel.addEventListener("change", () => onChange(sel.value));
        return sel;
      };

      wrap.appendChild(
        makeSelect(blk.cond.left, (val) => {
          blk.cond.left = val;
          callbacks.onChange();
        })
      );

      if (level.allowCompound) {
        if (blk.cond.useSecond) {
          const opSel = document.createElement("select");
          ["E", "OU"].forEach((op) => {
            const opt = document.createElement("option");
            opt.value = op;
            opt.textContent = op;
            if (blk.cond.op === op) opt.selected = true;
            opSel.appendChild(opt);
          });
          opSel.addEventListener("change", () => {
            blk.cond.op = opSel.value;
            callbacks.onChange();
          });
          wrap.appendChild(opSel);

          wrap.appendChild(
            makeSelect(blk.cond.right, (val) => {
              blk.cond.right = val;
              callbacks.onChange();
            })
          );

          const remBtn = document.createElement("button");
          remBtn.type = "button";
          remBtn.className = "toggle-compound";
          remBtn.textContent = "−";
          remBtn.title = "Remover segunda condição";
          remBtn.addEventListener("click", () => {
            blk.cond.useSecond = false;
            callbacks.onChange(true);
          });
          wrap.appendChild(remBtn);
        } else {
          const addBtn = document.createElement("button");
          addBtn.type = "button";
          addBtn.className = "toggle-compound";
          addBtn.textContent = "+ E/OU";
          addBtn.title = "Combinar duas condições lógicas";
          addBtn.addEventListener("click", () => {
            blk.cond.useSecond = true;
            callbacks.onChange(true);
          });
          wrap.appendChild(addBtn);
        }
      }

      return wrap;
    }

    function wireDropzone(el, zoneId, rootBlocks, level) {
      el.addEventListener("dragover", (e) => {
        e.preventDefault();
        e.stopPropagation();
        el.classList.add("drag-over");
      });
      el.addEventListener("dragleave", (e) => {
        if (e.target === el) el.classList.remove("drag-over");
      });
      el.addEventListener("drop", (e) => {
        e.preventDefault();
        e.stopPropagation();
        el.classList.remove("drag-over");
        if (!dragPayload) return;

        const targetList = getZoneList(rootBlocks, zoneId);
        if (!targetList) return;

        if (dragPayload.mode === "new") {
          const newBlk = ET.createBlock(dragPayload.type, level);
          targetList.push(newBlk);
          callbacks.onSelectZone(zoneId);
          callbacks.onAdded(newBlk);
        } else if (dragPayload.mode === "move") {
          const movingBlk = ET.findBlockById(rootBlocks, dragPayload.blockId);
          if (!movingBlk) return;
          if (zoneId !== "root") {
            const parentId = zoneId.split(":")[0];
            if (ET.isDescendant(movingBlk, parentId)) {
              return; // evita ciclo no AST
            }
          }
          const extracted = removeBlockFromTree(rootBlocks, dragPayload.blockId);
          if (extracted) {
            targetList.push(extracted);
            callbacks.onSelectZone(zoneId);
            callbacks.onChange(true);
          }
        }
        dragPayload = null;
      });
    }

    function renderBlockList(list, container, zoneId, rootBlocks, level, selectedZoneId, activeBlockId) {
      container.innerHTML = "";
      container.dataset.zoneId = zoneId;
      container.classList.toggle("selected-zone", zoneId === selectedZoneId);
      wireDropzone(container, zoneId, rootBlocks, level);

      if (list.length === 0) {
        const empty = document.createElement("div");
        empty.className = "dropzone-empty";
        empty.textContent = "Arraste ou clique em um bloco para adicionar aqui.";
        container.appendChild(empty);
      }

      list.forEach((blk, idx) => {
        const card = document.createElement("div");
        const catClass =
          blk.type === "repeat" || blk.type === "while_boxes"
            ? "block-ctrl"
            : blk.type === "if" || blk.type === "if_else"
            ? "block-dec"
            : blk.type === "inc_var"
            ? "block-var"
            : "block-act";

        card.className = `code-block ${catClass}` + (blk.id === activeBlockId ? " active-exec" : "");
        card.dataset.blockId = blk.id;
        card.draggable = true;

        card.addEventListener("dragstart", (e) => {
          e.stopPropagation();
          dragPayload = { mode: "move", blockId: blk.id };
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", blk.id);
        });
        card.addEventListener("dragend", () => {
          dragPayload = null;
        });

        const head = document.createElement("div");
        head.className = "block-head";

        const grip = document.createElement("span");
        grip.className = "drag-handle";
        grip.textContent = "⋮⋮";
        grip.title = "Arrastar bloco";
        head.appendChild(grip);

        if (blk.type === "repeat") {
          head.append("repita ");
          const numInput = document.createElement("input");
          numInput.type = "number";
          numInput.min = "1";
          numInput.max = "20";
          numInput.value = String(blk.count);
          numInput.addEventListener("change", () => {
            const v = Math.max(1, Math.min(20, parseInt(numInput.value, 10) || 1));
            blk.count = v;
            numInput.value = String(v);
            callbacks.onChange();
          });
          head.appendChild(numInput);
          head.append(" vezes");
        } else if (blk.type === "while_boxes") {
          head.append("enquanto houver caixa");
        } else if (blk.type === "if" || blk.type === "if_else") {
          head.append("se ");
          head.appendChild(buildConditionSelects(blk, level));
          head.append(" então");
        } else if (blk.type === "send") {
          head.append("enviar caixa para ");
          const dot = document.createElement("span");
          dot.className = "color-dot";
          dot.style.background = ET.RAMPS[blk.ramp]?.border || "#64748b";
          head.appendChild(dot);

          const sel = document.createElement("select");
          for (const rId of level.ramps) {
            const rDef = ET.RAMPS[rId];
            const opt = document.createElement("option");
            opt.value = rId;
            opt.textContent = rDef.label;
            if (rId === blk.ramp) opt.selected = true;
            sel.appendChild(opt);
          }
          sel.addEventListener("change", () => {
            blk.ramp = sel.value;
            dot.style.background = ET.RAMPS[blk.ramp]?.border || "#64748b";
            callbacks.onChange();
          });
          head.appendChild(sel);
        } else if (blk.type === "alert") {
          head.append("emitir alerta no painel");
        } else if (blk.type === "inc_var") {
          head.append("somar 1 em especiais");
        }

        // Botões de utilidade (mover ↑/↓ e remover)
        const actions = document.createElement("div");
        actions.className = "block-actions";

        const upBtn = document.createElement("button");
        upBtn.type = "button";
        upBtn.className = "blk-btn";
        upBtn.textContent = "↑";
        upBtn.title = "Mover para cima";
        upBtn.disabled = idx === 0;
        upBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
          callbacks.onChange(true);
        });

        const downBtn = document.createElement("button");
        downBtn.type = "button";
        downBtn.className = "blk-btn";
        downBtn.textContent = "↓";
        downBtn.title = "Mover para baixo";
        downBtn.disabled = idx === list.length - 1;
        downBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          [list[idx], list[idx + 1]] = [list[idx + 1], list[idx]];
          callbacks.onChange(true);
        });

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "blk-btn danger";
        delBtn.textContent = "×";
        delBtn.title = "Remover bloco";
        delBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          list.splice(idx, 1);
          callbacks.onRemove(blk.id);
        });

        actions.append(upBtn, downBtn, delBtn);
        head.appendChild(actions);
        card.appendChild(head);

        // Corpos aninhados
        if (blk.type === "repeat" || blk.type === "while_boxes" || blk.type === "if" || blk.type === "if_else") {
          const bodyZoneId = `${blk.id}:body`;
          const bodyEl = document.createElement("div");
          bodyEl.className = "block-dropzone nested-zone";
          renderBlockList(blk.body || (blk.body = []), bodyEl, bodyZoneId, rootBlocks, level, selectedZoneId, activeBlockId);
          card.appendChild(bodyEl);

          const foot = document.createElement("div");
          foot.className = "zone-footer";
          const selZoneBtn = document.createElement("button");
          selZoneBtn.type = "button";
          selZoneBtn.className = "zone-select-btn" + (selectedZoneId === bodyZoneId ? " active" : "");
          selZoneBtn.textContent = selectedZoneId === bodyZoneId ? "✓ Inserindo aqui" : "+ Inserir aqui";
          selZoneBtn.addEventListener("click", () => callbacks.onSelectZone(bodyZoneId));
          foot.appendChild(selZoneBtn);
          card.appendChild(foot);
        }

        if (blk.type === "if_else") {
          const elseLbl = document.createElement("div");
          elseLbl.className = "else-divider";
          elseLbl.textContent = "senão";
          card.appendChild(elseLbl);

          const elseZoneId = `${blk.id}:else`;
          const elseEl = document.createElement("div");
          elseEl.className = "block-dropzone nested-zone";
          renderBlockList(blk.elseBody || (blk.elseBody = []), elseEl, elseZoneId, rootBlocks, level, selectedZoneId, activeBlockId);
          card.appendChild(elseEl);

          const foot2 = document.createElement("div");
          foot2.className = "zone-footer";
          const selElseBtn = document.createElement("button");
          selElseBtn.type = "button";
          selElseBtn.className = "zone-select-btn" + (selectedZoneId === elseZoneId ? " active" : "");
          selElseBtn.textContent = selectedZoneId === elseZoneId ? "✓ Inserindo no senão" : "+ Inserir no senão";
          selElseBtn.addEventListener("click", () => callbacks.onSelectZone(elseZoneId));
          foot2.appendChild(selElseBtn);
          card.appendChild(foot2);
        }

        container.appendChild(card);
      });
    }

    return {
      renderPalette(level) {
        const container = document.getElementById("paletteContainer");
        container.innerHTML = "";
        const groups = [
          { key: "control", title: "Controle" },
          { key: "decision", title: "Decisão" },
          { key: "action", title: "Ação" },
          { key: "variable", title: "Variáveis" }
        ];

        for (const g of groups) {
          const items = ET.BLOCK_CATALOG.filter(
            (item) => item.category === g.key && level.unlockedBlocks.includes(item.type)
          );
          if (!items.length) continue;

          const section = document.createElement("div");
          section.className = "palette-group";
          const title = document.createElement("div");
          title.className = "palette-group-title";
          title.textContent = g.title;
          section.appendChild(title);

          for (const item of items) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `palette-item cat-${item.category}`;
            btn.draggable = true;
            btn.innerHTML = `<span>${item.label}</span><small>${item.hint}</small>`;

            btn.addEventListener("click", () => callbacks.onPaletteClick(item.type));
            btn.addEventListener("dragstart", (e) => {
              dragPayload = { mode: "new", type: item.type };
              e.dataTransfer.effectAllowed = "copy";
              e.dataTransfer.setData("text/plain", item.type);
            });
            btn.addEventListener("dragend", () => {
              dragPayload = null;
            });

            section.appendChild(btn);
          }
          container.appendChild(section);
        }
      },

      renderWorkspace(rootBlocks, level, selectedZoneId, activeBlockId) {
        const rootEl = document.getElementById("workspaceRoot");
        renderBlockList(rootBlocks, rootEl, "root", rootBlocks, level, selectedZoneId, activeBlockId);

        const targetInfo = document.getElementById("targetZoneInfo");
        targetInfo.innerHTML = `Inserir em: <strong>${zoneDisplayLabel(rootBlocks, selectedZoneId)}</strong>`;
        if (selectedZoneId !== "root") {
          const backBtn = document.createElement("button");
          backBtn.type = "button";
          backBtn.className = "zone-select-btn";
          backBtn.style.marginLeft = "8px";
          backBtn.textContent = "Voltar ao principal";
          backBtn.addEventListener("click", () => callbacks.onSelectZone("root"));
          targetInfo.appendChild(backBtn);
        }

        const total = ET.countBlocks(rootBlocks);
        const countEl = document.getElementById("blockCountLabel");
        countEl.textContent = level.targetBlocks !== null
          ? `${total} bloco(s) (meta: ${level.targetBlocks})`
          : `${total} bloco(s)`;
      },

      getZoneList
    };
  };
})(window);
