(function (root) {
  const ET = (root.ExpressoTriagem = root.ExpressoTriagem || {});

  ET.COLORS = {
    azul: { label: "azul", hex: "#2563eb", soft: "#dbeafe" },
    amarelo: { label: "amarelo", hex: "#eab308", soft: "#fef9c3" },
    vermelho: { label: "vermelho", hex: "#dc2626", soft: "#fee2e2" },
    verde: { label: "verde", hex: "#16a34a", soft: "#dcfce7" }
  };

  ET.RAMPS = {
    azul: { id: "azul", label: "Rampa Azul", short: "Azul", border: "#2563eb", bg: "#eff6ff", text: "#1e40af" },
    vermelho: { id: "vermelho", label: "Rampa Vermelha", short: "Vermelha", border: "#dc2626", bg: "#fef2f2", text: "#991b1b" },
    amarelo: { id: "amarelo", label: "Rampa Amarela", short: "Amarela", border: "#ca8a04", bg: "#fefce8", text: "#854d0e" },
    verde: { id: "verde", label: "Rampa Verde", short: "Verde", border: "#16a34a", bg: "#f0fdf4", text: "#166534" },
    comum: { id: "comum", label: "Rampa Comum", short: "Comum", border: "#64748b", bg: "#f8fafc", text: "#334155" },
    fragil: { id: "fragil", label: "Rampa Frágil", short: "Frágil", border: "#c2410c", bg: "#fff7ed", text: "#9a3412" },
    pesados: { id: "pesados", label: "Rampa Pesados", short: "Pesados", border: "#7c3aed", bg: "#f5f3ff", text: "#5b21b6" },
    expresso: { id: "expresso", label: "Rampa Expresso", short: "Expresso", border: "#be123c", bg: "#fff1f2", text: "#9f1239" },
    revisao: { id: "revisao", label: "Rampa Revisão", short: "Revisão", border: "#0f766e", bg: "#f0fdfa", text: "#115e59" }
  };

  ET.CONDITIONS = [
    {
      id: "cor_azul",
      label: "cor = azul",
      portugol: 'caixa.cor == "azul"',
      python: 'caixa["cor"] == "azul"',
      test: (box) => box.cor === "azul"
    },
    {
      id: "cor_vermelho",
      label: "cor = vermelho",
      portugol: 'caixa.cor == "vermelho"',
      python: 'caixa["cor"] == "vermelho"',
      test: (box) => box.cor === "vermelho"
    },
    {
      id: "cor_amarelo",
      label: "cor = amarelo",
      portugol: 'caixa.cor == "amarelo"',
      python: 'caixa["cor"] == "amarelo"',
      test: (box) => box.cor === "amarelo"
    },
    {
      id: "cor_verde",
      label: "cor = verde",
      portugol: 'caixa.cor == "verde"',
      python: 'caixa["cor"] == "verde"',
      test: (box) => box.cor === "verde"
    },
    {
      id: "peso_ge_10",
      label: "peso >= 10 kg",
      portugol: "caixa.peso >= 10",
      python: 'caixa["peso"] >= 10',
      test: (box) => box.peso >= 10
    },
    {
      id: "peso_gt_10",
      label: "peso > 10 kg",
      portugol: "caixa.peso > 10",
      python: 'caixa["peso"] > 10',
      test: (box) => box.peso > 10
    },
    {
      id: "peso_le_5",
      label: "peso <= 5 kg",
      portugol: "caixa.peso <= 5",
      python: 'caixa["peso"] <= 5',
      test: (box) => box.peso <= 5
    },
    {
      id: "eh_fragil",
      label: "caixa é frágil",
      portugol: "caixa.fragil == verdadeiro",
      python: 'caixa["fragil"]',
      test: (box) => Boolean(box.fragil)
    },
    {
      id: "nao_fragil",
      label: "caixa não é frágil",
      portugol: "nao caixa.fragil",
      python: 'not caixa["fragil"]',
      test: (box) => !box.fragil
    },
    {
      id: "eh_urgente",
      label: "caixa é urgente",
      portugol: "caixa.urgente == verdadeiro",
      python: 'caixa["urgente"]',
      test: (box) => Boolean(box.urgente)
    }
  ];

  ET.CONDITION_MAP = Object.fromEntries(ET.CONDITIONS.map((c) => [c.id, c]));

  ET.LEVELS = [
    {
      id: "lvl1",
      number: 1,
      shortLabel: "1",
      title: "Nível 1 — Primeiros Envios",
      concept: "Sequência",
      difficulty: "Fácil",
      description: "Envie cada caixa da esteira para a rampa da mesma cor, respeitando a ordem de chegada.",
      rulesSummary: [
        "1ª caixa (azul) → Rampa Azul",
        "2ª caixa (vermelho) → Rampa Vermelha",
        "3ª caixa (amarelo) → Rampa Amarela"
      ],
      ramps: ["azul", "vermelho", "amarelo"],
      unlockedBlocks: ["send"],
      unlockedConditions: [],
      allowCompound: false,
      allowVariables: false,
      targetBlocks: 3,
      hint: "Em sequência, cada comando roda na ordem de cima para baixo. Adicione 3 blocos 'enviar caixa' na ordem azul, vermelho e amarelo.",
      boxes: [
        { id: "A-01", cor: "azul", peso: 3, fragil: false, urgente: false },
        { id: "A-02", cor: "vermelho", peso: 4, fragil: false, urgente: false },
        { id: "A-03", cor: "amarelo", peso: 2, fragil: false, urgente: false }
      ],
      expectedRamp: (box) => box.cor,
      starterBlocks: [],
      solutionBlocks: [
        { type: "send", ramp: "azul" },
        { type: "send", ramp: "vermelho" },
        { type: "send", ramp: "amarelo" }
      ],
      teacherNotes: {
        commonMistake: "Inverter a ordem dos blocos pensando na rampa em vez da fila de entrada.",
        tip: "Use o botão 'Passo' para mostrar a ligação 1:1 entre a linha executada e a saída da primeira caixa."
      }
    },
    {
      id: "lvl2",
      number: 2,
      shortLabel: "2",
      title: "Nível 2 — Esteira Automática",
      concept: "Repetição (for)",
      difficulty: "Fácil",
      description: "Chegaram 5 caixas azuis seguidas! Em vez de repetir blocos manualmente, use um laço 'repita'.",
      rulesSummary: [
        "Todas as 5 caixas são azuis → Rampa Azul",
        "Meta de eficiência: apenas 2 blocos"
      ],
      ramps: ["azul", "comum"],
      unlockedBlocks: ["repeat", "send"],
      unlockedConditions: [],
      allowCompound: false,
      allowVariables: false,
      targetBlocks: 2,
      hint: "Coloque um bloco 'repita 5 vezes' e, dentro dele, um único bloco 'enviar caixa para Rampa Azul'.",
      boxes: [
        { id: "B-01", cor: "azul", peso: 2, fragil: false, urgente: false },
        { id: "B-02", cor: "azul", peso: 4, fragil: false, urgente: false },
        { id: "B-03", cor: "azul", peso: 3, fragil: false, urgente: false },
        { id: "B-04", cor: "azul", peso: 5, fragil: false, urgente: false },
        { id: "B-05", cor: "azul", peso: 2, fragil: false, urgente: false }
      ],
      expectedRamp: () => "azul",
      starterBlocks: [],
      solutionBlocks: [
        { type: "repeat", count: 5, body: [{ type: "send", ramp: "azul" }] }
      ],
      teacherNotes: {
        commonMistake: "Empilhar 5 blocos 'enviar' em sequência em vez de abstrair com o laço.",
        tip: "Compare o Portugol e o Python para mostrar como 'repita 5 vezes' vira um laço 'para'/'for'."
      }
    },
    {
      id: "lvl3",
      number: 3,
      shortLabel: "3",
      title: "Nível 3 — Escolha Simples",
      concept: "Decisão (se / senão)",
      difficulty: "Médio-leve",
      description: "Agora as cores se alternam na esteira. Combine um laço com uma decisão para separar caixas vermelhas e azuis.",
      rulesSummary: [
        "Se cor = vermelho → Rampa Vermelha",
        "Senão → Rampa Azul"
      ],
      ramps: ["vermelho", "azul"],
      unlockedBlocks: ["repeat", "while_boxes", "if_else", "send"],
      unlockedConditions: ["cor_vermelho", "cor_azul"],
      allowCompound: false,
      allowVariables: false,
      targetBlocks: 4,
      hint: "Dentro de 'repita 6 vezes' (ou 'enquanto houver caixa'), coloque 'se cor = vermelho então' → Rampa Vermelha, 'senão' → Rampa Azul.",
      boxes: [
        { id: "C-01", cor: "vermelho", peso: 3, fragil: false, urgente: false },
        { id: "C-02", cor: "azul", peso: 5, fragil: false, urgente: false },
        { id: "C-03", cor: "azul", peso: 2, fragil: false, urgente: false },
        { id: "C-04", cor: "vermelho", peso: 6, fragil: false, urgente: false },
        { id: "C-05", cor: "azul", peso: 4, fragil: false, urgente: false },
        { id: "C-06", cor: "vermelho", peso: 1, fragil: false, urgente: false }
      ],
      expectedRamp: (box) => (box.cor === "vermelho" ? "vermelho" : "azul"),
      starterBlocks: [],
      solutionBlocks: [
        {
          type: "repeat",
          count: 6,
          body: [
            {
              type: "if_else",
              cond: { left: "cor_vermelho", useSecond: false, op: "E", right: "cor_azul" },
              body: [{ type: "send", ramp: "vermelho" }],
              elseBody: [{ type: "send", ramp: "azul" }]
            }
          ]
        }
      ],
      teacherNotes: {
        commonMistake: "Colocar 'enviar' fora do laço, processando apenas 1 caixa após o fim da repetição.",
        tip: "Peça aos alunos para testar primeiro sem o 'senão' e observarem o que acontece com as caixas azuis."
      }
    },
    {
      id: "lvl4",
      number: 4,
      shortLabel: "4",
      title: "Nível 4 — Cuidado com o Vidro",
      concept: "Laço enquanto + Booleano",
      difficulty: "Médio",
      description: "Chegou um lote variável com peças frágeis. Use 'enquanto houver caixa' para não depender de contar manualmente a fila.",
      rulesSummary: [
        "Se caixa é frágil → Rampa Frágil",
        "Senão → Rampa Comum"
      ],
      ramps: ["fragil", "comum"],
      unlockedBlocks: ["while_boxes", "if", "if_else", "send"],
      unlockedConditions: ["eh_fragil", "nao_fragil", "cor_amarelo", "cor_azul"],
      allowCompound: false,
      allowVariables: false,
      targetBlocks: 4,
      hint: "O bloco 'enquanto houver caixa' para sozinho quando a fila acaba. Teste 'caixa é frágil' lá dentro!",
      boxes: [
        { id: "D-01", cor: "amarelo", peso: 3, fragil: false, urgente: false },
        { id: "D-02", cor: "azul", peso: 2, fragil: true, urgente: false },
        { id: "D-03", cor: "verde", peso: 6, fragil: false, urgente: false },
        { id: "D-04", cor: "vermelho", peso: 4, fragil: true, urgente: false },
        { id: "D-05", cor: "amarelo", peso: 5, fragil: false, urgente: false },
        { id: "D-06", cor: "azul", peso: 3, fragil: false, urgente: false },
        { id: "D-07", cor: "verde", peso: 2, fragil: true, urgente: false }
      ],
      expectedRamp: (box) => (box.fragil ? "fragil" : "comum"),
      starterBlocks: [],
      solutionBlocks: [
        {
          type: "while_boxes",
          body: [
            {
              type: "if_else",
              cond: { left: "eh_fragil", useSecond: false, op: "E", right: "cor_azul" },
              body: [{ type: "send", ramp: "fragil" }],
              elseBody: [{ type: "send", ramp: "comum" }]
            }
          ]
        }
      ],
      teacherNotes: {
        commonMistake: "Criar um laço infinito esquecendo o bloco 'enviar caixa' em um dos ramos (ex.: só tratar frágil).",
        tip: "Se acontecer um laço infinito, o simulador avisa o motivo automaticamente — ótimo gancho para depuração!"
      }
    },
    {
      id: "lvl5",
      number: 5,
      shortLabel: "5",
      title: "Nível 5 — Prioridade e Balança",
      concept: "Decisões aninhadas + Relacional",
      difficulty: "Médio",
      description: "Agora existem 3 destinos e uma regra de prioridade! Repare na caixa que é urgente E pesada ao mesmo tempo.",
      rulesSummary: [
        "1ª prioridade: caixa é urgente → Rampa Expresso",
        "2ª prioridade: peso >= 10 kg → Rampa Pesados",
        "Demais caixas → Rampa Comum"
      ],
      ramps: ["expresso", "pesados", "comum"],
      unlockedBlocks: ["while_boxes", "if", "if_else", "send"],
      unlockedConditions: ["eh_urgente", "peso_ge_10", "peso_le_5", "eh_fragil"],
      allowCompound: false,
      allowVariables: false,
      targetBlocks: 6,
      hint: "Coloque o teste de 'caixa é urgente' primeiro. No bloco 'senão', aninhe outro 'se / senão' testando 'peso >= 10 kg'.",
      boxes: [
        { id: "E-01", cor: "azul", peso: 12, fragil: false, urgente: false },
        { id: "E-02", cor: "vermelho", peso: 4, fragil: false, urgente: true },
        { id: "E-03", cor: "verde", peso: 6, fragil: false, urgente: false },
        { id: "E-04", cor: "amarelo", peso: 15, fragil: false, urgente: true },
        { id: "E-05", cor: "azul", peso: 10, fragil: false, urgente: false },
        { id: "E-06", cor: "verde", peso: 9, fragil: false, urgente: false },
        { id: "E-07", cor: "vermelho", peso: 11, fragil: false, urgente: true },
        { id: "E-08", cor: "amarelo", peso: 3, fragil: false, urgente: false }
      ],
      expectedRamp: (box) => {
        if (box.urgente) return "expresso";
        if (box.peso >= 10) return "pesados";
        return "comum";
      },
      starterBlocks: [],
      solutionBlocks: [
        {
          type: "while_boxes",
          body: [
            {
              type: "if_else",
              cond: { left: "eh_urgente", useSecond: false, op: "E", right: "peso_ge_10" },
              body: [{ type: "send", ramp: "expresso" }],
              elseBody: [
                {
                  type: "if_else",
                  cond: { left: "peso_ge_10", useSecond: false, op: "E", right: "eh_urgente" },
                  body: [{ type: "send", ramp: "pesados" }],
                  elseBody: [{ type: "send", ramp: "comum" }]
                }
              ]
            }
          ]
        }
      ],
      teacherNotes: {
        commonMistake: "Testar 'peso >= 10 kg' antes de 'urgente', desviando a caixa E-04 e E-07 para Pesados, ou errar a fronteira 9 kg vs 10 kg.",
        tip: "Destaque a diferença entre '>=' e '>' usando as caixas E-05 (10 kg) e E-06 (9 kg)."
      }
    },
    {
      id: "lvl6",
      number: 6,
      shortLabel: "6",
      title: "Nível 6 — Triagem Combinada",
      concept: "Operadores Lógicos (E / OU)",
      difficulty: "Médio-avançado",
      description: "Combine duas condições no mesmo bloco usando o botão '+ E/OU' para modelar regras mais próximas de sistemas reais.",
      rulesSummary: [
        "Se caixa é frágil E peso >= 10 kg → Rampa Revisão",
        "Senão, se caixa é urgente OU cor = vermelho → Rampa Expresso",
        "Senão → Rampa Comum"
      ],
      ramps: ["revisao", "expresso", "comum"],
      unlockedBlocks: ["while_boxes", "if", "if_else", "send"],
      unlockedConditions: ["eh_fragil", "peso_ge_10", "eh_urgente", "cor_vermelho", "cor_azul"],
      allowCompound: true,
      allowVariables: false,
      targetBlocks: 6,
      hint: "No bloco 'se / senão', clique em '+ E/OU' para combinar duas condições. Com 'E', ambas precisam ser verdadeiras; com 'OU', basta uma!",
      boxes: [
        { id: "F-01", cor: "azul", peso: 12, fragil: true, urgente: false },
        { id: "F-02", cor: "vermelho", peso: 14, fragil: true, urgente: true },
        { id: "F-03", cor: "amarelo", peso: 4, fragil: true, urgente: false },
        { id: "F-04", cor: "verde", peso: 11, fragil: false, urgente: false },
        { id: "F-05", cor: "vermelho", peso: 3, fragil: false, urgente: false },
        { id: "F-06", cor: "azul", peso: 5, fragil: false, urgente: true },
        { id: "F-07", cor: "verde", peso: 6, fragil: false, urgente: false },
        { id: "F-08", cor: "amarelo", peso: 10, fragil: true, urgente: true },
        { id: "F-09", cor: "vermelho", peso: 10, fragil: false, urgente: false }
      ],
      expectedRamp: (box) => {
        if (box.fragil && box.peso >= 10) return "revisao";
        if (box.urgente || box.cor === "vermelho") return "expresso";
        return "comum";
      },
      starterBlocks: [],
      solutionBlocks: [
        {
          type: "while_boxes",
          body: [
            {
              type: "if_else",
              cond: { left: "eh_fragil", useSecond: true, op: "E", right: "peso_ge_10" },
              body: [{ type: "send", ramp: "revisao" }],
              elseBody: [
                {
                  type: "if_else",
                  cond: { left: "eh_urgente", useSecond: true, op: "OU", right: "cor_vermelho" },
                  body: [{ type: "send", ramp: "expresso" }],
                  elseBody: [{ type: "send", ramp: "comum" }]
                }
              ]
            }
          ]
        }
      ],
      teacherNotes: {
        commonMistake: "Trocar 'E' por 'OU' na primeira condição, enviando caixas frágeis leves ou pesadas não frágeis para Revisão.",
        tip: "Monte uma tabela-verdade no quadro usando as caixas F-01 (V,V), F-03 (V,F), F-04 (F,V) e F-07 (F,F)."
      }
    },
    {
      id: "lvl7",
      number: 7,
      shortLabel: "7",
      title: "Nível 7 — Auditoria Completa",
      concept: "Variáveis + Lógica Integrada",
      difficulty: "Avançado-leve",
      description: "Além de separar as caixas, mantenha o contador 'especiais' atualizado e dispare um alerta quando houver carga amarela frágil.",
      rulesSummary: [
        "1. Se frágil E cor = amarelo → emitir alerta + somar 1 em especiais + Rampa Revisão",
        "2. Senão, se peso > 10 kg → somar 1 em especiais + Rampa Pesados",
        "3. Senão, se urgente OU cor = verde → Rampa Expresso",
        "4. Senão → Rampa Comum"
      ],
      ramps: ["revisao", "pesados", "expresso", "comum"],
      unlockedBlocks: ["while_boxes", "if", "if_else", "send", "alert", "inc_var"],
      unlockedConditions: ["eh_fragil", "cor_amarelo", "peso_gt_10", "eh_urgente", "cor_verde"],
      allowCompound: true,
      allowVariables: true,
      targetBlocks: 11,
      hint: "Atenção ao detalhe: neste nível é 'peso > 10 kg' (estritamente maior!). Lembre-se de somar 1 em 'especiais' antes de enviar para Revisão ou Pesados.",
      boxes: [
        { id: "G-01", cor: "amarelo", peso: 4, fragil: true, urgente: false },
        { id: "G-02", cor: "azul", peso: 10, fragil: false, urgente: false },
        { id: "G-03", cor: "vermelho", peso: 14, fragil: false, urgente: false },
        { id: "G-04", cor: "verde", peso: 5, fragil: false, urgente: false },
        { id: "G-05", cor: "amarelo", peso: 12, fragil: true, urgente: true },
        { id: "G-06", cor: "azul", peso: 3, fragil: false, urgente: true },
        { id: "G-07", cor: "amarelo", peso: 6, fragil: false, urgente: false },
        { id: "G-08", cor: "verde", peso: 11, fragil: false, urgente: false },
        { id: "G-09", cor: "vermelho", peso: 7, fragil: true, urgente: false },
        { id: "G-10", cor: "amarelo", peso: 8, fragil: true, urgente: false }
      ],
      expectedRamp: (box) => {
        if (box.fragil && box.cor === "amarelo") return "revisao";
        if (box.peso > 10) return "pesados";
        if (box.urgente || box.cor === "verde") return "expresso";
        return "comum";
      },
      expectedSpecialCount: (boxes) =>
        boxes.filter((b) => (b.fragil && b.cor === "amarelo") || b.peso > 10).length,
      expectedAlertsCount: (boxes) =>
        boxes.filter((b) => b.fragil && b.cor === "amarelo").length,
      starterBlocks: [],
      solutionBlocks: [
        {
          type: "while_boxes",
          body: [
            {
              type: "if_else",
              cond: { left: "eh_fragil", useSecond: true, op: "E", right: "cor_amarelo" },
              body: [
                { type: "alert" },
                { type: "inc_var", variable: "especiais" },
                { type: "send", ramp: "revisao" }
              ],
              elseBody: [
                {
                  type: "if_else",
                  cond: { left: "peso_gt_10", useSecond: false, op: "E", right: "eh_urgente" },
                  body: [
                    { type: "inc_var", variable: "especiais" },
                    { type: "send", ramp: "pesados" }
                  ],
                  elseBody: [
                    {
                      type: "if_else",
                      cond: { left: "eh_urgente", useSecond: true, op: "OU", right: "cor_verde" },
                      body: [{ type: "send", ramp: "expresso" }],
                      elseBody: [{ type: "send", ramp: "comum" }]
                    }
                  ]
                }
              ]
            }
          ]
        }
      ],
      teacherNotes: {
        commonMistake: "Esquecer o contador em um dos ramos ou confundir 'peso > 10' com 'peso >= 10' na caixa G-02 (10 kg).",
        tip: "Este nível resume todo o conteúdo de uma unidade introdutória de algoritmos (ES, E, OU, variáveis e laços)."
      }
    },
    {
      id: "sandbox",
      number: 8,
      shortLabel: "Livre",
      title: "Bancada Livre",
      concept: "Experimentação",
      difficulty: "Livre",
      description: "Crie sua própria fila de caixas e teste livremente todos os blocos, condições e contadores.",
      rulesSummary: [
        "Todos os blocos e condições estão liberados",
        "Use os controles abaixo da esteira para adicionar ou sortear caixas"
      ],
      ramps: ["azul", "vermelho", "amarelo", "verde", "fragil", "pesados", "expresso", "revisao", "comum"],
      unlockedBlocks: ["repeat", "while_boxes", "if", "if_else", "send", "alert", "inc_var"],
      unlockedConditions: ET.CONDITIONS.map((c) => c.id),
      allowCompound: true,
      allowVariables: true,
      targetBlocks: null,
      hint: "Experimente desafiar um colega: crie uma fila com casos extremos e peça para ele montar um algoritmo que separe tudo corretamente.",
      boxes: [
        { id: "L-01", cor: "azul", peso: 5, fragil: false, urgente: false },
        { id: "L-02", cor: "vermelho", peso: 12, fragil: true, urgente: true },
        { id: "L-03", cor: "amarelo", peso: 8, fragil: true, urgente: false },
        { id: "L-04", cor: "verde", peso: 15, fragil: false, urgente: false }
      ],
      expectedRamp: null,
      starterBlocks: [],
      solutionBlocks: [],
      teacherNotes: {
        commonMistake: "Não há gabarito fixo — incentive os alunos a escreverem primeiro a regra no caderno antes de programar.",
        tip: "Excelente para avaliações práticas, apresentações em grupo ou demonstração ao vivo com projetor."
      }
    }
  ];
})(window);
