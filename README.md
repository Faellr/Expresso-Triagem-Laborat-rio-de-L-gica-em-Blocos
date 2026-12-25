# Expresso Triagem — Laboratório de Lógica em Blocos

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Licença](https://img.shields.io/badge/Licen%C3%A7a-MIT-16a34a?style=flat)

Objeto digital de aprendizagem inspirado na lógica de blocos do **Scratch**, criado para apoiar o ensino de **lógica de programação** no Ensino Médio e em disciplinas introdutórias do Ensino Superior (CS1).

O estudante assume o controle de uma esteira automatizada de triagem de caixas e monta algoritmos encaixando blocos visuais — enquanto acompanha ao vivo a tradução sincronizada para **Portugol** e **Python**, além da depuração passo a passo.

---

## Principais recursos

- **7 níveis progressivos + Bancada Livre** (dificuldade crescente e suave).
- **Blocos estilo Scratch** com clique para inserir **e** arrastar e soltar (drag-and-drop), incluindo aninhamento visual de laços e condicionais.
- **Depurador passo a passo (`Passo`)** com destaque simultâneo do bloco ativo, da linha em **Portugol** e da linha em **Python**.
- **Aba Rastreio e variáveis em tempo real** (`processadas`, `acertos`, `erros`, `alertas`, `especiais`, `passos`).
- **Detecção didática de laço infinito** (quando o aluno usa `enquanto` sem avançar a fila).
- **Guia do Professor** integrado com erros comuns e sugestões de mediação (alinhado à BNCC Computação).
- **Zero dependências externas**: funciona offline abrindo `index.html`, no GitHub Pages e incorporado em plataformas educacionais.

---

## Progressão dos níveis

| Nível | Título | Conceito principal | Meta de blocos |
| :---: | --- | --- | :---: |
| 1 | Primeiros Envios | Sequência de comandos | 3 |
| 2 | Esteira Automática | Repetição definida (`repita` / `for`) | 2 |
| 3 | Escolha Simples | Condicional binária (`se` / `senão`) | 4 |
| 4 | Cuidado com o Vidro | Laço indefinido (`enquanto`) + booleano | 4 |
| 5 | Prioridade e Balança | Decisões aninhadas + operador relacional (`>=`) | 6 |
| 6 | Triagem Combinada | Lógica booleana composta (`E` / `OU`) | 6 |
| 7 | Auditoria Completa | Integração: laço + lógica + contador + alerta | 11 |
| Livre | Bancada Livre | Fila editável pelo aluno/professor | — |

---

## Estrutura de pastas

```text
expresso-triagem/
├── index.html              # Estrutura principal da interface e modais
├── css/
│   ├── reset.css           # Reset leve e variáveis de tema/cores
│   └── styles.css          # Layout responsivo de 3 colunas, esteira e blocos
├── js/
│   ├── data/
│   │   └── levels.js       # 7 níveis progressivos, Bancada Livre e metadados
│   ├── core/
│   │   ├── blocks.js       # Catálogo, clonagem, contagem e condições
│   │   ├── translator.js   # Transpilador ao vivo para Portugol e Python
│   │   └── engine.js       # Máquina virtual passo a passo (sem depender do DOM)
│   ├── utils/
│   │   ├── audio.js        # Efeitos sonoros leves via Web Audio API
│   │   └── storage.js      # Persistência segura em localStorage
│   ├── ui/
│   │   ├── renderer.js     # Renderização da esteira, rampas, código e modais
│   │   └── workspace.js    # Editor interativo de blocos (clique + drag-and-drop)
│   └── app.js              # Orquestrador principal da aplicação
├── docs/
│   └── PLANO_DE_AULA.md    # Roteiro didático de 2 aulas (EM / CS1)
├── .gitignore
├── LICENSE
└── README.md
```

> **Decisão técnica:** os scripts usam carregamento ordenado com namespace único (`window.ExpressoTriagem`) em vez de `type="module"` para que o projeto funcione tanto em servidor HTTP (como GitHub Pages) quanto abrindo `index.html` diretamente no navegador (`file://`) sem erros de CORS.

---

## Como executar localmente

1. Clone ou baixe este repositório.
2. Abra o arquivo `index.html` diretamente em qualquer navegador moderno — não é necessário instalar Node.js, Python ou dependências.

---

## Como publicar no GitHub e no GitHub Pages

```bash
git init
git add .
git commit -m "feat: estrutura inicial do Expresso Triagem"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/expresso-triagem.git
git push -u origin main
```

Para disponibilizar o jogo online gratuitamente:
1. No repositório do GitHub, acesse **Settings → Pages**.
2. Em **Build and deployment**, selecione **Deploy from a branch**.
3. Escolha a branch `main` e a pasta `/ (root)` e clique em **Save**.
4. Em poucos instantes, seu jogo estará acessível em `https://SEU-USUARIO.github.io/expresso-triagem/`.

---

## Como adicionar novos níveis

Abra `js/data/levels.js` e acrescente um novo objeto ao array `ET.LEVELS` antes do item `id: "sandbox"`, informando `ramps`, `unlockedBlocks`, `unlockedConditions`, `boxes`, `expectedRamp(box)` e `solutionBlocks`. O menu superior, o tradutor e o **Guia do Professor** se atualizam automaticamente.

---

## Licença

Distribuído sob a licença **MIT**. Consulte o arquivo `LICENSE` para mais detalhes.
