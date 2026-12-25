(function (root) {
  const ET = (root.ExpressoTriagem = root.ExpressoTriagem || {});
  const KEY = "expresso_triagem_state_v1";

  const DEFAULT_DATA = {
    completed: {}, // { lvl1: { stars: 3, bestBlocks: 3 } }
    drafts: {},    // { lvl1: [...] }
    sound: true
  };

  function safeRead() {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (!raw) return { ...DEFAULT_DATA, completed: {}, drafts: {} };
      const parsed = JSON.parse(raw);
      return {
        completed: parsed.completed || {},
        drafts: parsed.drafts || {},
        sound: typeof parsed.sound === "boolean" ? parsed.sound : true
      };
    } catch (_err) {
      return { ...DEFAULT_DATA, completed: {}, drafts: {} };
    }
  }

  function safeWrite(data) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(data));
    } catch (_err) {
      // Silencioso em abas anônimas/iframes bloqueados
    }
  }

  ET.storage = {
    load() {
      return safeRead();
    },
    saveProgress(levelId, stars, usedBlocks) {
      const data = safeRead();
      const prev = data.completed[levelId];
      if (!prev || stars > prev.stars || (stars === prev.stars && usedBlocks < prev.bestBlocks)) {
        data.completed[levelId] = { stars, bestBlocks: usedBlocks };
      }
      safeWrite(data);
      return data;
    },
    saveDraft(levelId, blocks) {
      const data = safeRead();
      data.drafts[levelId] = blocks;
      safeWrite(data);
    },
    saveSound(enabled) {
      const data = safeRead();
      data.sound = Boolean(enabled);
      safeWrite(data);
    },
    clearAll() {
      safeWrite({ completed: {}, drafts: {}, sound: true });
      return safeRead();
    }
  };
})(window);
