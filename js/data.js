const GAME_CONFIG = {
  TILE_SIZE: 32,
  DEFAULT_PLAYER_NAME: "蒼井 湊",
  MAX_DAYS: 31,
  TIME_SLOTS: ["朝", "昼", "夕", "夜"],
  MAX_STAMINA: 100
};

// 食べ物・回復アイテム定義
const ITEMS_DB = {
  onigiri: {
    id: "onigiri",
    name: "塩おにぎり",
    heal: 30,
    desc: "雑貨屋で買った素朴なおにぎり。体力を30回復する。"
  },
  dango: {
    id: "dango",
    name: "よもぎ団子",
    heal: 50,
    desc: "食堂の看板メニュー。体力を50回復する。"
  },
  coffee: {
    id: "coffee",
    name: "缶コーヒー",
    heal: 20,
    desc: "村の自販機で買った微糖コーヒー。体力を20回復する。"
  }
};

// マップ定義（village: 狭霧村の麓 / mountain: 裏山・登山道）
const MAPS_DB = {
  village: {
    id: "village",
    name: "狭霧村・麓",
    width: 36,
    height: 26,
    groundColor: "#4f7a44",
    pathColor: "#a88f6a",
    buildings: [
      { id: "player_house", name: "祖父の古民家", type: "kominka", x: 5, y: 4, w: 4, h: 3, roofColor: "#4c5c68" },
      { id: "yorozuya", name: "よろずや（雑貨屋）", type: "shop", x: 13, y: 4, w: 4, h: 3, roofColor: "#8c4a32" },
      { id: "shokudo", name: "さぎり食堂", type: "shokudo", x: 20, y: 4, w: 4, h: 3, roofColor: "#9c6b3b" },
      { id: "chuzaisho", name: "狭霧駐在所", type: "police", x: 5, y: 12, w: 4, h: 3, roofColor: "#384c66" },
      { id: "clinic", name: "狭霧診療所", type: "clinic", x: 13, y: 12, w: 4, h: 3, roofColor: "#d9dedb" },
      { id: "ryokan", name: "霧見旅館", type: "ryokan", x: 21, y: 12, w: 5, h: 3, roofColor: "#5e3d35" },
      { id: "shrine", name: "狭霧神社", type: "shrine", x: 28, y: 5, w: 4, h: 3, roofColor: "#8f2d2d" }
    ],
    // ワープ地点（北の登山口から裏山へ）
    warps: [
      { x: 17, y: 1, w: 2, h: 1, targetMap: "mountain", targetX: 12, targetY: 18, label: "裏山・登山道へ" }
    ]
  },
  mountain: {
    id: "mountain",
    name: "狭霧山・登山道",
    width: 24,
    height: 20,
    groundColor: "#395c38",
    pathColor: "#877459",
    buildings: [
      { id: "observatory", name: "峠の見晴らし小屋", type: "kominka", x: 10, y: 3, w: 4, h: 3, roofColor: "#54473d" }
    ],
    warps: [
      { x: 11, y: 19, w: 3, h: 1, targetMap: "village", targetX: 17, targetY: 3, label: "狭霧村・麓へ戻る" }
    ]
  }
};

