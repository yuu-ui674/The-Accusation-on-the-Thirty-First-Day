const Engine = {
  canvas: null,
  scene: null,
  camera: null,
  renderer: null,
  ambientLight: null,
  dirLight: null,

  keys: {},
  touchDir: null,
  touchDash: false,

  assets: {
    buildings: null,
    charsBasic: null,
    charsJobs: null
  },

  worldGroup: null,
  playerMesh: null,
  npcMeshes: {},
  currentRenderedMap: null,

  sprites: {
    buildings: {
      kominka:  { sheet: "buildings", rx: 0.05, ry: 0.04, rw: 0.33, rh: 0.42 },
      shop:     { sheet: "buildings", rx: 0.44, ry: 0.06, rw: 0.25, rh: 0.38 },
      shokudo:  { sheet: "buildings", rx: 0.44, ry: 0.06, rw: 0.25, rh: 0.38 },
      police:   { sheet: "buildings", rx: 0.74, ry: 0.10, rw: 0.21, rh: 0.33 },
      shrine:   { sheet: "buildings", rx: 0.05, ry: 0.56, rw: 0.21, rh: 0.35 },
      ryokan:   { sheet: "buildings", rx: 0.29, ry: 0.53, rw: 0.19, rh: 0.38 },
      clinic:   { sheet: "buildings", rx: 0.77, ry: 0.52, rw: 0.18, rh: 0.38 }
    },
    chars: {
      player:        { sheet: "charsBasic", rx: 0.008, ry: 0.03, rw: 0.052, rh: 0.17 },
      shinohara:     { sheet: "charsBasic", rx: 0.350, ry: 0.03, rw: 0.052, rh: 0.17 },
      ume:           { sheet: "charsBasic", rx: 0.685, ry: 0.03, rw: 0.052, rh: 0.17 },
      yui:           { sheet: "charsBasic", rx: 0.008, ry: 0.55, rw: 0.052, rh: 0.16 },
      hunter:        { sheet: "charsBasic", rx: 0.350, ry: 0.62, rw: 0.072, rh: 0.28 },
      shopkeeper:    { sheet: "charsJobs",  rx: 0.025, ry: 0.05, rw: 0.062, rh: 0.19 },
      shokudo_staff: { sheet: "charsJobs",  rx: 0.225, ry: 0.05, rw: 0.062, rh: 0.19 },
      nurse:         { sheet: "charsJobs",  rx: 0.425, ry: 0.05, rw: 0.062, rh: 0.19 },
      shiori:        { sheet: "charsJobs",  rx: 0.618, ry: 0.05, rw: 0.062, rh: 0.19 },
      shizuka:       { sheet: "charsJobs",  rx: 0.805, ry: 0.05, rw: 0.062, rh: 0.19 }
    }
  },

  player: {
    x: 7 * 32,
    y: 9 * 32,
    w: 22,
    h: 22,
    dir: "down",
    step: 0,
    speed: 2.5,
    dashSpeed: 4.4
  },

  init() {
    this.canvas = document.getElementById("game-canvas");

    // Three.js シーン構築（2.5D HD-2D風）
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8fa399);
    this.scene.fog = new THREE.FogExp2(0x8fa399, 0.024);

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 150);

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;

    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
    this.scene.add(this.ambientLight);

    this.dirLight = new THREE.DirectionalLight(0xfff4e0, 0.85);
    this.dirLight.position.set(16, 28, 18);
    this.dirLight.castShadow = true;
    this.scene.add(this.dirLight);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    window.addEventListener("resize", () => this.resize());
    this.loadAssets();
  },

  resize() {
    if (!this.renderer || !this.camera) return;
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  },

  makeWhiteTransparent(img) {
    const off = document.createElement("canvas");
    off.width = img.naturalWidth || img.width;
    off.height = img.naturalHeight || img.height;
    const octx = off.getContext("2d");
    octx.drawImage(img, 0, 0);

    const imgData = octx.getImageData(0, 0, off.width, off.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] > 236 && d[i + 1] > 236 && d[i + 2] > 236) {
        d[i + 3] = 0;
      }
    }
    octx.putImageData(imgData, 0, 0);
    return off;
  },

  // スプライトシートから1パーツ切り出してThree.jsテクスチャ生成
  createSpriteTexture(spriteDef, fallbackColor) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    const sheet = spriteDef ? this.assets[spriteDef.sheet] : null;
    if (sheet) {
      ctx.drawImage(
        sheet,
        sheet.width * spriteDef.rx,
        sheet.height * spriteDef.ry,
        sheet.width * spriteDef.rw,
        sheet.height * spriteDef.rh,
        0,
        0,
        128,
        128
      );
    } else {
      ctx.fillStyle = fallbackColor || "#4a7cc7";
      ctx.fillRect(36, 36, 56, 88);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  },

  // 頭上の名前ラベル用テクスチャ
  createLabelTexture(text, bgColor = "rgba(15, 19, 17, 0.72)", textColor = "#fff8dc") {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 48;
    const ctx = c.getContext("2d");
    ctx.fillStyle = bgColor;
    ctx.fillRect(16, 6, 224, 34);
    ctx.fillStyle = textColor;
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 24);
    const tex = new THREE.CanvasTexture(c);
    return tex;
  },

  loadAssets() {
    const titleImg = new Image();
    titleImg.onload = () => {
      const bg = document.getElementById("title-bg");
      if (bg) bg.style.backgroundImage = `url('${titleImg.src}')`;
    };
    titleImg.src = "assets/title_bg.jpg";

    let loadedCount = 0;
    const onAllLoaded = () => {
      loadedCount++;
      if (loadedCount >= 3) {
        this.currentRenderedMap = null; // 読み込み完了後に3Dワールドを再構築
      }
    };

    const loadTransparentSheet = (key, src) => {
      const img = new Image();
      img.onload = () => {
        this.assets[key] = this.makeWhiteTransparent(img);
        onAllLoaded();
      };
      img.onerror = () => onAllLoaded();
      img.src = src;
    };

    loadTransparentSheet("buildings", "assets/buildings.jpg");
    loadTransparentSheet("charsBasic", "assets/chars_basic.jpg");
    loadTransparentSheet("charsJobs", "assets/chars_jobs.jpg");
  },

  getCurrentMap() {
    return MAPS_DB[GameState.mapId] || MAPS_DB.village;
  },

  // 地形の高さ（Y座標）を計算：狭霧村の段差＆裏山の急勾配を3D表現
  getTerrainHeight(mapId, tx, ty) {
    if (mapId === "mountain") {
      // 奥（tyが小さいほど）へ行くほど急峻に登っていく山道
      const slope = Math.max(0, (21 - ty) * 0.34);
      const ridge = Math.abs(tx - 12) > 3 ? 0.55 : 0; // 道から外れると少し高い土手
      return slope + ridge;
    } else {
      // 狭霧村・麓：北側（神社・旅館エリア）が少し高い段丘、南側に川
      if (ty < 4) return 0.75;
      if (ty >= 19) return -0.35; // 川辺
      return 0;
    }
  },

  build3DWorld(mapId) {
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    this.npcMeshes = {};

    const map = MAPS_DB[mapId] || MAPS_DB.village;

    // 1. 立体タイル地形（段差と斜面）
    const boxGeo = new THREE.BoxGeometry(1, 2.4, 1);
    const grassMat = new THREE.MeshLambertMaterial({ color: mapId === "mountain" ? 0x385233 : 0x456b3c });
    const grassAltMat = new THREE.MeshLambertMaterial({ color: mapId === "mountain" ? 0x31492d : 0x3e6136 });
    const pathMat = new THREE.MeshLambertMaterial({ color: 0x8a7554 });
    const waterMat = new THREE.MeshLambertMaterial({ color: 0x2c637a });
    const bridgeMat = new THREE.MeshLambertMaterial({ color: 0x6b4728 });

    for (let ty = 0; ty < map.height; ty++) {
      for (let tx = 0; tx < map.width; tx++) {
        const h = this.getTerrainHeight(mapId, tx, ty);
        let mat = (tx + ty) % 2 === 0 ? grassMat : grassAltMat;

        if (mapId === "village") {
          // 村の道
          const isRoad =
            (ty >= 8 && ty <= 9 && tx >= 4 && tx <= 31) ||
            (tx >= 17 && tx <= 18 && ty >= 1 && ty <= 19) ||
            (ty >= 16 && ty <= 17 && tx >= 4 && tx <= 27);
          if (isRoad) mat = pathMat;
          // 村外れの川と吊り橋（10日目以降崩落）
          if (ty >= 19) {
            if (tx >= 17 && tx <= 18 && !GameState.bridgeBroken) {
              mat = bridgeMat;
            } else {
              mat = waterMat;
            }
          }
        } else {
          // 裏山・中腹の登山道
          if (tx >= 11 && tx <= 13 && ty >= 4) {
            mat = pathMat;
          }
        }

        const tile = new THREE.Mesh(boxGeo, mat);
        tile.position.set(tx + 0.5, h - 1.2, ty + 0.5);
        tile.receiveShadow = true;
        this.worldGroup.add(tile);

        // 外周や山の斜面に立体的な杉の木を自動配置
        const isEdge = tx === 0 || tx === map.width - 1 || ty === 0;
        const isMountainTree =
          mapId === "mountain" && (tx < 9 || tx > 15) && (tx + ty * 3) % 4 === 0;
        if (isEdge || isMountainTree) {
          this.addPineTree(tx + 0.5, h, ty + 0.5);
        }
      }
    }

    // 2. ワープ地点の光の柱・目印
    for (const w of map.warps) {
      const h = this.getTerrainHeight(mapId, w.x, w.y);
      const markerGeo = new THREE.BoxGeometry(w.w, 0.12, w.h);
      const markerMat = new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.65 });
      const marker = new THREE.Mesh(markerGeo, markerMat);
      marker.position.set(w.x + w.w / 2, h + 0.06, w.y + w.h / 2);
      this.worldGroup.add(marker);

      const labelTex = this.createLabelTexture("▲ " + w.label, "rgba(60, 45, 15, 0.85)", "#ffe896");
      const labelMat = new THREE.SpriteMaterial({ map: labelTex, transparent: true });
      const labelSprite = new THREE.Sprite(labelMat);
      labelSprite.scale.set(3.2, 0.6, 1);
      labelSprite.position.set(w.x + w.w / 2, h + 1.1, w.y + w.h / 2);
      this.worldGroup.add(labelSprite);
    }

    // 3. 建物（2.5D 立て看板ビルボード）
    for (const b of map.buildings) {
      const cx = b.x + b.w / 2;
      const cz = b.y + b.h * 0.72;
      const h = this.getTerrainHeight(mapId, Math.floor(cx), Math.floor(cz));

      const sp = this.sprites.buildings[b.type];
      const tex = this.createSpriteTexture(sp, b.roofColor);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.2,
        side: THREE.DoubleSide
      });

      const bWidth = b.w * 1.15;
      const bHeight = b.h * 1.35;
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(bWidth, bHeight), mat);
      plane.position.set(cx, h + bHeight / 2 - 0.05, cz);
      plane.rotation.x = -0.22; // カメラに向けて少し傾けるHD-2D風角度
      this.worldGroup.add(plane);

      // 建物名プレート
      const labelTex = this.createLabelTexture(b.name);
      const labelSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex, transparent: true }));
      labelSprite.scale.set(3.0, 0.56, 1);
      labelSprite.position.set(cx, h + bHeight + 0.35, cz);
      this.worldGroup.add(labelSprite);
    }

    // 4. 村人NPC（2.5D ビルボード）
    for (const npc of NPCS_DB) {
      if (npc.map !== mapId) continue;
      const nx = npc.x + 0.5;
      const nz = npc.y + 0.5;
      const h = this.getTerrainHeight(mapId, npc.x, npc.y);

      const sp = this.sprites.chars[npc.id];
      const tex = this.createSpriteTexture(sp, npc.color);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.2,
        side: THREE.DoubleSide
      });

      const group = new THREE.Group();
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.45), mat);
      mesh.position.y = 0.72;
      mesh.rotation.x = -0.28;
      group.add(mesh);

      const labelTex = this.createLabelTexture(npc.name, "rgba(18, 22, 20, 0.75)", "#fff8dc");
      const labelSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex, transparent: true }));
      labelSprite.scale.set(2.4, 0.45, 1);
      labelSprite.position.y = 1.68;
      group.add(labelSprite);

      group.position.set(nx, h, nz);
      this.worldGroup.add(group);
      this.npcMeshes[npc.id] = group;
    }

    // 5. 主人公メッシュ
    const pTex = this.createSpriteTexture(this.sprites.chars.player, "#3c7dd9");
    const pMat = new THREE.MeshBasicMaterial({
      map: pTex,
      transparent: true,
      alphaTest: 0.2,
      side: THREE.DoubleSide
    });
    const pGroup = new THREE.Group();
    const pPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.45), pMat);
    pPlane.position.y = 0.72;
    pPlane.rotation.x = -0.28;
    pGroup.add(pPlane);

    // 足元の丸影
    const shadowGeo = new THREE.CircleGeometry(0.36, 16);
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    pGroup.add(shadow);

    this.worldGroup.add(pGroup);
    this.playerMesh = pGroup;
    this.playerPlane = pPlane;
    this.currentRenderedMap = mapId;
  },

  addPineTree(x, y, z) {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.16, 0.7, 6),
      new THREE.MeshLambertMaterial({ color: 0x4a321f })
    );
    trunk.position.y = 0.35;
    tree.add(trunk);

    const leavesMat = new THREE.MeshLambertMaterial({ color: 0x223b26 });
    const cone1 = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.3, 6), leavesMat);
    cone1.position.y = 1.25;
    tree.add(cone1);

    const cone2 = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.0, 6), leavesMat);
    cone2.position.y = 1.95;
    tree.add(cone2);

    tree.position.set(x, y, z);
    this.worldGroup.add(tree);
  },

  warpTo(mapId, tileX, tileY) {
    GameState.mapId = mapId;
    this.player.x = tileX * GAME_CONFIG.TILE_SIZE;
    this.player.y = tileY * GAME_CONFIG.TILE_SIZE;
    this.currentRenderedMap = null;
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

      this.player.step += canDash ? 0.24 : 0.15;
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
    if (!GameState.isPlaying || !this.renderer) return;

    if (this.currentRenderedMap !== GameState.mapId) {
      this.build3DWorld(GameState.mapId);
    }

    const ts = GAME_CONFIG.TILE_SIZE;
    const wx = (this.player.x + this.player.w / 2) / ts;
    const wz = (this.player.y + this.player.h / 2) / ts;
    const wy = this.getTerrainHeight(GameState.mapId, Math.floor(wx), Math.floor(wz));

    // 主人公の位置と歩行バウンド更新
    if (this.playerMesh) {
      this.playerMesh.position.set(wx, wy, wz);
      if (this.playerPlane) {
        this.playerPlane.position.y = 0.72 + Math.abs(Math.sin(this.player.step)) * 0.1;
        this.playerPlane.scale.x = this.player.dir === "left" ? -1 : 1;
      }
    }

    // 時間帯ごとの光と霧の演出
    const timeSlot = GAME_CONFIG.TIME_SLOTS[GameState.timeIndex];
    if (timeSlot === "朝") {
      this.scene.background.setHex(0x8fa89e);
      this.scene.fog.color.setHex(0x8fa89e);
      this.ambientLight.color.setHex(0xffffff);
      this.ambientLight.intensity = 0.75;
      this.dirLight.color.setHex(0xfff5e4);
      this.dirLight.intensity = 0.85;
    } else if (timeSlot === "昼") {
      this.scene.background.setHex(0x9ec4cf);
      this.scene.fog.color.setHex(0x9ec4cf);
      this.ambientLight.color.setHex(0xffffff);
      this.ambientLight.intensity = 0.85;
      this.dirLight.color.setHex(0xffffff);
      this.dirLight.intensity = 0.95;
    } else if (timeSlot === "夕") {
      this.scene.background.setHex(0xb86646);
      this.scene.fog.color.setHex(0xb86646);
      this.ambientLight.color.setHex(0xffb088);
      this.ambientLight.intensity = 0.68;
      this.dirLight.color.setHex(0xff7733);
      this.dirLight.intensity = 0.9;
    } else {
      // 夜
      this.scene.background.setHex(0x162038);
      this.scene.fog.color.setHex(0x162038);
      this.ambientLight.color.setHex(0x556b9c);
      this.ambientLight.intensity = 0.55;
      this.dirLight.color.setHex(0x7c98d6);
      this.dirLight.intensity = 0.45;
    }

    // HD-2D風の斜め見下ろし追従カメラ
    const targetCamX = wx;
    const targetCamY = wy + 8.5;
    const targetCamZ = wz + 10.5;
    this.camera.position.x += (targetCamX - this.camera.position.x) * 0.14;
    this.camera.position.y += (targetCamY - this.camera.position.y) * 0.14;
    this.camera.position.z += (targetCamZ - this.camera.position.z) * 0.14;
    this.camera.lookAt(wx, wy + 0.6, wz - 0.8);

    this.renderer.render(this.scene, this.camera);
  }
};
