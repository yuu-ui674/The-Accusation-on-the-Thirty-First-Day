const GameState = {
  isPlaying: false,
  playerName: GAME_CONFIG.DEFAULT_PLAYER_NAME,
  day: 1,
  timeIndex: 0, // 0:朝 1:昼 2:夕 3:夜
  stamina: GAME_CONFIG.MAX_STAMINA,
  mapId: "village",
  inventory: { onigiri: 1, coffee: 1 },
  clues: [
    { id: "clue_init", title: "祖父の遺言書", desc: "『狭霧村の蔵の鍵を頼む。三十一日目までに真実を見極めよ』" }
  ],
  receivedGiftFrom: {}
};

const UI = {
  dialogueQueue: [],
  activeTab: "items",
  saveMode: "save",

  isModalOpen() {
    return (
      !document.getElementById("dialogue-box").classList.contains("hidden") ||
      !document.getElementById("notebook-modal").classList.contains("hidden") ||
      !document.getElementById("save-modal").classList.contains("hidden") ||
      !document.getElementById("ending-screen").classList.contains("hidden")
    );
  },

  updateHUD() {
    document.getElementById("hud-day").textContent = `${GameState.day}日目`;
    document.getElementById("hud-time").textContent = GAME_CONFIG.TIME_SLOTS[GameState.timeIndex];
    document.getElementById("hud-area").textContent = Engine.getCurrentMap().name;

    const pct = Math.max(0, Math.min(100, (GameState.stamina / GAME_CONFIG.MAX_STAMINA) * 100));
    const fill = document.getElementById("stamina-fill");
    fill.style.width = `${pct}%`;
    fill.style.background = pct < 25 ? "#e05a5a" : "#58c96b";
    document.getElementById("stamina-text").textContent = `${Math.ceil(GameState.stamina)}/${GAME_CONFIG.MAX_STAMINA}`;
  },

  showDialogue(speaker, lines) {
    const arr = Array.isArray(lines) ? lines : [lines];
    this.dialogueQueue = arr.map(line => ({
      speaker,
      text: line.replaceAll("{player}", GameState.playerName)
    }));
    this.nextDialogue();
  },

  nextDialogue() {
    const box = document.getElementById("dialogue-box");
    if (this.dialogueQueue.length === 0) {
      box.classList.add("hidden");
      return;
    }
    const item = this.dialogueQueue.shift();
    document.getElementById("dialogue-speaker").textContent = item.speaker;
    document.getElementById("dialogue-text").textContent = item.text;
    box.classList.remove("hidden");
  },

  openNotebook(tab = "items") {
    this.activeTab = tab;
    document.querySelectorAll(".tab-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.tab === tab);
    });
    this.renderNotebook();
    document.getElementById("notebook-modal").classList.remove("hidden");
  },

  renderNotebook() {
    const box = document.getElementById("notebook-content");
    box.innerHTML = "";

    if (this.activeTab === "items") {
      const keys = Object.keys(GameState.inventory).filter(k => GameState.inventory[k] > 0);
      if (keys.length === 0) {
        box.innerHTML = "<p>持ち物はありません。</p>";
        return;
      }
      keys.forEach(id => {
        const item = ITEMS_DB[id];
        const count = GameState.inventory[id];
        const div = document.createElement("div");
        div.className = "list-card";
        div.innerHTML = `
          <div>
            <strong>${item.name} × ${count}</strong>
            <div style="font-size:12px;color:#ccc;">${item.desc}</div>
          </div>
          <button class="primary-btn">食べる</button>
        `;
        div.querySelector("button").onclick = () => {
          GameState.inventory[id]--;
          GameState.stamina = Math.min(GAME_CONFIG.MAX_STAMINA, GameState.stamina + item.heal);
          this.updateHUD();
          this.renderNotebook();
        };
        box.appendChild(div);
      });
    } else if (this.activeTab === "clues") {
      GameState.clues.forEach(c => {
        const div = document.createElement("div");
        div.className = "list-card";
        div.innerHTML = `<div><strong>${c.title}</strong><div style="font-size:12px;color:#ccc;">${c.desc}</div></div>`;
        box.appendChild(div);
      });
    } else if (this.activeTab === "npcs") {
      NPCS_DB.forEach(n => {
        const div = document.createElement("div");
        div.className = "list-card";
        div.innerHTML = `<div><strong>${n.name}</strong>（${n.role}）<div style="font-size:12px;color:#aaa;">現在地: ${MAPS_DB[n.map].name}</div></div>`;
        box.appendChild(div);
      });
    } else if (this.activeTab === "accuse") {
      if (GameState.day < 31) {
        box.innerHTML = `<p>告発は<strong>31日目</strong>にのみ実行できます。（現在：${GameState.day}日目）</p>`;
        return;
      }
      const p = document.createElement("p");
      p.textContent = "三十一日目――真犯人だと思う人物を1人選び、告発してください。";
      box.appendChild(p);
      NPCS_DB.forEach(n => {
        const div = document.createElement("div");
        div.className = "list-card";
        div.innerHTML = `
          <div><strong>${n.name}</strong>（${n.role}）</div>
          <button class="primary-btn">告発する</button>
        `;
        div.querySelector("button").onclick = () => Game.executeAccusation(n);
        box.appendChild(div);
      });
    }
  },

  openSaveModal(mode) {
    this.saveMode = mode;
    document.getElementById("save-modal-title").textContent = mode === "save" ? "セーブする枠を選択" : "ロードするデータを選択";
    const container = document.getElementById("save-slots");
    container.innerHTML = "";

    for (let i = 1; i <= 3; i++) {
      const raw = localStorage.getItem(`sagirivillage_save_${i}`);
      const data = raw ? JSON.parse(raw) : null;
      const div = document.createElement("div");
      div.className = "list-card";
      div.style.marginBottom = "8px";
      div.innerHTML = `
        <div>
          <strong>スロット ${i}</strong>
          <div style="font-size:12px;color:#ccc;">
            ${data ? `${data.playerName} / ${data.day}日目(${GAME_CONFIG.TIME_SLOTS[data.timeIndex]})` : "データなし"}
          </div>
        </div>
        <button class="primary-btn">${mode === "save" ? "保存" : "読込"}</button>
      `;
      div.querySelector("button").onclick = () => {
        if (mode === "save") {
          Game.saveToSlot(i);
          this.openSaveModal("save");
        } else if (data) {
          Game.loadFromSlot(i);
          document.getElementById("save-modal").classList.add("hidden");
        }
      };
      container.appendChild(div);
    }
    document.getElementById("save-modal").classList.remove("hidden");
  }
};

