const UI = {
  isModalOpen() {
    const modals = ["name-modal", "controls-modal", "notebook-modal", "debug-modal"];
    const dialogueOpen = !document.getElementById("dialogue-box").classList.contains("hidden");
    return dialogueOpen || modals.some(id => !document.getElementById(id).classList.contains("hidden"));
  },

  updateHUD() {
    const map = MAPS_DB[GameState.mapId] || MAPS_DB.village;
    const timeSlot = GAME_CONFIG.TIME_SLOTS[GameState.timeIndex];
    document.getElementById("hud-date").textContent = `${GameState.day}日目 ${timeSlot} ${map.name}`;

    const pct = Math.max(0, Math.min(100, (GameState.stamina / GAME_CONFIG.MAX_STAMINA) * 100));
    document.getElementById("stamina-fill").style.width = `${pct}%`;
    document.getElementById("stamina-text").textContent = `${Math.floor(GameState.stamina)}/${GAME_CONFIG.MAX_STAMINA}`;
  },

  showDialogue(speaker, text, choices = []) {
    document.getElementById("dialogue-speaker").textContent = speaker;
    document.getElementById("dialogue-text").textContent = text;
    const choicesEl = document.getElementById("dialogue-choices");
    choicesEl.innerHTML = "";

    const nextBtn = document.getElementById("btn-dialogue-next");
    if (choices.length > 0) {
      nextBtn.classList.add("hidden");
      choices.forEach(c => {
        const btn = document.createElement("button");
        btn.className = "action-btn primary";
        btn.textContent = c.label;
        btn.onclick = () => {
          this.hideDialogue();
          c.onSelect();
        };
        choicesEl.appendChild(btn);
      });
    } else {
      nextBtn.classList.remove("hidden");
    }

    document.getElementById("dialogue-box").classList.remove("hidden");
  },

  hideDialogue() {
    document.getElementById("dialogue-box").classList.add("hidden");
  },

  addNote(text) {
    if (!GameState.notebook.includes(text)) {
      GameState.notebook.push(text);
    }
  },

  renderNotebook() {
    document.getElementById("notebook-player").textContent = `記録者：${GameState.playerName}`;
    const list = document.getElementById("notebook-list");
    list.innerHTML = "";
    GameState.notebook.forEach(note => {
      const div = document.createElement("div");
      div.className = "notebook-item";
      div.textContent = note;
      list.appendChild(div);
    });
  }
};

function startGame(isContinue = false) {
  if (isContinue) {
    const saved = localStorage.getItem("sagiri_save_v1");
    if (!saved) {
      alert("セーブデータが見つかりません。");
      return;
    }
    const data = JSON.parse(saved);
    Object.assign(GameState, data.state);
    Engine.player.x = data.player.x;
    Engine.player.y = data.player.y;
  } else {
    const inputName = document.getElementById("player-name-input").value.trim();
    GameState.playerName = inputName || "蒼井 湊";
    GameState.day = 1;
    GameState.timeIndex = 0;
    GameState.stamina = GAME_CONFIG.MAX_STAMINA;
    GameState.mapId = "village";
    GameState.bridgeBroken = false;
    Engine.player.x = 7 * GAME_CONFIG.TILE_SIZE;
    Engine.player.y = 9 * GAME_CONFIG.TILE_SIZE;
  }

  GameState.isPlaying = true;
  document.getElementById("name-modal").classList.add("hidden");
  document.getElementById("title-screen").classList.add("hidden");
  document.getElementById("game-screen").classList.remove("hidden");

  Engine.currentRenderedMap = null;
  Engine.resize();
  UI.updateHUD();
}

function handleInteract() {
  if (!GameState.isPlaying) return;
  if (!document.getElementById("dialogue-box").classList.contains("hidden")) {
    const nextBtn = document.getElementById("btn-dialogue-next");
    if (!nextBtn.classList.contains("hidden")) UI.hideDialogue();
    return;
  }
  if (UI.isModalOpen()) return;

  const target = Engine.findInteractTarget();
  if (!target) return;

  if (target.type === "npc") {
    const npc = target.data;
    UI.showDialogue(npc.name, npc.dialogue);
    UI.addNote(`【${npc.name}の証言】${npc.dialogue}`);
  } else if (target.type === "building") {
    const b = target.data;
    if (b.action === "rest") {
      UI.showDialogue("祖父の家", "ここで休んで次の時間帯へ進みますか？（体力が全回復します）", [
        {
          label: "休む",
          onSelect: () => {
            GameState.stamina = GAME_CONFIG.MAX_STAMINA;
            advanceTime();
            UI.showDialogue("システム", "少し休んで体力が回復した。");
          }
        },
        { label: "やめる", onSelect: () => {} }
      ]);
    } else {
      UI.showDialogue(b.name, `『${b.name}』の建物だ。今は中に入れないようだ。`);
    }
  }
}

