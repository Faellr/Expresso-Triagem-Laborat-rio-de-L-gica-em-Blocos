(function (root) {
  const ET = (root.ExpressoTriagem = root.ExpressoTriagem || {});

  let uidCounter = 1;
  function nextId() {
    return "blk_" + (uidCounter++);
  }

  ET.BLOCK_CATALOG = [
    {
      type: "repeat",
      category: "control",
      label: "repita [N] vezes",
      hint: "Repete os blocos internos uma quantidade fixa"
    },
    {
      type: "while_boxes",
      category: "control",
      label: "enquanto houver caixa",
      hint: "Continua até esvaziar a fila da esteira"
    },
    {
      type: "if",
      category: "decision",
      label: "se [condição] então",
      hint: "Executa se a regra for verdadeira"
    },
    {
      type: "if_else",
      category: "decision",
      label: "se [condição] ... senão",
      hint: "Escolhe entre dois caminhos"
    },
    {
      type: "send",
      category: "action",
      label: "enviar caixa para [rampa]",
      hint: "Move a caixa atual para a rampa escolhida"
    },
    {
      type: "alert",
      category: "action",
      label: "emitir alerta no painel",
      hint: "Incrementa alertas de auditoria"
    },
    {
      type: "inc_var",
      category: "variable",
      label: "somar 1 em especiais",
      hint: "Atualiza a variável contadora"
    }
  ];

  ET.createBlock = function (type, level) {
    const defaultCondId = (level && level.unlockedConditions && level.unlockedConditions[0]) || "cor_azul";
    const secondCondId = (level && level.unlockedConditions && level.unlockedConditions[1]) || defaultCondId;
    const defaultRamp = (level && level.ramps && level.ramps[0]) || "comum";

    switch (type) {
      case "repeat":
        return {
          id: nextId(),
          type: "repeat",
          count: level && level.boxes ? Math.max(1, level.boxes.length) : 3,
          body: []
        };
      case "while_boxes":
        return {
          id: nextId(),
          type: "while_boxes",
          body: []
        };
      case "if":
        return {
          id: nextId(),
          type: "if",
          cond: { left: defaultCondId, useSecond: false, op: "E", right: secondCondId },
          body: []
        };
      case "if_else":
        return {
          id: nextId(),
          type: "if_else",
          cond: { left: defaultCondId, useSecond: false, op: "E", right: secondCondId },
          body: [],
          elseBody: []
        };
      case "send":
        return {
          id: nextId(),
          type: "send",
          ramp: defaultRamp
        };
      case "alert":
        return {
          id: nextId(),
          type: "alert"
        };
      case "inc_var":
        return {
          id: nextId(),
          type: "inc_var",
          variable: "especiais"
        };
      default:
        throw new Error("Tipo de bloco desconhecido: " + type);
    }
  };

  ET.cloneBlocksWithNewIds = function (list) {
    if (!Array.isArray(list)) return [];
    return list.map((b) => {
      const copy = { ...b, id: nextId() };
      if (b.cond) copy.cond = { ...b.cond };
      if (Array.isArray(b.body)) copy.body = ET.cloneBlocksWithNewIds(b.body);
      if (Array.isArray(b.elseBody)) copy.elseBody = ET.cloneBlocksWithNewIds(b.elseBody);
      return copy;
    });
  };

  ET.countBlocks = function (list) {
    if (!Array.isArray(list)) return 0;
    let total = 0;
    for (const blk of list) {
      total += 1;
      if (Array.isArray(blk.body)) total += ET.countBlocks(blk.body);
      if (Array.isArray(blk.elseBody)) total += ET.countBlocks(blk.elseBody);
    }
    return total;
  };

  ET.findBlockById = function (list, id) {
    for (const blk of list) {
      if (blk.id === id) return blk;
      if (Array.isArray(blk.body)) {
        const found = ET.findBlockById(blk.body, id);
        if (found) return found;
      }
      if (Array.isArray(blk.elseBody)) {
        const found = ET.findBlockById(blk.elseBody, id);
        if (found) return found;
      }
    }
    return null;
  };

  ET.isDescendant = function (rootBlock, possibleChildId) {
    if (!rootBlock) return false;
    if (rootBlock.id === possibleChildId) return true;
    const inBody = Array.isArray(rootBlock.body) && rootBlock.body.some((c) => ET.isDescendant(c, possibleChildId));
    const inElse = Array.isArray(rootBlock.elseBody) && rootBlock.elseBody.some((c) => ET.isDescendant(c, possibleChildId));
    return inBody || inElse;
  };

  ET.evaluateCondition = function (cond, box) {
    const leftDef = ET.CONDITION_MAP[cond.left];
    const leftVal = leftDef ? leftDef.test(box) : false;
    if (!cond.useSecond) {
      return {
        value: leftVal,
        detail: `${leftDef ? leftDef.label : cond.left} (${leftVal ? "V" : "F"})`
      };
    }
    const rightDef = ET.CONDITION_MAP[cond.right];
    const rightVal = rightDef ? rightDef.test(box) : false;
    const op = cond.op === "OU" ? "OU" : "E";
    const value = op === "E" ? leftVal && rightVal : leftVal || rightVal;
    return {
      value,
      detail: `(${leftDef ? leftDef.label : cond.left} [${leftVal ? "V" : "F"}] ${op} ${rightDef ? rightDef.label : cond.right} [${rightVal ? "V" : "F"}])`
    };
  };

  ET.formatConditionPortugol = function (cond) {
    const l = ET.CONDITION_MAP[cond.left]?.portugol || cond.left;
    if (!cond.useSecond) return l;
    const r = ET.CONDITION_MAP[cond.right]?.portugol || cond.right;
    const op = cond.op === "OU" ? "ou" : "e";
    return `${l} ${op} ${r}`;
  };

  ET.formatConditionPython = function (cond) {
    const l = ET.CONDITION_MAP[cond.left]?.python || cond.left;
    if (!cond.useSecond) return l;
    const r = ET.CONDITION_MAP[cond.right]?.python || cond.right;
    const op = cond.op === "OU" ? "or" : "and";
    return `${l} ${op} ${r}`;
  };
})(window);