const Game = {
  startNewGame(name) {
    GameState.playerName = name.trim() || GAME_CONFIG.DEFAULT_PLAYER_NAME;
    GameState.day = 1;
    GameState.timeIndex = 0;
    GameState.stamina = GAME_CONFIG.MAX_STAMINA;
    GameState.mapId = "village";
    GameState.inventory = { onigiri: 1, coffee: 1 };
    GameState.clues = [
      { id: "clue_init", title: "祖父の遺言書", desc: "『狭霧村の蔵の鍵を頼む。三十一日目までに真実を見極めよ』" }
    ];
    GameState.receivedGiftFrom = {};
    GameState.isPlaying = true;

    Engine.warpTo("village", 7, 9);
    document.getElementById("title-screen").classList.add("hidden");
    document.getElementById("game-screen").classList.remove("hidden");
    UI.updateHUD();
    UI.showDialogue(GameState.playerName, [
      "ここが祖父の暮らしていた『狭霧村』か……。",
      "まずは村の人たちに挨拶して回ろう。北へ進めば裏山にも登れるらしい。"
    ]);
  },

  advanceTime() {
    GameState.timeIndex++;
    if (GameState.timeIndex >= GAME_CONFIG.TIME_SLOTS.length) {
      GameState.timeIndex = 0;
      this.advanceDay();
    } else {
      UI.updateHUD();
    }
  },

  advanceDay(targetDay = null) {
    GameState.day = targetDay !== null ? targetDay : Math.min(GAME_CONFIG.MAX_DAYS, GameState.day + 1);
    GameState.timeIndex = 0;
    GameState.stamina = GAME_CONFIG.MAX_STAMINA;
    UI.updateHUD();

    if (GameState.day === 10) {
      UI.showDialogue("緊急放送", [
        "【10日目・朝】昨夜の大雨により、村と外を結ぶ唯一の吊り橋が崩落しました。",
        "復旧の目処は立っていません。狭霧村は完全に孤立した……。"
      ]);
    } else if (GameState.day === 31) {
      UI.showDialogue("システム", [
        "【31日目】約束の最終日が来た。",
        "推理手帳の『告発する』タブから、真犯人を指名できる。"
      ]);
    }
  },

  interact() {
    if (!document.getElementById("dialogue-box").classList.contains("hidden")) {
      UI.nextDialogue();
      return;
    }
    if (UI.isModalOpen()) return;

    const target = Engine.findInteractTarget();
    if (!target) return;

    if (target.type === "npc") {
      const npc = target.data;
      const lines = (GameState.day >= 10 && npc.dialogues.afterDay10)
        ? npc.dialogues.afterDay10
        : npc.dialogues.default;

      UI.showDialogue(npc.name, lines);

      // 食べ物プレゼント処理（初回のみ）
      if (npc.giveItem && !GameState.receivedGiftFrom[npc.id]) {
        GameState.receivedGiftFrom[npc.id] = true;
        GameState.inventory[npc.giveItem] = (GameState.inventory[npc.giveItem] || 0) + 1;
      }

      // 証拠入手処理
      if (npc.clueOnTalk && !GameState.clues.some(c => c.id === npc.clueOnTalk.id)) {
        GameState.clues.push(npc.clueOnTalk);
      }
    } else if (target.type === "building") {
      const b = target.data;
      if (b.id === "player_house") {
        UI.showDialogue(b.name, "祖父の古民家だ。休むと体力が回復し、次の日へ進める（デバッグまたは時間経過で調整可能）。");
      } else {
        UI.showDialogue(b.name, `ここは『${b.name}』だ。`);
      }
    }
  },

  executeAccusation(npc) {
    document.getElementById("notebook-modal").classList.add("hidden");
    const endScreen = document.getElementById("ending-screen");
    const title = document.getElementById("ending-title");
    const text = document.getElementById("ending-text");

    if (npc.isCulprit) {
      title.textContent = "TRUE END：霧の晴れる朝";
      text.textContent = `${GameState.playerName}は証拠を突きつけ、${npc.name}の偽装工作を暴いた。やがて救助隊が到着し、狭霧村の長い31日間は幕を閉じた――。`;
    } else {
      title.textContent = `BAD END：冤罪の村（${npc.name}を告発）`;
      text.textContent = `${GameState.playerName}は${npc.name}を告発した。しかし真犯人は別にいた。翌朝、霧の向こうで不気味な笑い声が響いた……。`;
    }
    endScreen.classList.remove("hidden");
  },

  saveToSlot(slot) {
    const payload = {
      ...GameState,
      playerX: Engine.player.x,
      playerY: Engine.player.y
    };
    localStorage.setItem(`sagirivillage_save_${slot}`, JSON.stringify(payload));
  },

  loadFromSlot(slot) {
    const raw = localStorage.getItem(`sagirivillage_save_${slot}`);
    if (!raw) return;
    const data = JSON.parse(raw);
    Object.assign(GameState, data);
    GameState.isPlaying = true;
    Engine.player.x = data.playerX ?? 7 * 32;
    Engine.player.y = data.playerY ?? 9 * 32;
    document.getElementById("title-screen").classList.add("hidden");
    document.getElementById("game-screen").classList.remove("hidden");
    UI.updateHUD();
  }
};