// 村人NPCデータ（主要メンバー）
const NPCS_DB = [
  {
    id: "shinohara",
    name: "篠原 誠一",
    role: "駐在（警察官）",
    map: "village",
    x: 7,
    y: 16,
    color: "#2d4b73",
    isCulprit: false,
    dialogues: {
      default: [
        "おや、{player}さん。お祖父さんの遺品整理は進んでいますか？",
        "この村は静かですが、夜は霧が深いので出歩かない方がいいですよ。"
      ],
      afterDay10: [
        "吊り橋が落ちてしまってね……復旧にはしばらくかかりそうだ。",
        "妙な噂も立っている。何か気づいたことがあれば、私に教えてくれ。"
      ]
    }
  },
  {
    id: "ume",
    name: "高橋 ウメ",
    role: "村のおばあちゃん",
    map: "village",
    x: 11,
    y: 9,
    color: "#7e5a8c",
    isCulprit: false,
    dialogues: {
      default: [
        "あらまあ、{player}ちゃんじゃないかい。立派になって……。",
        "お腹が空いたら、よろずやか食堂で何か食べなされ。"
      ],
      afterDay10: [
        "昔からこの村はね、橋が落ちる年には悪いことが起きるんだよ……。"
      ]
    }
  },
  {
    id: "yui",
    name: "田辺 結衣",
    role: "5歳の女の子",
    map: "village",
    x: 16,
    y: 9,
    color: "#e06c88",
    isCulprit: false,
    dialogues: {
      default: [
        "あ！お兄ちゃん（お姉ちゃん）だ！",
        "あのね、きのう裏山のほうでピカピカ光るもの見たよ！"
      ],
      afterDay10: [
        "橋、こわれちゃったんだって。もうみんなお外に出られないの？"
      ]
    }
  },
  {
    id: "shopkeeper",
    name: "雑貨屋の店主",
    role: "よろずや",
    map: "village",
    x: 15,
    y: 8,
    color: "#3f7a53",
    isCulprit: false,
    giveItem: "onigiri",
    dialogues: {
      default: [
        "いらっしゃい！狭霧村の『よろずや』だよ。",
        "走り回ると体力が減るからな、試食の塩おにぎりを持っていきな！"
      ],
      afterDay10: [
        "物流が止まって品薄だが、村のみんなで分け合うしかないな。"
      ]
    }
  },
  {
    id: "shokudo_staff",
    name: "食堂の店員",
    role: "さぎり食堂",
    map: "village",
    x: 22,
    y: 8,
    color: "#c9863a",
    isCulprit: false,
    giveItem: "dango",
    dialogues: {
      default: [
        "さぎり食堂へようこそ！よもぎ団子が名物なんです。",
        "よかったらひとつどうぞ。体力回復に効きますよ。"
      ],
      afterDay10: [
        "最近、夜中に裏山へ登っていく人影を見たって常連さんが言ってました……。"
      ]
    }
  },
  {
    id: "nurse",
    name: "診療所の看護師",
    role: "狭霧診療所",
    map: "village",
    x: 15,
    y: 16,
    color: "#e8ecef",
    isCulprit: false,
    dialogues: {
      default: [
        "体調は大丈夫ですか？無理をして倒れないでくださいね。"
      ],
      afterDay10: [
        "診療所の薬品棚、誰かが触った形跡があるんです……。気のせいでしょうか。"
      ]
    }
  },
  {
    id: "shiori",
    name: "神谷 栞",
    role: "巫女（女子高生）",
    map: "village",
    x: 30,
    y: 9,
    color: "#c93838",
    isCulprit: false,
    dialogues: {
      default: [
        "狭霧神社へようこそ。……あの、お祖父様の蔵の鍵、見つかりましたか？"
      ],
      afterDay10: [
        "村の古い記録に、31日目に『裁き』を行う風習が書いてあるんです。"
      ]
    }
  },
  {
    id: "shizuka",
    name: "水野 静香",
    role: "霧見旅館の女将",
    map: "village",
    x: 23,
    y: 16,
    color: "#6e477d",
    isCulprit: true, // 仮の真犯人フラグ（ストーリーに合わせて変更可能）
    dialogues: {
      default: [
        "霧見旅館へようこそ。お祖父様には生前、大変お世話になりました。",
        "今は都会からいらした朝霧様がお泊まりになっていますの。"
      ],
      afterDay10: [
        "橋が落ちてしまって、お客様も困っていらっしゃるのよ……。"
      ]
    }
  },
  {
    id: "hunter",
    name: "林 宗助",
    role: "猟師",
    map: "mountain",
    x: 12,
    y: 8,
    color: "#594838",
    isCulprit: false,
    clueOnTalk: {
      id: "clue_footprint",
      title: "裏山の泥の足跡",
      desc: "吊り橋の崩落現場から、霧見旅館の裏手へ続く新しい足跡が見つかった。"
    },
    dialogues: {
      default: [
        "ほう、こんな山の上までよく来たな。",
        "お前さん、足元をよく見ろ。……旅館の方へ続く妙な足跡があるぞ。"
      ],
      afterDay10: [
        "あの吊り橋、自然災害じゃねえ。ワイヤーが人為的に切られてやがった。"
      ]
    }
  }
];
