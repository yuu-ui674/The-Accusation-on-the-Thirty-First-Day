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
    charsBasic: null,
    charsJobs: null
  },

  worldGroup: null,
  playerMesh: null,
  playerPlane: null,
  npcMeshes: {},
  windowMaterials: [],
  currentRenderedMap: null,

  sprites: {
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

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8fa399);
    this.scene.fog = new THREE.FogExp2(0x8fa399, 0.022);

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 160);

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;

    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
    this.scene.add(this.ambientLight);

    this.dirLight = new THREE.DirectionalLight(0xfff4e0, 0.9);
    this.dirLight.position.set(18, 30, 16);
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

  createLabelTexture(text, bgColor = "rgba(15, 19, 17, 0.75)", textColor = "#fff8dc") {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 48;
    const ctx = c.getContext("2d");
    ctx.fillStyle = bgColor;
    ctx.fillRect(14, 6, 228, 34);
    ctx.fillStyle = textColor;
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 24);
    return new THREE.CanvasTexture(c);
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
      if (loadedCount >= 2) {
        this.currentRenderedMap = null;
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

    loadTransparentSheet("charsBasic", "assets/chars_basic.jpg");
    loadTransparentSheet("charsJobs", "assets/chars_jobs.jpg");
  },

  getCurrentMap() {
    return MAPS_DB[GameState.mapId] || MAPS_DB.village;
  },

  smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  },

  // 滑らかな連続地形の高さ計算（浮動小数点座標 x, z に対応）
  getTerrainHeight(mapId, x, z) {
    if (mapId === "mountain") {
      // 麓(z=22)から頂上側(z=0)へ向かって滑らかに登る山道
      const baseSlope = Math.max(0, (21.5 - z) * 0.34);
      // 登山道(x=12.5付近)の両脇が滑らかに盛り上がる山の斜面
      const distFromPath = Math.max(0, Math.abs(x - 12.5) - 2.3);
      const sideHill = Math.pow(distFromPath, 1.35) * 0.22;
      // 祠の周辺(z=3..6, x=10..14)は少し平坦に均す
      const shrineFlat = 1 - this.smoothstep(2.5, 5.5, Math.hypot(x - 12, z - 4.5));
      const undulation = (Math.sin(x * 0.35) * Math.cos(z * 0.35) * 0.14) * (1 - shrineFlat);
      return baseSlope + sideHill * (1 - shrineFlat * 0.85) + undulation;
    } else {
      // 狭霧村・麓：北側（神社・旅館エリア）へなだらかに上がる段丘
      const northHill = (1 - this.smoothstep(2.2, 6.2, z)) * 1.15;
      // 南側（z >= 18）の川に向けてなだらかに下がる川辺
      const riverDip = this.smoothstep(17.8, 19.6, z) * -0.65;
      // 地面の自然なわずかなうねり
      const gentle = Math.sin(x * 0.22) * Math.cos(z * 0.25) * 0.06;
      return northHill + riverDip + gentle;
    }
  },

  isRoadTile(mapId, x, z) {
    if (mapId === "village") {
      const mainRoad = z >= 8.0 && z <= 10.0 && x >= 4.0 && x <= 31.5;
      const centerRoad = x >= 17.0 && x <= 19.0 && z >= 0.5 && z <= 19.5;
      const southRoad = z >= 16.0 && z <= 17.8 && x >= 4.0 && x <= 27.5;
      return mainRoad || centerRoad || southRoad;
    } else {
      const pathCenter = 12.5 + Math.sin(z * 0.35) * 0.7;
      return Math.abs(x - pathCenter) <= 1.6 && z >= 4.5;
    }
  },

  buildTerrainMesh(map) {
    const segX = map.width * 2;
    const segZ = map.height * 2;
    const geo = new THREE.PlaneGeometry(map.width, map.height, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = [];
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      // PlaneGeometryの中心(0,0)をマップ座標(0..width, 0..height)へシフト
      const vx = pos.getX(i) + map.width / 2;
      const vz = pos.getZ(i) + map.height / 2;
      const vy = this.getTerrainHeight(map.id, vx, vz);

      pos.setXYZ(i, vx, vy, vz);

      // 頂点カラーで草・土道・川底を滑らかに塗り分け
      if (map.id === "village" && vz >= 18.8) {
        c.setHex(0x3a4a44); // 川岸・川底
      } else if (this.isRoadTile(map.id, vx, vz)) {
        c.setHex(0x8f7a58); // 土の道
      } else {
        const shade = (Math.sin(vx * 0.6) * Math.cos(vz * 0.6)) * 0.03;
        if (map.id === "mountain") {
          c.setRGB(0.22 + shade, 0.34 + shade, 0.20 + shade);
        } else {
          c.setRGB(0.27 + shade, 0.43 + shade, 0.23 + shade);
        }
      }
      colors.push(c.r, c.g, c.b);
    }

    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const terrain = new THREE.Mesh(geo, mat);
    terrain.receiveShadow = true;
    this.worldGroup.add(terrain);

    // 村の川の水面と吊り橋
    if (map.id === "village") {
      const waterGeo = new THREE.PlaneGeometry(map.width + 2, 3.6);
      waterGeo.rotateX(-Math.PI / 2);
      const waterMat = new THREE.MeshLambertMaterial({
        color: 0x2c6d87,
        transparent: true,
        opacity: 0.84
      });
      const water = new THREE.Mesh(waterGeo, waterMat);
      water.position.set(map.width / 2, -0.26, 20.4);
      this.worldGroup.add(water);

      this.buildBridge(18, 20.2, GameState.bridgeBroken);
    }
  },

  buildBridge(cx, cz, isBroken) {
    const group = new THREE.Group();
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x6e4a2b });
    const postMat = new THREE.MeshLambertMaterial({ color: 0x4d321c });

    if (!isBroken) {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 3.6), woodMat);
      deck.position.set(0, 0.08, 0);
      group.add(deck);

      [-1.0, 1.0].forEach(side => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 3.6), postMat);
        rail.position.set(side, 0.65, 0);
        group.add(rail);
        [-1.5, 0, 1.5].forEach(pz => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.75, 0.14), postMat);
          post.position.set(side, 0.38, pz);
          group.add(post);
        });
      });
    } else {
      // 10日目以降：崩落して途切れた橋の残骸
      const brokenDeck = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 1.1), woodMat);
      brokenDeck.position.set(0, -0.02, -1.35);
      brokenDeck.rotation.x = 0.28;
      group.add(brokenDeck);
    }

    group.position.set(cx, -0.05, cz);
    this.worldGroup.add(group);
  },

  // 立体3D建物の生成
  createBuilding3D(b, groundY) {
    const group = new THREE.Group();
    const bw = b.w * 0.86;
    const bd = b.h * 0.82;

    const winMat = new THREE.MeshLambertMaterial({
      color: 0x2f3b45,
      emissive: 0x000000
    });
    this.windowMaterials.push(winMat);

    // 斜面でも浮かないための石垣・基礎
    const foundation = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 0.25, 1.4, bd + 0.25),
      new THREE.MeshLambertMaterial({ color: 0x5c5b57 })
    );
    foundation.position.y = -0.58;
    group.add(foundation);

    const addGableRoof = (w, d, yBase, roofColor, roofHeight = 0.85) => {
      const roofMat = new THREE.MeshLambertMaterial({ color: roofColor });
      // 切妻屋根（三角柱を横に寝かせて構築）
      const roofGeo = new THREE.CylinderGeometry(0, 1, w + 0.45, 4);
      const roof = new THREE.Mesh(roofGeo, roofMat);
      roof.rotation.z = Math.PI / 2;
      roof.rotation.x = Math.PI / 4;
      roof.scale.set(roofHeight, 1, (d + 0.55) / 1.41);
      roof.position.y = yBase + roofHeight * 0.48;
      group.add(roof);
    };

    let labelY = 3.2;

    if (b.type === "shrine") {
      // 社殿
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(bw * 0.72, 1.5, bd * 0.65),
        new THREE.MeshLambertMaterial({ color: 0xebe3d5 })
      );
      wall.position.set(0, 0.85, -0.2);
      group.add(wall);

      // 朱色の柱
      const redMat = new THREE.MeshLambertMaterial({ color: 0xb83227 });
      [-bw * 0.34, bw * 0.34].forEach(px => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.55, 8), redMat);
        p.position.set(px, 0.85, bd * 0.14);
        group.add(p);
      });

      addGableRoof(bw * 0.85, bd * 0.8, 1.65, 0x3b3532, 0.9);

      // 正面の立体鳥居
      const toriiZ = bd * 0.68;
      [-0.75, 0.75].forEach(tx => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.0, 8), redMat);
        pillar.position.set(tx, 1.0, toriiZ);
        group.add(pillar);
      });
      const kasagi = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.18, 0.24), redMat);
      kasagi.position.set(0, 2.0, toriiZ);
      group.add(kasagi);
      const nuki = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.14), redMat);
      nuki.position.set(0, 1.65, toriiZ);
      group.add(nuki);
      labelY = 3.1;
    } else if (b.type === "ryokan") {
      // 2階建て旅館
      const wallMat = new THREE.MeshLambertMaterial({ color: 0xd9cbb8 });
      const woodMat = new THREE.MeshLambertMaterial({ color: 0x4f3828 });

      const floor1 = new THREE.Mesh(new THREE.BoxGeometry(bw, 1.4, bd), wallMat);
      floor1.position.y = 0.8;
      group.add(floor1);

      const eave = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.5, 0.16, bd + 0.5), woodMat);
      eave.position.y = 1.52;
      group.add(eave);

      const floor2 = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.86, 1.2, bd * 0.86), wallMat);
      floor2.position.y = 2.15;
      group.add(floor2);

      addGableRoof(bw * 0.95, bd * 0.95, 2.8, 0x374147, 0.95);

      // 窓（1階・2階）
      [-0.9, 0, 0.9].forEach(wx => {
        const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.08), winMat);
        w2.position.set(wx, 2.15, bd * 0.43 + 0.02);
        group.add(w2);
      });
      // 玄関の赤い提灯
      const lantern = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff5a36 })
      );
      lantern.position.set(0.65, 1.15, bd / 2 + 0.18);
      group.add(lantern);
      labelY = 4.2;
    } else if (b.type === "police") {
      // 駐在所（白壁＋赤い防犯灯）
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(bw, 1.75, bd),
        new THREE.MeshLambertMaterial({ color: 0xe6e4dc })
      );
      wall.position.y = 0.95;
      group.add(wall);

      addGableRoof(bw, bd, 1.85, 0x384654, 0.72);

      const door = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.15, 0.08), new THREE.MeshLambertMaterial({ color: 0x3b4d5e }));
      door.position.set(-0.45, 0.68, bd / 2 + 0.02);
      group.add(door);

      const win = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.6, 0.08), winMat);
      win.position.set(0.55, 1.05, bd / 2 + 0.02);
      group.add(win);

      const redLamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xff2b2b })
      );
      redLamp.position.set(-0.45, 1.55, bd / 2 + 0.16);
      group.add(redLamp);
      labelY = 3.1;
    } else if (b.type === "clinic") {
      // 村の診療所（白壁＋緑屋根＋赤十字）
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(bw, 1.8, bd),
        new THREE.MeshLambertMaterial({ color: 0xf0f2ee })
      );
      wall.position.y = 0.98;
      group.add(wall);

      addGableRoof(bw, bd, 1.9, 0x40614f, 0.75);

      const crossMat = new THREE.MeshBasicMaterial({ color: 0xd93838 });
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.08), crossMat);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.55, 0.08), crossMat);
      c1.position.set(0, 1.48, bd / 2 + 0.04);
      c2.position.set(0, 1.48, bd / 2 + 0.04);
      group.add(c1, c2);

      [-0.65, 0.65].forEach(wx => {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.08), winMat);
        win.position.set(wx, 0.88, bd / 2 + 0.02);
        group.add(win);
      });
      labelY = 3.2;
    } else {
      // 古民家・よろず屋・食堂
      const isShop = b.type === "shop" || b.type === "shokudo";
      const wallColor = b.type === "kominka" ? 0x6b5340 : 0x87684c;
      const roofColor = b.type === "kominka" ? 0x332d2b : 0x4a3c31;

      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(bw, 1.65, bd),
        new THREE.MeshLambertMaterial({ color: wallColor })
      );
      wall.position.y = 0.9;
      group.add(wall);

      addGableRoof(bw, bd, 1.75, roofColor, 0.85);

      // 窓・格子戸
      [-0.75, 0.75].forEach(wx => {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.58, 0.08), winMat);
        win.position.set(wx, 0.95, bd / 2 + 0.02);
        group.add(win);
      });

      // 店舗には暖簾（のれん）と庇
      if (isShop) {
        const norenColor = b.type === "shop" ? 0x26446b : 0x993728;
        const noren = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.42, 0.08),
          new THREE.MeshLambertMaterial({ color: norenColor })
        );
        noren.position.set(0, 1.05, bd / 2 + 0.14);
        group.add(noren);
      }
      labelY = 3.1;
    }

    // 建物名ラベル
    const labelTex = this.createLabelTexture(b.name);
    const labelSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex, transparent: true }));
    labelSprite.scale.set(2.9, 0.54, 1);
    labelSprite.position.set(0, labelY, 0);
    group.add(labelSprite);

    group.position.set(b.x + b.w / 2, groundY, b.y + b.h / 2);
    this.worldGroup.add(group);
  },

  build3DWorld(mapId) {
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    this.npcMeshes = {};
    this.windowMaterials = [];

    const map = MAPS_DB[mapId] || MAPS_DB.village;

    // 1. 滑らかな3D地形メッシュ
    this.buildTerrainMesh(map);

    // 2. 外周・斜面の立体杉の木
    for (let ty = 0; ty < map.height; ty++) {
      for (let tx = 0; tx < map.width; tx++) {
        const isEdge = tx === 0 || tx === map.width - 1 || ty === 0;
        const isMountainTree =
          mapId === "mountain" && (tx < 9 || tx > 15) && (tx + ty * 3) % 3 === 0;
        if (isEdge || isMountainTree) {
          const px = tx + 0.5;
          const pz = ty + 0.5;
          const py = this.getTerrainHeight(mapId, px, pz);
          this.addPineTree(px, py, pz);
        }
      }
    }

    // 3. ワープ地点の目印
    for (const w of map.warps) {
      const cx = w.x + w.w / 2;
      const cz = w.y + w.h / 2;
      const h = this.getTerrainHeight(mapId, cx, cz);

      const marker = new THREE.Mesh(
        new THREE.BoxGeometry(w.w, 0.12, w.h),
        new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.65 })
      );
      marker.position.set(cx, h + 0.08, cz);
      this.worldGroup.add(marker);

      const labelTex = this.createLabelTexture("▲ " + w.label, "rgba(60, 45, 15, 0.85)", "#ffe896");
      const labelSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex, transparent: true }));
      labelSprite.scale.set(3.2, 0.6, 1);
      labelSprite.position.set(cx, h + 1.2, cz);
      this.worldGroup.add(labelSprite);
    }

    // 4. 立体3D建物
    for (const b of map.buildings) {
      const cx = b.x + b.w / 2;
      const cz = b.y + b.h / 2;
      const h = this.getTerrainHeight(mapId, cx, cz);
      this.createBuilding3D(b, h);
    }

    // 5. 村人NPC（ドット風ビルボード＋足元の影）
    for (const npc of NPCS_DB) {
      if (npc.map !== mapId) continue;
      const nx = npc.x + 0.5;
      const nz = npc.y + 0.5;
      const h = this.getTerrainHeight(mapId, nx, nz);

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

      const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(0.36, 16),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.04;
      group.add(shadow);

      const labelTex = this.createLabelTexture(npc.name, "rgba(18, 22, 20, 0.78)", "#fff8dc");
      const labelSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex, transparent: true }));
      labelSprite.scale.set(2.4, 0.45, 1);
      labelSprite.position.y = 1.68;
      group.add(labelSprite);

      group.position.set(nx, h, nz);
      this.worldGroup.add(group);
      this.npcMeshes[npc.id] = group;
    }

    // 6. 主人公（ドット風ビルボード＋足元の影）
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

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.36, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.04;
    pGroup.add(shadow);

    this.worldGroup.add(pGroup);
    this.playerMesh = pGroup;
    this.playerPlane = pPlane;
    this.currentRenderedMap = mapId;
  },

  addPineTree(x, y, z) {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.16, 0.8, 6),
      new THREE.MeshLambertMaterial({ color: 0x4a321f })
    );
    trunk.position.y = 0.3;
    tree.add(trunk);

    const leavesMat = new THREE.MeshLambertMaterial({ color: 0x223b26 });
    const cone1 = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.35, 6), leavesMat);
    cone1.position.y = 1.25;
    tree.add(cone1);

    const cone2 = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.05, 6), leavesMat);
    cone2.position.y = 1.98;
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
    // 連続座標で滑らかに高さを取得
    const wy = this.getTerrainHeight(GameState.mapId, wx, wz);

    if (this.playerMesh) {
      this.playerMesh.position.set(wx, wy, wz);
      if (this.playerPlane) {
        this.playerPlane.position.y = 0.72 + Math.abs(Math.sin(this.player.step)) * 0.1;
        this.playerPlane.scale.x = this.player.dir === "left" ? -1 : 1;
      }
    }

    // 時間帯ごとの光・霧・窓明かりの演出
    const timeSlot = GAME_CONFIG.TIME_SLOTS[GameState.timeIndex];
    let winEmissive = 0x000000;

    if (timeSlot === "朝") {
      this.scene.background.setHex(0x8fa89e);
      this.scene.fog.color.setHex(0x8fa89e);
      this.ambientLight.color.setHex(0xffffff);
      this.ambientLight.intensity = 0.75;
      this.dirLight.color.setHex(0xfff5e4);
      this.dirLight.intensity = 0.88;
    } else if (timeSlot === "昼") {
      this.scene.background.setHex(0x9ec4cf);
      this.scene.fog.color.setHex(0x9ec4cf);
      this.ambientLight.color.setHex(0xffffff);
      this.ambientLight.intensity = 0.86;
      this.dirLight.color.setHex(0xffffff);
      this.dirLight.intensity = 0.96;
    } else if (timeSlot === "夕") {
      this.scene.background.setHex(0xb86646);
      this.scene.fog.color.setHex(0xb86646);
      this.ambientLight.color.setHex(0xffb088);
      this.ambientLight.intensity = 0.68;
      this.dirLight.color.setHex(0xff7733);
      this.dirLight.intensity = 0.92;
      winEmissive = 0x664018;
    } else {
      this.scene.background.setHex(0x162038);
      this.scene.fog.color.setHex(0x162038);
      this.ambientLight.color.setHex(0x556b9c);
      this.ambientLight.intensity = 0.55;
      this.dirLight.color.setHex(0x7c98d6);
      this.dirLight.intensity = 0.45;
      winEmissive = 0xd99b38;
    }

    for (const wm of this.windowMaterials) {
      wm.emissive.setHex(winEmissive);
    }

    // 3D建物と斜面が映える少し低めのHD-2D風カメラ
    const targetCamX = wx;
    const targetCamY = wy + 6.8;
    const targetCamZ = wz + 10.2;
    this.camera.position.x += (targetCamX - this.camera.position.x) * 0.14;
    this.camera.position.y += (targetCamY - this.camera.position.y) * 0.14;
    this.camera.position.z += (targetCamZ - this.camera.position.z) * 0.14;
    this.camera.lookAt(wx, wy + 0.8, wz - 1.2);

    this.renderer.render(this.scene, this.camera);
  }
};