function advanceTime() {
  GameState.timeIndex++;
  if (GameState.timeIndex >= GAME_CONFIG.TIME_SLOTS.length) {
    GameState.timeIndex = 0;
    GameState.day++;
    if (GameState.day >= 10 && !GameState.bridgeBroken) {
      GameState.bridgeBroken = true;
      Engine.currentRenderedMap = null;
      UI.addNote("【10日目】大雨で村外れの吊り橋が崩落した。外へ出る道が絶たれた。");
    }
  }
  UI.updateHUD();
}

function gameLoop() {
  Engine.update();
  Engine.render();
  requestAnimationFrame(gameLoop);
}

window.addEventListener("DOMContentLoaded", () => {
  Engine.init();

  // タイトル画面ボタン
  document.getElementById("btn-new-game").addEventListener("click", () => {
    document.getElementById("name-modal").classList.remove("hidden");
  });
  document.getElementById("btn-continue").addEventListener("click", () => startGame(true));
  document.getElementById("btn-controls").addEventListener("click", () => {
    document.getElementById("controls-modal").classList.remove("hidden");
  });

  // モーダルボタン
  document.getElementById("btn-start-confirm").addEventListener("click", () => startGame(false));
  document.getElementById("btn-name-cancel").addEventListener("click", () => {
    document.getElementById("name-modal").classList.add("hidden");
  });
  document.getElementById("btn-controls-close").addEventListener("click", () => {
    document.getElementById("controls-modal").classList.add("hidden");
  });
  document.getElementById("btn-dialogue-next").addEventListener("click", () => UI.hideDialogue());

  // HUDボタン
  document.getElementById("btn-notebook").addEventListener("click", () => {
    UI.renderNotebook();
    document.getElementById("notebook-modal").classList.remove("hidden");
  });
  document.getElementById("btn-notebook-close").addEventListener("click", () => {
    document.getElementById("notebook-modal").classList.add("hidden");
  });
  document.getElementById("btn-save").addEventListener("click", () => {
    localStorage.setItem("sagiri_save_v1", JSON.stringify({
      state: GameState,
      player: { x: Engine.player.x, y: Engine.player.y }
    }));
    UI.showDialogue("システム", "現在の進行状況をセーブしました。");
  });
  document.getElementById("btn-debug").addEventListener("click", () => {
    document.getElementById("debug-modal").classList.remove("hidden");
  });
  document.getElementById("btn-debug-close").addEventListener("click", () => {
    document.getElementById("debug-modal").classList.add("hidden");
  });

  // デバッグ機能
  document.querySelectorAll(".debug-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const action = btn.dataset.debug;
      if (action === "day10") {
        GameState.day = 10;
        GameState.bridgeBroken = true;
        Engine.currentRenderedMap = null;
      } else if (action === "day30") {
        GameState.day = 30;
        GameState.bridgeBroken = true;
        Engine.currentRenderedMap = null;
      } else if (action === "next_time") {
        advanceTime();
      } else if (action === "full_stamina") {
        GameState.stamina = GAME_CONFIG.MAX_STAMINA;
      } else if (action === "goto_mountain") {
        Engine.warpTo("mountain", 12, 18);
      } else if (action === "goto_village") {
        Engine.warpTo("village", 7, 9);
      }
      UI.updateHUD();
      document.getElementById("debug-modal").classList.add("hidden");
    });
  });

  // キーボード操作
  window.addEventListener("keydown", e => {
    const k = e.key.toLowerCase();
    Engine.keys[k] = true;
    if (k === "enter" || k === " ") handleInteract();
  });
  window.addEventListener("keyup", e => {
    Engine.keys[e.key.toLowerCase()] = false;
  });

  // タッチ操作（iPad / スマホ対応）
  document.querySelectorAll(".dpad-btn").forEach(btn => {
    const dir = btn.dataset.dir;
    const start = e => { e.preventDefault(); Engine.touchDir = dir; };
    const end = e => { e.preventDefault(); if (Engine.touchDir === dir) Engine.touchDir = null; };
    btn.addEventListener("touchstart", start, { passive: false });
    btn.addEventListener("touchend", end);
    btn.addEventListener("mousedown", start);
    btn.addEventListener("mouseup", end);
    btn.addEventListener("mouseleave", end);
  });

  const dashBtn = document.getElementById("btn-touch-dash");
  dashBtn.addEventListener("touchstart", e => { e.preventDefault(); Engine.touchDash = true; }, { passive: false });
  dashBtn.addEventListener("touchend", () => { Engine.touchDash = false; });
  dashBtn.addEventListener("mousedown", () => { Engine.touchDash = true; });
  dashBtn.addEventListener("mouseup", () => { Engine.touchDash = false; });

  document.getElementById("btn-touch-interact").addEventListener("click", handleInteract);

  requestAnimationFrame(gameLoop);
});
