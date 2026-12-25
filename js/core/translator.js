(function (root) {
  const ET = (root.ExpressoTriagem = root.ExpressoTriagem || {});

  function pushLine(lines, lineByBlockId, indent, text, blockId) {
    const num = lines.length + 1;
    const pad = "  ".repeat(indent);
    lines.push({ num, text: pad + text, blockId: blockId || null });
    if (blockId && lineByBlockId[blockId] === undefined) {
      lineByBlockId[blockId] = num;
    }
  }

  ET.translateToPortugol = function (blocks, usesVars) {
    const lines = [];
    const map = {};

    pushLine(lines, map, 0, "programa {", null);
    pushLine(lines, map, 1, "funcao inicio() {", null);
    if (usesVars) {
      pushLine(lines, map, 2, "inteiro especiais = 0", null);
      pushLine(lines, map, 2, "inteiro alertas = 0", null);
    }

    function walk(list, indent) {
      if (!list.length) {
        pushLine(lines, map, indent, "// nenhum bloco aqui", null);
        return;
      }
      for (const blk of list) {
        if (blk.type === "repeat") {
          const n = Math.max(0, Number(blk.count) || 0);
          pushLine(lines, map, indent, `para (inteiro i = 1; i <= ${n}; i++) {`, blk.id);
          walk(blk.body || [], indent + 1);
          pushLine(lines, map, indent, "}", null);
        } else if (blk.type === "while_boxes") {
          pushLine(lines, map, indent, "enquanto (tem_caixa()) {", blk.id);
          walk(blk.body || [], indent + 1);
          pushLine(lines, map, indent, "}", null);
        } else if (blk.type === "if") {
          pushLine(lines, map, indent, `se (${ET.formatConditionPortugol(blk.cond)}) {`, blk.id);
          walk(blk.body || [], indent + 1);
          pushLine(lines, map, indent, "}", null);
        } else if (blk.type === "if_else") {
          pushLine(lines, map, indent, `se (${ET.formatConditionPortugol(blk.cond)}) {`, blk.id);
          walk(blk.body || [], indent + 1);
          pushLine(lines, map, indent, "} senao {", null);
          walk(blk.elseBody || [], indent + 1);
          pushLine(lines, map, indent, "}", null);
        } else if (blk.type === "send") {
          pushLine(lines, map, indent, `enviar_para("${blk.ramp}")`, blk.id);
        } else if (blk.type === "alert") {
          pushLine(lines, map, indent, "emitir_alerta()", blk.id);
        } else if (blk.type === "inc_var") {
          pushLine(lines, map, indent, "especiais = especiais + 1", blk.id);
        }
      }
    }

    walk(blocks || [], 2);
    pushLine(lines, map, 1, "}", null);
    pushLine(lines, map, 0, "}", null);

    return { lines, lineByBlockId: map };
  };

  ET.translateToPython = function (blocks, usesVars) {
    const lines = [];
    const map = {};

    if (usesVars) {
      pushLine(lines, map, 0, "especiais = 0", null);
      pushLine(lines, map, 0, "alertas = 0", null);
      pushLine(lines, map, 0, "", null);
    }

    function walk(list, indent) {
      if (!list.length) {
        pushLine(lines, map, indent, "pass  # nenhum bloco aqui", null);
        return;
      }
      for (const blk of list) {
        if (blk.type === "repeat") {
          const n = Math.max(0, Number(blk.count) || 0);
          pushLine(lines, map, indent, `for _ in range(${n}):`, blk.id);
          walk(blk.body || [], indent + 1);
        } else if (blk.type === "while_boxes") {
          pushLine(lines, map, indent, "while tem_caixa():", blk.id);
          walk(blk.body || [], indent + 1);
        } else if (blk.type === "if") {
          pushLine(lines, map, indent, `if ${ET.formatConditionPython(blk.cond)}:`, blk.id);
          walk(blk.body || [], indent + 1);
        } else if (blk.type === "if_else") {
          pushLine(lines, map, indent, `if ${ET.formatConditionPython(blk.cond)}:`, blk.id);
          walk(blk.body || [], indent + 1);
          pushLine(lines, map, indent, "else:", null);
          walk(blk.elseBody || [], indent + 1);
        } else if (blk.type === "send") {
          pushLine(lines, map, indent, `enviar_para("${blk.ramp}")`, blk.id);
        } else if (blk.type === "alert") {
          pushLine(lines, map, indent, "emitir_alerta()", blk.id);
        } else if (blk.type === "inc_var") {
          pushLine(lines, map, indent, "especiais += 1", blk.id);
        }
      }
    }

    walk(blocks || [], 0);
    return { lines, lineByBlockId: map };
  };
})(window);
