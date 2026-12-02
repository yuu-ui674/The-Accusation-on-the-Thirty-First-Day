const GAME_CONFIG = {
  TILE_SIZE: 32,
  MAX_STAMINA: 100,
  TIME_SLOTS: ["朝", "昼", "夕", "夜"]
};

const GameState = {
  isPlaying: false,
  playerName: "蒼井 湊",
  day: 1,
  timeIndex: 0,
  stamina: 100,
  mapId: "village",
  bridgeBroken: false,
  notebook: [
    "【1日目】祖父の遺品整理のため、山奥の『狭霧村』へやってきた。"
  ]
};

const MAPS_DB = {
  village: {
    id: "village",
    name: "狭霧村・麓",
    width: 34,
    height: 22,
    warps: [
      { x: 17, y: 0, w: 2, h: 1, label: "裏山・中腹へ", targetMap: "mountain", targetX: 12, targetY: 19 }
    ],
    buildings: [
      { id: "grandpa_house", name: "祖父の家", type: "kominka", x: 5, y: 4, w: 4, h: 3, roofColor: "#5a4636", action: "rest" },
      { id: "shrine", name: "狭霧神社", type: "shrine", x: 12, y: 1, w: 4, h: 3, roofColor: "#8b3a3a" },
      { id: "ryokan", name: "霧隠れ旅館", type: "ryokan", x: 21, y: 1, w: 4, h: 3, roofColor: "#4b5d67" },
      { id: "shop", name: "よろず屋", type: "shop", x: 11, y: 11, w: 3, h: 3, roofColor: "#7a5c3e" },
      { id: "shokudo", name: "狭霧食堂", type: "shokudo", x: 20, y: 11, w: 3, h: 3, roofColor: "#7a5c3e" },
      { id: "police", name: "駐在所", type: "police", x: 27, y: 5, w: 3, h: 3, roofColor: "#3e4e5e" },
      { id: "clinic", name: "村の診療所", type: "clinic", x: 26, y: 13, w: 3, h: 3, roofColor: "#526e5c" }
    ]
  },
  mountain: {
    id: "mountain",
    name: "裏山・中腹",
    width: 24,
    height: 22,
    warps: [
      { x: 11, y: 21, w: 3, h: 1, label: "狭霧村・麓へ戻る", targetMap: "village", targetX: 17, targetY: 2 }
    ],
    buildings: [
      { id: "mountain_shrine", name: "古びた祠", type: "shrine", x: 10, y: 3, w: 4, h: 3, roofColor: "#633838" }
    ]
  }
};

const NPCS_DB = [
  {
    id: "shinohara",
    name: "篠原 巡査",
    map: "village",
    x: 26,
    y: 9,
    color: "#2c4a70",
    dialogue: "あんたが蒼井さんの孫か。10日もすれば梅雨の長雨で南の吊り橋が危なくなる。変な噂には首を突っ込むなよ。"
  },
  {
    id: "ume",
    name: "ウメ婆さん",
    map: "village",
    x: 9,
    y: 8,
    color: "#6b506b",
    dialogue: "裏山の祠には近づくんじゃないよ……三十一日目の夜には、隠していた罪が全部暴かれるんだから。"
  },
  {
    id: "yui",
    name: "結衣",
    map: "village",
    x: 15,
    y: 9,
    color: "#c26a6a",
    dialogue: "こんにちは！この村、霧が深くて迷いやすいから気をつけてくださいね。裏山からは村が一望できますよ。"
  },
  {
    id: "shopkeeper",
    name: "よろず屋の店主",
    map: "village",
    x: 12,
    y: 15,
    color: "#7a5c3e",
    dialogue: "いらっしゃい。最近は物騒な話が多くてね、夜に出歩くなら体力に気をつけなよ。"
  },
  {
    id: "hunter",
    name: "猟師の源蔵",
    map: "mountain",
    x: 14,
    y: 11,
    color: "#4d593e",
    dialogue: "ほう、ここまで登ってきたか。この先は霧が濃い。昔、ここで誰かが姿を消したって話があるんだ。"
  }
];
