(function (root) {
  const ET = (root.ExpressoTriagem = root.ExpressoTriagem || {});

  const MAX_STEPS = 300;
  const MAX_NON_SEND_STREAK = 25;

  class TriagemEngine {
    constructor(level, blocks, boxesOverride) {
      this.level = level;
      this.blocks = blocks || [];
      this.boxes = (boxesOverride || level.boxes || []).map((b) => ({ ...b }));
      this.reset();
    }

    reset(newBlocks, newBoxes) {
      if (newBlocks) this.blocks = newBlocks;
      if (newBoxes) this.boxes = newBoxes.map((b) => ({ ...b }));

      this.cursor = 0;
      this.processed = 0;
      this.correct = 0;
      this.errors = 0;
      this.alerts = 0;
      this.vars = { especiais: 0 };
      this.steps = 0;
      this.nonSendStreak = 0;

      this.rampCounts = {};
      for (const rId of this.level.ramps || []) {
        this.rampCounts[rId] = 0;
      }
      this.lastRampEvent = null; // { rampId, ok }
      this.lastFeedback = { text: "Monte os blocos e clique em Executar ou Passo.", kind: "neutral" };

      this.stack = [{ list: this.blocks, index: 0, kind: "root" }];
      this.activeBlockId = null;
      this.status = "idle"; // idle | running | paused | finished | error
      this.errorMessage = "";
      this.logs = [];
    }

    currentBox() {
      return this.cursor < this.boxes.length ? this.boxes[this.cursor] : null;
    }

    remainingCount() {
      return Math.max(0, this.boxes.length - this.cursor);
    }

    addLog(text, kind) {
      this.logs.unshift({ step: this.steps, text, kind: kind || "info" });
      if (this.logs.length > 60) this.logs.pop();
    }

    /**
     * Avança exatamente 1 instrução lógica.
     * Retorna { done: boolean, event: string }
     */
    step() {
      if (this.status === "finished" || this.status === "error") {
        return { done: true, event: this.status };
      }

      if (this.steps >= MAX_STEPS) {
        this.status = "error";
        this.errorMessage = `Limite de ${MAX_STEPS} passos atingido. Verifique se há um laço infinito no programa.`;
        this.addLog(this.errorMessage, "warn");
        return { done: true, event: "error" };
      }

      // Desempilha frames concluídos até encontrar o próximo bloco executável
      while (this.stack.length > 0) {
        const top = this.stack[this.stack.length - 1];
        if (top.index < top.list.length) {
          break;
        }

        if (top.kind === "repeat") {
          top.remaining -= 1;
          if (top.remaining > 0) {
            top.index = 0;
            this.steps += 1;
            this.activeBlockId = top.blockId;
            this.addLog(`Repetindo laço (${top.remaining} volta(s) restante(s)).`, "eval");
            return { done: false, event: "loop_next" };
          }
        } else if (top.kind === "while_boxes") {
          if (this.currentBox()) {
            top.index = 0;
            this.steps += 1;
            this.activeBlockId = top.blockId;
            this.addLog(`Enquanto: ainda há ${this.remainingCount()} caixa(s) na esteira.`, "eval");
            return { done: false, event: "loop_next" };
          }
        }
        this.stack.pop();
      }

      if (this.stack.length === 0) {
        this.activeBlockId = null;
        this.status = "finished";
        this.addLog("Fim do programa.", "info");
        return { done: true, event: "finished" };
      }

      const frame = this.stack[this.stack.length - 1];
      const blk = frame.list[frame.index];
      frame.index += 1;
      this.steps += 1;
      this.activeBlockId = blk.id;
      this.lastRampEvent = null;

      if (blk.type === "repeat") {
        const count = Math.max(0, Math.min(30, parseInt(blk.count, 10) || 0));
        if (count > 0 && Array.isArray(blk.body) && blk.body.length > 0) {
          this.stack.push({
            list: blk.body,
            index: 0,
            kind: "repeat",
            remaining: count,
            blockId: blk.id
          });
          this.addLog(`Iniciando 'repita ${count} vezes'.`, "eval");
        } else {
          this.addLog("Bloco 'repita' vazio ou com 0 voltas — ignorado.", "warn");
        }
        return { done: false, event: "enter_repeat" };
      }

      if (blk.type === "while_boxes") {
        if (this.currentBox()) {
          if (Array.isArray(blk.body) && blk.body.length > 0) {
            this.stack.push({
              list: blk.body,
              index: 0,
              kind: "while_boxes",
              blockId: blk.id
            });
            this.addLog(`Enquanto verdadeiro: caixa ${this.currentBox().id} está no leitor.`, "eval");
          } else {
            this.status = "error";
            this.errorMessage = "O laço 'enquanto houver caixa' está vazio! Coloque blocos dentro dele.";
            this.addLog(this.errorMessage, "warn");
            return { done: true, event: "error" };
          }
        } else {
          this.addLog("Enquanto falso: não há mais caixas na esteira.", "eval");
        }
        return { done: false, event: "enter_while" };
      }

      if (blk.type === "if" || blk.type === "if_else") {
        const box = this.currentBox();
        if (!box) {
          this.status = "error";
          this.errorMessage = "Tentativa de testar uma caixa, mas a esteira está vazia!";
          this.addLog(this.errorMessage, "warn");
          return { done: true, event: "error" };
        }
        const result = ET.evaluateCondition(blk.cond, box);
        this.nonSendStreak += 1;
        this.checkInfiniteStreak();
        if (this.status === "error") return { done: true, event: "error" };

        if (result.value) {
          this.addLog(`SE verdadeiro em ${box.id}: ${result.detail}.`, "eval");
          if (Array.isArray(blk.body) && blk.body.length > 0) {
            this.stack.push({ list: blk.body, index: 0, kind: "branch", blockId: blk.id });
          }
        } else {
          this.addLog(`SE falso em ${box.id}: ${result.detail}.`, "eval");
          if (blk.type === "if_else" && Array.isArray(blk.elseBody) && blk.elseBody.length > 0) {
            this.stack.push({ list: blk.elseBody, index: 0, kind: "branch", blockId: blk.id });
          }
        }
        return { done: false, event: "eval_if" };
      }

      if (blk.type === "alert") {
        this.alerts += 1;
        this.nonSendStreak += 1;
        this.addLog(`Alerta emitido no painel (total: ${this.alerts}).`, "warn");
        this.lastFeedback = { text: `Alerta registrado (#${this.alerts}).`, kind: "neutral" };
        this.checkInfiniteStreak();
        return { done: this.status === "error", event: this.status === "error" ? "error" : "alert" };
      }

      if (blk.type === "inc_var") {
        this.vars.especiais += 1;
        this.nonSendStreak += 1;
        this.addLog(`Variável 'especiais' atualizada para ${this.vars.especiais}.`, "info");
        this.lastFeedback = { text: `especiais = ${this.vars.especiais}`, kind: "neutral" };
        this.checkInfiniteStreak();
        return { done: this.status === "error", event: this.status === "error" ? "error" : "inc_var" };
      }

      if (blk.type === "send") {
        const box = this.currentBox();
        if (!box) {
          this.status = "error";
          this.errorMessage = "Você tentou enviar uma caixa, mas a fila já acabou!";
          this.addLog(this.errorMessage, "warn");
          return { done: true, event: "error" };
        }
        this.nonSendStreak = 0;
        const chosen = blk.ramp;
        this.rampCounts[chosen] = (this.rampCounts[chosen] || 0) + 1;
        this.cursor += 1;
        this.processed += 1;

        const chosenLabel = ET.RAMPS[chosen]?.label || chosen;
        if (typeof this.level.expectedRamp === "function") {
          const expected = this.level.expectedRamp(box);
          const expectedLabel = ET.RAMPS[expected]?.label || expected;
          const ok = chosen === expected;
          if (ok) {
            this.correct += 1;
            this.lastRampEvent = { rampId: chosen, ok: true };
            this.lastFeedback = { text: `✓ ${box.id} enviada corretamente para ${chosenLabel}.`, kind: "ok" };
            this.addLog(`✓ ${box.id} → ${chosenLabel} (correto).`, "ok");
          } else {
            this.errors += 1;
            this.lastRampEvent = { rampId: chosen, ok: false };
            this.lastFeedback = {
              text: `✗ ${box.id} foi para ${chosenLabel}, mas o esperado era ${expectedLabel}.`,
              kind: "err"
            };
            this.addLog(`✗ ${box.id} → ${chosenLabel} (esperado: ${expectedLabel}).`, "err");
          }
          return { done: false, event: ok ? "send_ok" : "send_err" };
        } else {
          this.correct += 1;
          this.lastRampEvent = { rampId: chosen, ok: true };
          this.lastFeedback = { text: `${box.id} enviada para ${chosenLabel} (modo livre).`, kind: "ok" };
          this.addLog(`${box.id} → ${chosenLabel}.`, "ok");
          return { done: false, event: "send_ok" };
        }
      }

      return { done: false, event: "noop" };
    }

    checkInfiniteStreak() {
      if (this.nonSendStreak >= MAX_NON_SEND_STREAK) {
        this.status = "error";
        this.errorMessage = "Atenção: o programa ficou preso repetindo sem enviar a caixa atual! Lembre-se de incluir 'enviar caixa' em todos os caminhos do laço.";
        this.addLog(this.errorMessage, "warn");
      }
    }

    evaluateCompletion() {
      const totalBoxes = this.boxes.length;
      const usedBlocks = ET.countBlocks(this.blocks);
      const isSandbox = this.level.id === "sandbox";

      if (isSandbox) {
        return {
          passed: this.processed === totalBoxes && totalBoxes > 0,
          stars: 0,
          title: totalBoxes === 0 ? "Fila vazia" : "Execução concluída na Bancada Livre",
          message: `Foram processadas ${this.processed} de ${totalBoxes} caixas com ${usedBlocks} bloco(s).`,
          usedBlocks,
          targetBlocks: null,
          bonusOk: true
        };
      }

      const allProcessed = this.processed === totalBoxes;
      const zeroErrors = this.errors === 0;
      const specialExpected = typeof this.level.expectedSpecialCount === "function"
        ? this.level.expectedSpecialCount(this.boxes)
        : null;
      const alertsExpected = typeof this.level.expectedAlertsCount === "function"
        ? this.level.expectedAlertsCount(this.boxes)
        : null;

      const specialOk = specialExpected === null || this.vars.especiais === specialExpected;
      const alertsOk = alertsExpected === null || this.alerts === alertsExpected;
      const bonusOk = specialOk && alertsOk;

      if (!allProcessed) {
        return {
          passed: false,
          stars: 0,
          title: "Quase lá — faltaram caixas!",
          message: `Seu programa processou ${this.processed} de ${totalBoxes} caixas. Confira se o laço cobre toda a fila.`,
          usedBlocks,
          targetBlocks: this.level.targetBlocks,
          bonusOk
        };
      }

      if (!zeroErrors) {
        return {
          passed: false,
          stars: 1,
          title: "Todas entregues, mas com desvios",
          message: `${this.correct} caixa(s) foram para o destino certo e ${this.errors} erraram. Use o botão 'Passo' e a aba Rastreio para depurar.`,
          usedBlocks,
          targetBlocks: this.level.targetBlocks,
          bonusOk
        };
      }

      if (!bonusOk) {
        const parts = [];
        if (!specialOk) parts.push(`especiais = ${this.vars.especiais} (esperado: ${specialExpected})`);
        if (!alertsOk) parts.push(`alertas = ${this.alerts} (esperado: ${alertsExpected})`);
        return {
          passed: false,
          stars: 2,
          title: "Triagem perfeita, revise a auditoria!",
          message: `Todas as caixas chegaram certas, mas faltou ajustar o registro: ${parts.join(" e ")}.`,
          usedBlocks,
          targetBlocks: this.level.targetBlocks,
          bonusOk: false
        };
      }

      const hitTarget = this.level.targetBlocks !== null && usedBlocks <= this.level.targetBlocks;
      return {
        passed: true,
        stars: hitTarget ? 3 : 2,
        title: hitTarget ? "Solução exemplar!" : "Nível concluído!",
        message: hitTarget
          ? `Você acertou todas as ${totalBoxes} caixas dentro da meta de ${this.level.targetBlocks} blocos!`
          : `Todas as ${totalBoxes} caixas foram separadas corretamente! Dá para enxugar de ${usedBlocks} para até ${this.level.targetBlocks} blocos.`,
        usedBlocks,
        targetBlocks: this.level.targetBlocks,
        bonusOk: true
      };
    }
  }

  ET.TriagemEngine = TriagemEngine;
})(window);
