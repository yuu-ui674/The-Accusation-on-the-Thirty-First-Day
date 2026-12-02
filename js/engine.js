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

  // 各シート内の切り出し座標（比率指定なので画像サイズが変わってもズレません）
  sprites: {
    // buildings.jpg (上段3棟・下段4棟)
    buildings: {
      kominka:  { sheet: "buildings", rx: 0.05, ry: 0.04, rw: 0.33, rh: 0.42 }, // 古民家（祖父の家・見晴らし小屋）
      shop:     { sheet: "buildings", rx: 0.44, ry: 0.06, rw: 0.25, rh: 0.38 }, // よろずや（雑貨屋）
      shokudo:  { sheet: "buildings", rx: 0.44, ry: 0.06, rw: 0.25, rh: 0.38 }, // さぎり食堂（商店タイプ流用）
      police:   { sheet: "buildings", rx: 0.74, ry: 0.10, rw: 0.21, rh: 0.33 }, // 駐在所
      shrine:   { sheet: "buildings", rx: 0.05, ry: 0.56, rw: 0.21, rh: 0.35 }, // 狭霧神社
      ryokan:   { sheet: "buildings", rx: 0.29, ry: 0.53, rw: 0.19, rh: 0.38 }, // 霧見旅館
      clinic:   { sheet: "buildings", rx: 0.77, ry: 0.52, rw: 0.18, rh: 0.38 }  // 狭霧診療所
    },
    // chars_basic.jpg & chars_jobs.jpg の正面立ちポーズ座標
    chars: {
      player:        { sheet: "charsBasic", rx: 0.008, ry: 0.03, rw: 0.052, rh: 0.17 }, // 蒼井 湊
      shinohara:     { sheet: "charsBasic", rx: 0.350, ry: 0.03, rw: 0.052, rh: 0.17 }, // 篠原 誠一
      ume:           { sheet: "charsBasic", rx: 0.685, ry: 0.03, rw: 0.052, rh: 0.17 }, // 高橋 ウメ
      yui:           { sheet: "charsBasic", rx: 0.008, ry: 0.55, rw: 0.052, rh: 0.16 }, // 田辺 結衣
      hunter:        { sheet: "charsBasic", rx: 0.350, ry: 0.62, rw: 0.072, rh: 0.28 }, // 林 宗助（汎用おじさん）
      shopkeeper:    { sheet: "charsJobs",  rx: 0.025, ry: 0.05, rw: 0.062, rh: 0.19 }, // 雑貨屋の店主
      shokudo_staff: { sheet: "charsJobs",  rx: 0.225, ry: 0.05, rw: 0.062, rh: 0.19 }, // 食堂の店員
      nurse:         { sheet: "charsJobs",  rx: 0.425, ry: 0.05, rw: 0.062, rh: 0.19 }, // 診療所の看護師
      shiori:        { sheet: "charsJobs",  rx: 0.618, ry: 0.05, rw: 0.062, rh: 0.19 }, // 神谷 栞（巫女）
      shizuka:       { sheet: "charsJobs",  rx: 0.805, ry: 0.05, rw: 0.062, rh: 0.19 }  // 水野 静香（女将）
    }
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

  // JPGの白背景（#FFFFFF付近）を自動で透明化するヘルパー
  makeWhiteTransparent(img) {
    const off = document.createElement("canvas");
    off.width = img.naturalWidth || img.width;
    off.height = img.naturalHeight || img.height;
    const octx = off.getContext("2d");
    octx.drawImage(img, 0, 0);

    const imgData = octx.getImageData(0, 0, off.width, off.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      // 白〜ごく薄いグレー（JPEG圧縮ノイズ含む）を透明にする
      if (d[i] > 238 && d[i + 1] > 238 && d[i + 2] > 238) {
        d[i + 3] = 0;
      }
    }
    octx.putImageData(imgData, 0, 0);
    return off;
  },

  loadAssets() {
    const titleImg = new Image();
    titleImg.onload = () => {
      const bg = document.getElementById("title-bg");
      if (bg) bg.style.backgroundImage = `url('${titleImg.src}')`;
    };
    titleImg.src = "assets/title_bg.jpg";

    const loadTransparentSheet = (key, src) => {
      const img = new Image();
      img.onload = () => {
        this.assets[key] = this.makeWhiteTransparent(img);
      };
      img.src = src;
    };

    loadTransparentSheet("buildings", "assets/buildings.jpg");
    loadTransparentSheet("charsBasic", "assets/chars_basic.jpg");
    loadTransparentSheet("charsJobs", "assets/chars_jobs.jpg");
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

    for (const b of map.buildings) {
      const bx = b.x * ts;
      const by = b.y * ts;
      const bw = b.w * ts;
      const bh = b.h * ts;
      if (x < bx + bw && x + pw > bx && y < by + bh && y + ph > by) {
        return true;
      }
    }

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

    for (const npc of NPCS_DB) {
      if (npc.map !== map.id) continue;
      const nx = npc.x * ts + ts / 2;
      const ny = npc.y * ts + ts / 2;
      if (Math.hypot(px - nx, py - ny) < ts * 1.6) {
        return { type: "npc", data: npc };
      }
    }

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
    const scale = 2;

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

    // 地面
    ctx.fillStyle = map.groundColor;
    ctx.fillRect(0, 0, map.width * ts, map.height * ts);

    // 草テクスチャ
    ctx.fillStyle = "rgba(0,0,0,0.09)";
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        if ((x + y) % 2 === 0) {
          ctx.fillRect(x * ts + 4, y * ts + 6, 4, 2);
          ctx.fillRect(x * ts + 18, y * ts + 20, 4, 2);
        }
      }
    }

    // 土道
    ctx.fillStyle = map.pathColor;
    if (map.id === "village") {
      ctx.fillRect(4 * ts, 8 * ts, 28 * ts, 2 * ts);
      ctx.fillRect(17 * ts, 1 * ts, 2 * ts, 18 * ts);
      ctx.fillRect(4 * ts, 16 * ts, 24 * ts, 2 * ts);
    } else {
      ctx.fillRect(11 * ts, 5 * ts, 3 * ts, 15 * ts);
    }

    // ワープ目印
    for (const w of map.warps) {
      ctx.fillStyle = "rgba(255, 230, 140, 0.38)";
      ctx.fillRect(w.x * ts, w.y * ts, w.w * ts, w.h * ts);
      ctx.fillStyle = "#fff3c4";
      ctx.font = "9px sans-serif";
      ctx.fillText("▲ " + w.label, w.x * ts - 16, w.y * ts + 14);
    }

    // 建物描画（スプライトシートがあれば画像、無ければ仮描画）
    for (const b of map.buildings) {
      const bx = b.x * ts;
      const by = b.y * ts;
      const bw = b.w * ts;
      const bh = b.h * ts;

      const sp = this.sprites.buildings[b.type];
      const sheet = sp ? this.assets[sp.sheet] : null;

      if (sheet) {
        ctx.drawImage(
          sheet,
          sheet.width * sp.rx,
          sheet.height * sp.ry,
          sheet.width * sp.rw,
          sheet.height * sp.rh,
          bx - 6,
          by - 14,
          bw + 12,
          bh + 14
        );
      } else {
        ctx.fillStyle = "rgba(0,0,0,0.28)";
        ctx.fillRect(bx + 4, by + bh - 4, bw, 8);
        ctx.fillStyle = "#e6dcc8";
        ctx.fillRect(bx + 4, by + bh * 0.45, bw - 8, bh * 0.55);
        ctx.fillStyle = b.roofColor;
        ctx.fillRect(bx, by, bw, bh * 0.5);
        ctx.fillStyle = "#4a3325";
        ctx.fillRect(bx + bw / 2 - 8, by + bh - 20, 16, 20);
      }

      ctx.fillStyle = "#ffffff";
      ctx.font = "9px sans-serif";
      ctx.fillText(b.name, bx + 2, by - 16);
    }

    // NPC描画
    for (const npc of NPCS_DB) {
      if (npc.map !== map.id) continue;
      this.drawCharSprite(ctx, npc.id, npc.x * ts + 2, npc.y * ts - 4, npc.color, 0);
      ctx.fillStyle = "#fff8dc";
      ctx.font = "8px sans-serif";
      ctx.fillText(npc.name, npc.x * ts - 4, npc.y * ts - 8);
    }

    // プレイヤー描画
    this.drawCharSprite(
      ctx,
      "player",
      this.player.x - 3,
      this.player.y - 10,
      "#3c7dd9",
      Math.sin(this.player.step) * 2
    );

    ctx.restore();

    // 時間帯フィルター
    const timeSlot = GAME_CONFIG.TIME_SLOTS[GameState.timeIndex];
    if (timeSlot === "夕") {
      ctx.fillStyle = "rgba(210, 95, 40, 0.24)";
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    } else if (timeSlot === "夜") {
      ctx.fillStyle = "rgba(12, 18, 42, 0.52)";
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
  },

  drawCharSprite(ctx, spriteKey, x, y, fallbackColor, bobY) {
    const sp = this.sprites.chars[spriteKey];
    const sheet = sp ? this.assets[sp.sheet] : null;
    const py = Math.floor(y + bobY);

    // 足元の影
    ctx.fillStyle = "rgba(0,0,0,0.32)";
    ctx.fillRect(x + 6, y + 28, 16, 4);

    if (sheet) {
      ctx.drawImage(
        sheet,
        sheet.width * sp.rx,
        sheet.height * sp.ry,
        sheet.width * sp.rw,
        sheet.height * sp.rh,
        x,
        py,
        28,
        34
      );
    } else {
      ctx.fillStyle = "#241d1a";
      ctx.fillRect(x + 7, py + 8, 14, 7);
      ctx.fillStyle = "#f2cfb6";
      ctx.fillRect(x + 8, py + 13, 12, 7);
      ctx.fillStyle = fallbackColor;
      ctx.fillRect(x + 7, py + 20, 14, 8);
    }
  }
};