// 初期化＆イベント登録
window.addEventListener("DOMContentLoaded", () => {
  Engine.init();

  // タイトル画面ボタン
  document.getElementById("btn-new-game").onclick = () => {
    document.getElementById("name-modal").classList.remove("hidden");
  };
  document.getElementById("btn-name-cancel").onclick = () => {
    document.getElementById("name-modal").classList.add("hidden");
  };
  document.getElementById("btn-name-confirm").onclick = () => {
    const name = document.getElementById("input-player-name").value;
    document.getElementById("name-modal").classList.add("hidden");
    Game.startNewGame(name);
  };
  document.getElementById("btn-continue").onclick = () => UI.openSaveModal("load");
  document.getElementById("btn-how-to").onclick = () => {
    document.getElementById("howto-modal").classList.remove("hidden");
  };
  document.getElementById("btn-howto-close").onclick = () => {
    document.getElementById("howto-modal").classList.add("hidden");
  };

  // HUD・モーダルボタン
  document.getElementById("btn-notebook").onclick = () => UI.openNotebook("items");
  document.getElementById("btn-notebook-close").onclick = () => {
    document.getElementById("notebook-modal").classList.add("hidden");
  };
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.onclick = () => UI.openNotebook(btn.dataset.tab);
  });

  document.getElementById("btn-save-menu").onclick = () => UI.openSaveModal("save");
  document.getElementById("btn-save-close").onclick = () => {
    document.getElementById("save-modal").classList.add("hidden");
  };

  document.getElementById("dialogue-box").onclick = () => UI.nextDialogue();
  document.getElementById("btn-back-title").onclick = () => location.reload();

  // デバッグボタン（iPadタップ＆Shift+P対応）
  const toggleDebug = () => document.getElementById("debug-panel").classList.toggle("hidden");
  document.getElementById("btn-debug").onclick = toggleDebug;
  document.getElementById("btn-debug-close").onclick = toggleDebug;
  document.getElementById("dbg-next-time").onclick = () => Game.advanceTime();
  document.getElementById("dbg-next-day").onclick = () => Game.advanceDay();
  document.getElementById("dbg-day-10").onclick = () => Game.advanceDay(10);
  document.getElementById("dbg-day-31").onclick = () => Game.advanceDay(31);
  document.getElementById("dbg-heal").onclick = () => {
    GameState.stamina = GAME_CONFIG.MAX_STAMINA;
    UI.updateHUD();
  };
  document.getElementById("dbg-add-clue").onclick = () => {
    GameState.clues.push({
      id: "dbg_" + Date.now(),
      title: "テスト証拠メモ",
      desc: "デバッグメニューから追加された証拠。"
    });
  };
  document.getElementById("dbg-warp-village").onclick = () => Engine.warpTo("village", 7, 9);
  document.getElementById("dbg-warp-mountain").onclick = () => Engine.warpTo("mountain", 12, 16);

  // キーボード入力（PC・iPad外付けキーボード対応）
  window.addEventListener("keydown", e => {
    const key = e.key.toLowerCase();
    Engine.keys[key] = true;

    if (e.shiftKey && key === "p") {
      e.preventDefault();
      toggleDebug();
      return;
    }
    if (!GameState.isPlaying) return;

    if (e.key === "Tab") {
      e.preventDefault();
      const nb = document.getElementById("notebook-modal");
      if (nb.classList.contains("hidden")) UI.openNotebook("items");
      else nb.classList.add("hidden");
    } else if (key === "e" || e.key === " ") {
      e.preventDefault();
      Game.interact();
    }
  });

  window.addEventListener("keyup", e => {
    Engine.keys[e.key.toLowerCase()] = false;
  });

  // タッチパッド（iPad単体操作用）
  document.querySelectorAll(".pad-btn").forEach(btn => {
    const start = e => { e.preventDefault(); Engine.touchDir = btn.dataset.dir; };
    const end = e => { e.preventDefault(); Engine.touchDir = null; };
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

  document.getElementById("btn-touch-interact").onclick = () => Game.interact();

  // メインループ開始
  function loop() {
    Engine.update();
    Engine.render();
    requestAnimationFrame(loop);
  }
  loop();
});
