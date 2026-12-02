const Engine = {
  canvas: null,
  ctx: null,
  keys: {},
  touchDir: null,
  touchDash: false,
  assets: {
    buildings: null,
    charsBasic: null,
    charsJobs: null
  },

  player: {
    x: 7 * 32,
    y: 9 * 32,
    w: 22,
    h: 22,
    dir: "down",
    step: 0,
    speed: 2.4,
    dashSpeed: 4.2
  },

  init() {
    this.canvas = document.getElementById("game-canvas");
    this.ctx = this.canvas.getContext("2d");
    this.resize();
    window.addEventListener("resize", () => this.resize());
    this.loadAssets();
  },

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.ctx.imageSmoothingEnabled = false;
  },

  loadAssets() {
    // タイトル背景の自動反映（assets/title_bg.jpg があれば表示）
    const titleImg = new Image();
    titleImg.onload = () => {
      const bg = document.getElementById("title-bg");
      if (bg) bg.style.backgroundImage = `url('${titleImg.src}')`;
    };
    titleImg.src = "assets/title_bg.jpg";

    // スプライトシート読込（無くてもエラーにせずフォールバック描画）
    const loadImg = (key, src) => {
      const img = new Image();
      img.onload = () => { this.assets[key] = img; };
      img.src = src;
    };
    loadImg("buildings", "assets/buildings.png");
    loadImg("charsBasic", "assets/chars_basic.png");
    loadImg("charsJobs", "assets/chars_jobs.png");
  },

  getCurrentMap() {
    return MAPS_DB[GameState.mapId] || MAPS_DB.village;
  },

  warpTo(mapId, tileX, tileY) {
    GameState.mapId = mapId;
    this.player.x = tileX * GAME_CONFIG.TILE_SIZE;
    this.player.y = tileY * GAME_CONFIG.TILE_SIZE;
    UI.updateHUD();
  },

  update() {
    if (!GameState.isPlaying || UI.isModalOpen()) return;

    let dx = 0;
    let dy = 0;

    if (this.keys["w"] || this.keys["arrowup"] || this.touchDir === "up") dy -= 1;
    if (this.keys["s"] || this.keys["arrowdown"] || this.touchDir === "down") dy += 1;
    if (this.keys["a"] || this.keys["arrowleft"] || this.touchDir === "left") dx -= 1;
    if (this.keys["d"] || this.keys["arrowright"] || this.touchDir === "right") dx += 1;

    if (dx !== 0 || dy !== 0) {
      if (Math.abs(dx) > Math.abs(dy)) {
        this.player.dir = dx > 0 ? "right" : "left";
      } else {
        this.player.dir = dy > 0 ? "down" : "up";
      }

      const wantsDash = this.keys["shift"] || this.touchDash;
      const canDash = wantsDash && GameState.stamina > 0;
      const spd = canDash ? this.player.dashSpeed : this.player.speed;

      if (canDash) {
        GameState.stamina = Math.max(0, GameState.stamina - 0.25);
        UI.updateHUD();
      }

      const len = Math.hypot(dx, dy);
      const nextX = this.player.x + (dx / len) * spd;
      const nextY = this.player.y + (dy / len) * spd;

      if (!this.checkCollision(nextX, this.player.y)) this.player.x = nextX;
      if (!this.checkCollision(this.player.x, nextY)) this.player.y = nextY;

      this.player.step += canDash ? 0.22 : 0.14;
      this.checkWarps();
    }
  },

  checkCollision(x, y) {
    const map = this.getCurrentMap();
    const ts = GAME_CONFIG.TILE_SIZE;
    const pw = this.player.w;
    const ph = this.player.h;

    if (x < 0 || y < 0 || x + pw > map.width * ts || y + ph > map.height * ts) {
      return true;
    }

    // 建物との当たり判定
    for (const b of map.buildings) {
      const bx = b.x * ts;
      const by = b.y * ts;
      const bw = b.w * ts;
      const bh = b.h * ts;
      if (x < bx + bw && x + pw > bx && y < by + bh && y + ph > by) {
        return true;
      }
    }

    // NPCとの当たり判定
    for (const npc of NPCS_DB) {
      if (npc.map !== map.id) continue;
      const nx = npc.x * ts + 4;
      const ny = npc.y * ts + 4;
      if (x < nx + 24 && x + pw > nx && y < ny + 24 && y + ph > ny) {
        return true;
      }
    }
    return false;
  },

  checkWarps() {
    const map = this.getCurrentMap();
    const ts = GAME_CONFIG.TILE_SIZE;
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;

    for (const w of map.warps) {
      if (
        px >= w.x * ts &&
        px <= (w.x + w.w) * ts &&
        py >= w.y * ts &&
        py <= (w.y + w.h) * ts
      ) {
        this.warpTo(w.targetMap, w.targetX, w.targetY);
        UI.showDialogue("システム", `【${MAPS_DB[w.targetMap].name}】へ移動した。`);
        break;
      }
    }
  },

  findInteractTarget() {
    const map = this.getCurrentMap();
    const ts = GAME_CONFIG.TILE_SIZE;
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;

    // 近くのNPCを探す
    for (const npc of NPCS_DB) {
      if (npc.map !== map.id) continue;
      const nx = npc.x * ts + ts / 2;
      const ny = npc.y * ts + ts / 2;
      if (Math.hypot(px - nx, py - ny) < ts * 1.6) {
        return { type: "npc", data: npc };
      }
    }

    // 近くの建物を調べる
    for (const b of map.buildings) {
      const bx = (b.x + b.w / 2) * ts;
      const by = (b.y + b.h) * ts;
      if (Math.hypot(px - bx, py - by) < ts * 1.8) {
        return { type: "building", data: b };
      }
    }
    return null;
  },

  render() {
    if (!GameState.isPlaying) return;
    const ctx = this.ctx;
    const map = this.getCurrentMap();
    const ts = GAME_CONFIG.TILE_SIZE;
    const scale = 2; // ドット感を強調する2倍表示

    ctx.fillStyle = "#161b18";
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.scale(scale, scale);

    const viewW = this.canvas.width / scale;
    const viewH = this.canvas.height / scale;
    let camX = this.player.x - viewW / 2 + this.player.w / 2;
    let camY = this.player.y - viewH / 2 + this.player.h / 2;
    camX = Math.max(0, Math.min(camX, map.width * ts - viewW));
    camY = Math.max(0, Math.min(camY, map.height * ts - viewH));

    ctx.translate(-Math.floor(camX), -Math.floor(camY));

    // 地面タイル描画
    ctx.fillStyle = map.groundColor;
    ctx.fillRect(0, 0, map.width * ts, map.height * ts);

    // ドット風の草テクスチャ
    ctx.fillStyle = "rgba(0,0,0,0.08)";
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        if ((x + y) % 2 === 0) {
          ctx.fillRect(x * ts + 4, y * ts + 6, 4, 2);
          ctx.fillRect(x * ts + 18, y * ts + 20, 4, 2);
        }
      }
    }

    // メインの土道
    ctx.fillStyle = map.pathColor;
    if (map.id === "village") {
      ctx.fillRect(4 * ts, 8 * ts, 28 * ts, 2 * ts);
      ctx.fillRect(17 * ts, 1 * ts, 2 * ts, 18 * ts);
      ctx.fillRect(4 * ts, 16 * ts, 24 * ts, 2 * ts);
    } else {
      ctx.fillRect(11 * ts, 5 * ts, 3 * ts, 15 * ts);
    }

    // ワープ地点の目印
    for (const w of map.warps) {
      ctx.fillStyle = "rgba(255, 230, 140, 0.38)";
      ctx.fillRect(w.x * ts, w.y * ts, w.w * ts, w.h * ts);
      ctx.fillStyle = "#fff3c4";
      ctx.font = "9px sans-serif";
      ctx.fillText("▲ " + w.label, w.x * ts - 16, w.y * ts + 14);
    }

    // 建物描画（ガチドット風フォールバック）
    for (const b of map.buildings) {
      const bx = b.x * ts;
      const by = b.y * ts;
      const bw = b.w * ts;
      const bh = b.h * ts;

      // 影
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(bx + 4, by + bh - 4, bw, 8);
      // 壁
      ctx.fillStyle = "#e6dcc8";
      ctx.fillRect(bx + 4, by + bh * 0.45, bw - 8, bh * 0.55);
      // 屋根
      ctx.fillStyle = b.roofColor;
      ctx.fillRect(bx, by, bw, bh * 0.5);
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.fillRect(bx, by + bh * 0.45, bw, 4);
      // 入口ドア
      ctx.fillStyle = "#4a3325";
      ctx.fillRect(bx + bw / 2 - 8, by + bh - 20, 16, 20);
      // 建物名ラベル
      ctx.fillStyle = "#ffffff";
      ctx.font = "9px sans-serif";
      ctx.fillText(b.name, bx + 2, by - 4);
    }

    // NPC描画
    for (const npc of NPCS_DB) {
      if (npc.map !== map.id) continue;
      this.drawPixelChar(ctx, npc.x * ts + 5, npc.y * ts + 4, npc.color, 0);
      ctx.fillStyle = "#fff8dc";
      ctx.font = "8px sans-serif";
      ctx.fillText(npc.name, npc.x * ts - 4, npc.y * ts - 2);
    }

    // プレイヤー描画
    this.drawPixelChar(ctx, this.player.x, this.player.y, "#3c7dd9", Math.sin(this.player.step) * 2);

    ctx.restore();

    // 時間帯の画面フィルター（朝・昼・夕・夜）
    const timeSlot = GAME_CONFIG.TIME_SLOTS[GameState.timeIndex];
    if (timeSlot === "夕") {
      ctx.fillStyle = "rgba(210, 95, 40, 0.24)";
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    } else if (timeSlot === "夜") {
      ctx.fillStyle = "rgba(12, 18, 42, 0.52)";
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
  },

  drawPixelChar(ctx, x, y, clothColor, bobY) {
    const py = Math.floor(y + bobY);
    // 足元の影
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(x + 2, y + 20, 18, 4);
    // 頭（髪＆顔）
    ctx.fillStyle = "#241d1a";
    ctx.fillRect(x + 4, py, 14, 7);
    ctx.fillStyle = "#f2cfb6";
    ctx.fillRect(x + 5, py + 5, 12, 7);
    // 目
    ctx.fillStyle = "#111";
    ctx.fillRect(x + 7, py + 7, 2, 2);
    ctx.fillRect(x + 13, py + 7, 2, 2);
    // 服
    ctx.fillStyle = clothColor;
    ctx.fillRect(x + 4, py + 12, 14, 8);
    // ズボン・足
    ctx.fillStyle = "#2b2f38";
    ctx.fillRect(x + 5, py + 20, 5, 3);
    ctx.fillRect(x + 12, py + 20, 5, 3);
  }
};
