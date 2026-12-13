/**
 * 人生小镇 3.0 扩展系统数据（独立模块，挂载到 window.TOWN_EXT）
 * 灵感来源：星露谷物语（背包送礼、NPC日程、任务感叹号、技能互锁）+ 真实中国小镇日常
 */
window.TOWN_EXT = {
  /**
   * 物品库（可拾取、钓鱼获得、商店购买、食用恢复、卖钱或送给NPC）
   */
  ITEMS: {
    pancake:   { id: "pancake",   name: "热煎饼果子", price: 18,  desc: "加双蛋脆饼，吃掉恢复健康+12、快乐+2。", use: { HP: 12, SPR: 2 } },
    coffee:    { id: "coffee",    name: "冰美式",     price: 22,  desc: "打工人续命水，喝掉立刻恢复 1 点精力！", use: { ENERGY: 1, HP: -2 } },
    tea_egg:   { id: "tea_egg",   name: "五香茶叶蛋", price: 6,   desc: "阿梅秘制卤水，吃掉健康+6。", use: { HP: 6, SPR: 1 } },
    cat_treat: { id: "cat_treat", name: "金枪鱼猫条", price: 30,  desc: "全镇猫咪无法抗拒的神器，适合送给大橘。" },
    flower:    { id: "flower",    name: "河边野花",   price: 25,  desc: "清溪河畔采的小花，送人很讨喜。" },
    bouquet:   { id: "bouquet",   name: "鲜花束",     price: 120, desc: "精心包扎的玫瑰向日葵花束，送给心仪之人效果翻倍。" },
    old_book:  { id: "old_book",  name: "泛黄旧书",   price: 60,  desc: "读完智力+1，或送给陈老师/王大爷/莫先生。", use: { INT: 1 } },
    clover:    { id: "clover",    name: "四叶草",     price: 88,  desc: "极其罕见的幸运草，随身带着或送给莫先生都极佳。", use: { SPR: 3 } },
    fish_cruc: { id: "fish_cruc", name: "小鲫鱼",     price: 45,  desc: "刚从清溪河钓上来的鲜鱼，可卖钱或喂大橘。" },
    fish_carp: { id: "fish_carp", name: "大草鱼",     price: 120, desc: "肥美的大草鱼，值 ¥120，送给阿梅或大橘都很受欢迎。" },
    fish_big:  { id: "fish_big",  name: "肥鲤鱼",     price: 240, desc: "活蹦乱跳的红鲤鱼，卖钱或送礼皆宜。" },
    fish_turt: { id: "fish_turt", name: "野生大甲鱼", price: 680, desc: "稀罕补品！王大爷和老周最爱，也能直接卖 ¥680。" },
    fish_koi:  { id: "fish_koi",  name: "金色大锦鲤", price: 1888,desc: "镇河之宝！直接卖 ¥1,888，或者送人瞬间拉满好感！" },
    old_shoe:  { id: "old_shoe",  name: "破胶鞋",     price: 5,   desc: "河底捞出来的旧胶鞋，千万别乱送人（除非想看对方表情）。" },
    antique:   { id: "antique",   name: "青花小盏",   price: 1200,desc: "旧货铺淘出来的真品小瓷杯，莫先生和老周会很喜欢。" },
    crop_tomato:    { id: "crop_tomato",    name: "现摘小番茄", price: 110, desc: "自家菜园种出的多汁小番茄，吃掉健康+10、快乐+2，或卖/送给街坊。", use: { HP: 10, SPR: 2 } },
    crop_sunflower: { id: "crop_sunflower", name: "灿烂向日葵", price: 190, desc: "院子里开出的金色向日葵，送给镇民超受欢迎！", use: { SPR: 4 } },
    crop_bamboo:    { id: "crop_bamboo",    name: "招财富贵竹", price: 420, desc: "寓意极佳的翠绿富贵竹，能卖高价或送给张姐/莫先生。" },
    dish_tomato_egg:{ id: "dish_tomato_egg",name: "番茄炒蛋盖饭", price: 240, desc: "自家灶台现炒的国民家常菜！吃掉恢复健康+35、精力+1、快乐+4。", use: { HP: 35, ENERGY: 1, SPR: 4 } },
    dish_fish_soup: { id: "dish_fish_soup", name: "清溪鲜鱼汤",   price: 380, desc: "慢火熬出的奶白鲜鱼汤，吃掉健康+50、体质+2，长辈最爱！", use: { HP: 50, STR: 2, SPR: 3 } },
    dish_gold_coffee:{ id: "dish_gold_coffee",name: "黄金提神特调",price: 260, desc: "向日葵花蜜配冰美式，喝掉立刻恢复 2 点精力、智力+1！", use: { ENERGY: 2, INT: 1 } },
    dish_turtle_stew:{ id: "dish_turtle_stew",name: "秘制甲鱼滋补煲",price: 1280,desc: "顶级滋补硬菜！吃掉健康回满、体质+4，或高价卖出。", use: { HP: 100, STR: 4, SPR: 5 } },
    dish_lucky_box: { id: "dish_lucky_box", name: "锦鲤招财礼盒", price: 1080,desc: "精装节庆大礼盒！送给任意镇民都能大幅提升好感，也可变现。", use: { SPR: 6, CHR: 2 } },
    dish_flower_tea:{ id: "dish_flower_tea",name: "晴日向阳花茶", price: 280, desc: "清香回甘的手作花茶，喝完快乐+8、颜值+2。", use: { SPR: 8, CHR: 2, HP: 15 } }
  },

  /**
   * 自家厨房 6 道烹饪合成食谱（灵感源自 Stardew Valley）
   */
  RECIPES: [
    { id: "r_tomato_egg",  out: "dish_tomato_egg",  need: [["crop_tomato", 1], ["tea_egg", 1]],       tip: "健康+35 · 精力+1 · 卖¥240" },
    { id: "r_fish_soup",   out: "dish_fish_soup",   need: [["fish_cruc", 1], ["crop_tomato", 1]],     tip: "健康+50 · 体质+2 · 卖¥380" },
    { id: "r_fish_soup2",  out: "dish_fish_soup",   need: [["fish_carp", 1], ["crop_tomato", 1]],     tip: "用大草鱼熬汤 · 卖¥380" },
    { id: "r_gold_coffee", out: "dish_gold_coffee", need: [["coffee", 1], ["crop_sunflower", 1]],     tip: "立刻回 2 点精力 · 智力+1" },
    { id: "r_turtle_stew", out: "dish_turtle_stew", need: [["fish_turt", 1], ["crop_tomato", 1]],     tip: "健康回满 · 体质+4 · 卖¥1280" },
    { id: "r_lucky_box",   out: "dish_lucky_box",   need: [["fish_big", 1], ["crop_bamboo", 1]],      tip: "送礼神品 · 卖¥1080" },
    { id: "r_flower_tea",  out: "dish_flower_tea",  need: [["crop_sunflower", 1], ["flower", 1]],     tip: "快乐+8 · 颜值+2 · 卖¥280" }
  ],

  /**
   * 地图地面可拾取物品池（每年在小镇各处刷新）
   */
  GROUND_SPAWNS: [
    { type: "cash", amount: 50, label: "掉落的五十块", color: "#e3b23c" },
    { type: "cash", amount: 100, label: "一张红钞票", color: "#d9534f" },
    { type: "item", itemId: "flower", label: "河边野花", color: "#e88a9b" },
    { type: "item", itemId: "old_book", label: "遗落的旧书", color: "#6c8ebf" },
    { type: "item", itemId: "clover", label: "幸运四叶草", color: "#4da662" },
    { type: "item", itemId: "tea_egg", label: "完好的零食袋", color: "#d49a4a" }
  ],

  /**
   * NPC 礼物喜恶表（星露谷核心社交乐趣）
   */
  NPC_LIKES: {
    npc_deer:    { love: ["bouquet", "flower", "crop_sunflower", "fish_koi", "pancake"], hate: ["old_shoe"] },
    npc_mei:     { love: ["fish_carp", "fish_big", "crop_tomato", "flower"], hate: ["old_shoe"] },
    npc_doctor:  { love: ["coffee", "flower", "crop_tomato", "clover"], hate: ["old_shoe"] },
    npc_teacher: { love: ["old_book", "coffee", "crop_bamboo", "tea_egg"], hate: ["old_shoe"] },
    npc_coder:   { love: ["coffee", "pancake", "fish_koi"], hate: ["old_shoe"] },
    npc_agent:   { love: ["bouquet", "antique", "crop_bamboo", "fish_koi"], hate: ["old_shoe"] },
    npc_rider:   { love: ["pancake", "coffee", "tea_egg"], hate: ["old_shoe"] },
    npc_wang:    { love: ["fish_turt", "fish_koi", "old_book", "tea_egg"], hate: ["old_shoe"] },
    npc_cat:     { love: ["cat_treat", "fish_cruc", "fish_carp", "fish_big", "fish_koi"], hate: ["old_shoe", "coffee"] },
    npc_zhou:    { love: ["fish_turt", "antique", "fish_koi"], hate: ["old_shoe"] },
    npc_qiang:   { love: ["fish_carp", "fish_big", "coffee"], hate: ["old_shoe"] },
    npc_mo:      { love: ["antique", "clover", "old_book", "fish_koi"], hate: ["old_shoe"] }
  },

  /**
   * NPC 按时间段的真实生活日程（清晨0 / 正午1 / 黄昏2 / 夜晚3）
   */
  NPC_SCHEDULES: {
    npc_deer:  [{ x: 520, y: 310 }, { x: 820, y: 420 }, { x: 1050, y: 720 }, { x: 420, y: 1250 }],
    npc_coder: [{ x: 500, y: 320 }, { x: 1520, y: 350 }, { x: 1500, y: 360 }, { x: 370, y: 1260 }],
    npc_zhou:  [{ x: 640, y: 600 }, { x: 1960, y: 340 }, { x: 540, y: 1180 }, { x: 330, y: 1290 }],
    npc_wang:  [{ x: 930, y: 740 }, { x: 960, y: 740 }, { x: 740, y: 750 },  { x: 640, y: 1140 }],
    npc_rider: [{ x: 540, y: 350 }, { x: 1480, y: 350 }, { x: 1150, y: 1320 }, { x: 350, y: 1290 }]
  },

  /**
   * 4 大生活技能熟练度（行为自然涨经验，升级带来真实游戏机制加成！）
   */
  SKILLS: {
    study:  { id: "study",  name: "学识", bonusDesc: "每级额外+12%打工薪资" },
    work:   { id: "work",   name: "职场", bonusDesc: "每级创业/项目收益+15%" },
    fish:   { id: "fish",   name: "垂钓", bonusDesc: "每级扩大钓鱼绿色命中区" },
    social: { id: "social", name: "人情", bonusDesc: "每级聊天送礼额外+4交情" }
  },

  /**
   * 6 条循序渐进的小镇委托与人生目标（带 NPC 头顶 ! / ? 提示）
   */
  QUESTS: [
    {
      id: "q_deliver_pancake",
      title: "阿梅的早点跑腿",
      giverNpc: "npc_mei",
      targetNpc: "npc_coder",
      desc: "阿梅让你帮忙把一份热煎饼果子送给科教商区高新创业园门口的阿哲。",
      shortHint: "把煎饼果子送给【阿哲】（高新创业园附近）",
      onAccept(g) { g.addItem("pancake", 1); },
      checkTurnIn(g, npcId) { return npcId === "npc_coder" && g.getItemCount("pancake") > 0; },
      onComplete(g) {
        g.removeItem("pancake", 1);
        g.addAffinity("npc_mei", 15);
        g.addAffinity("npc_coder", 22);
        return {
          text: "阿哲接过还冒热气的煎饼感动得眼眶湿润：“救命恩人！这是 ¥600 跑腿费加辛苦费，收下！”",
          effect: { CASH: 600, SPR: 3 }
        };
      }
    },
    {
      id: "q_feed_cat",
      title: "河畔猫王的考验",
      giverNpc: "npc_wang",
      targetNpc: "npc_cat",
      desc: "王大爷说去清溪钓鱼台钓一条鲜鱼（或买猫条），亲手送给小区猫王「大橘」。",
      shortHint: "钓条鱼或买猫条，在背包或对话里送给【大橘】",
      checkTurnIn(g, npcId) {
        return npcId === "npc_cat" && (
          g.getItemCount("fish_cruc") > 0 || g.getItemCount("fish_carp") > 0 ||
          g.getItemCount("fish_big") > 0 || g.getItemCount("fish_koi") > 0 || g.getItemCount("cat_treat") > 0
        );
      },
      onComplete(g) {
        const foods = ["fish_cruc", "cat_treat", "fish_carp", "fish_big", "fish_koi"];
        const used = foods.find((id) => g.getItemCount(id) > 0);
        if (used) g.removeItem(used, 1);
        g.addAffinity("npc_cat", 30);
        g.addAffinity("npc_wang", 15);
        return {
          text: "大橘大口炫完鲜鱼，满意地喵了一声，从灌木丛里扒拉出一个沉甸甸的招财红包（¥2,000）推到你脚边！",
          effect: { CASH: 2000, SPR: 4 }
        };
      }
    },
    {
      id: "q_first_wheels",
      title: "告别两条腿",
      giverNpc: "npc_rider",
      targetNpc: "npc_rider",
      desc: "外卖员小李建议你攒钱去南城「飞驰车行」买下人生第一辆车（自行车/小电驴/轿车）。",
      shortHint: "去南城【飞驰车行】买辆车，再回来找【小李】炫耀",
      checkTurnIn(g, npcId) { return npcId === "npc_rider" && g.vehicle !== "walk"; },
      onComplete(g) {
        g.addAffinity("npc_rider", 25);
        return {
          text: "小李吹了声口哨：“帅啊！有车逛全镇爽多了吧！顺手送你两杯冰美式提神！”",
          effect: { CASH: 800, SPR: 3 },
          giveItem: { id: "coffee", count: 2 }
        };
      }
    },
    {
      id: "q_stock_master",
      title: "小镇第一桶金",
      giverNpc: "npc_zhou",
      targetNpc: "npc_zhou",
      desc: "老周想看看你的赚钱本事：无论是打工、创业还是去证券所炒股，让总身家突破 ¥50,000！",
      shortHint: "让总身家达到 ¥50,000 以上，再找【老周】喝一杯",
      checkTurnIn(g, npcId, netWorth) { return npcId === "npc_zhou" && netWorth >= 50000; },
      onComplete(g) {
        g.addAffinity("npc_zhou", 25);
        return {
          text: "老周拍案叫绝：“真有两下子！周叔没看走眼，这 ¥15,000 算入股分红，接着干！”",
          effect: { CASH: 15000, INT: 2, SPR: 4 }
        };
      }
    },
    {
      id: "q_buy_home",
      title: "在小镇扎根",
      giverNpc: "npc_agent",
      targetNpc: "npc_agent",
      desc: "张姐问你什么时候告别合租单间？去「安居房产中介」全款拿下一套自己的房子吧！",
      shortHint: "在【安居房产中介】买下自己的房子，再找【张姐】领温居礼",
      checkTurnIn(g, npcId) { return npcId === "npc_agent" && g.house !== "rent"; },
      onComplete(g) {
        g.addAffinity("npc_agent", 25);
        return {
          text: "张姐提着大果篮上门恭喜你乔迁新居，还塞了个 ¥10,000 返现红包！",
          effect: { CASH: 10000, CHR: 2, SPR: 5 }
        };
      }
    },
    {
      id: "q_deer_flower",
      title: "河畔的心意",
      giverNpc: "npc_deer",
      targetNpc: "npc_deer",
      desc: "林小鹿说清溪河边开了很多好看的小野花，顺路采一朵（或去买束鲜花）带给她吧。",
      shortHint: "在地上捡一朵【河边野花】或送【鲜花束】给【林小鹿】",
      checkTurnIn(g, npcId) { return npcId === "npc_deer" && (g.getItemCount("flower") > 0 || g.getItemCount("bouquet") > 0); },
      onComplete(g) {
        if (g.getItemCount("bouquet") > 0) g.removeItem("bouquet", 1);
        else g.removeItem("flower", 1);
        g.addAffinity("npc_deer", 28);
        return {
          text: "林小鹿接过花笑得眼睛都眯起来：“谢谢！你记性还挺好嘛，晚上我请你吃好吃的！”",
          effect: { SPR: 5, CHR: 1 }
        };
      }
    }
  ],

  /**
   * 四季小镇节庆活动（每逢特定年份自动开启，提升小镇归属感）
   */
  FESTIVALS: [
    {
      seasonIdx: 0,
      title: "春季 · 清溪花朝集市",
      text: "清溪河畔挂满彩旗，全镇街坊都在河边摆摊猜谜赏花！你打算怎么过节？",
      options: [
        {
          label: "上台猜灯谜赢奖金",
          run: (g) => (g.stats.INT >= 8 || Math.random() < 0.5)
            ? { text: "连猜对五道谜题，捧走头奖 ¥600 和一束鲜花！", effect: { CASH: 600, SPR: 3 }, giveItem: { id: "flower", count: 1 } }
            : { text: "卡在最后一道脑筋急转弯，拿了个参与奖五香茶叶蛋。", effect: { SPR: 2 }, giveItem: { id: "tea_egg", count: 1 } }
        },
        {
          label: "跟熟人们在花树下拍大合照",
          run: (g) => {
            Object.keys(g.affinities).forEach((k) => { if (g.affinities[k] > 0) g.affinities[k] = Math.min(100, g.affinities[k] + 8); });
            return { text: "大伙笑成一团，所有已认识的熟人交情都涨了 +8！", effect: { SPR: 4, CHR: 1 } };
          }
        }
      ]
    },
    {
      seasonIdx: 1,
      title: "夏季 · 清溪钓鱼大赛",
      text: "王大爷举着大喇叭在清溪河边主持一年一度的钓鱼大赛，围观群众里三层外三层！",
      options: [
        {
          label: "报名参赛秀一手（垂钓等级越高越稳）",
          run: (g) => (g.getSkillLv("fish") >= 2 || Math.random() < 0.45)
            ? { text: "你一竿拉起一条肥美大草鱼，夺得季军拿了 ¥1,200 奖金，鱼也直接归你！", effect: { CASH: 1200, SPR: 4 }, giveItem: { id: "fish_carp", count: 1 }, skillXp: { fish: 25 } }
            : { text: "虽然没进前三，但蹭了一顿河边大锅鱼汤，健康大回血！", effect: { HP: 18, SPR: 2 }, skillXp: { fish: 15 } }
        },
        {
          label: "当观众吃冰棍凑热闹",
          run: () => ({ text: "边啃绿豆冰棍边给王大爷喊加油，吹着夏风太惬意了。", effect: { HP: 10, SPR: 3 } })
        }
      ]
    },
    {
      seasonIdx: 2,
      title: "秋季 · 中秋南门灯会",
      text: "南门夜市亮起上百盏红灯笼，阿强免费派发五仁和蛋黄莲蓉月饼，满街都是欢声笑语。",
      options: [
        {
          label: "领一块蛋黄月饼，提灯逛全镇",
          run: (g) => {
            Object.keys(g.affinities).forEach((k) => { if (g.affinities[k] > 0) g.affinities[k] = Math.min(100, g.affinities[k] + 6); });
            return { text: "月饼甜而不腻，一路跟街坊互相道中秋快乐，心里暖洋洋的！", effect: { HP: 15, SPR: 4 } };
          }
        },
        {
          label: "出 ¥200 请街坊们放一轮烟花",
          disabled: (g) => g.cash < 200,
          run: (g) => {
            Object.keys(g.affinities).forEach((k) => { if (g.affinities[k] > 0) g.affinities[k] = Math.min(100, g.affinities[k] + 12); });
            return { text: "绚烂烟花映亮了清溪河面，全镇都在夸你大气（全体熟人交情+12，颜值+2）！", effect: { CASH: -200, CHR: 2, SPR: 5 } };
          }
        }
      ]
    },
    {
      seasonIdx: 3,
      title: "冬季 · 除夕守岁迎新年",
      text: "窗外飘着细雪，家家户户贴起红春联，饺子锅里冒着滚滚白气。",
      options: [
        {
          label: "吃顿团圆饺子，讨个新年好彩头",
          run: (g) => g.age < 22
            ? { text: "长辈们笑着塞给你厚厚的压岁钱红包（+¥1,000），祝你新岁平安顺遂！", effect: { CASH: 1000, HP: 20, SPR: 4 } }
            : { text: "咬到了包着硬币的幸运饺子！新的一年精气神十足（健康回满，快乐+4）！", effect: { HP: 100, SPR: 4 } }
        },
        {
          label: "给镇上街坊发 ¥500 新年红包",
          disabled: (g) => g.cash < 500,
          run: (g) => {
            Object.keys(g.affinities).forEach((k) => { if (g.affinities[k] > 0) g.affinities[k] = Math.min(100, g.affinities[k] + 14); });
            return { text: "红包发出去，祝福收回来！你在小镇里口碑爆棚（全体熟人交情+14）！", effect: { CASH: -500, CHR: 2, SPR: 5 } };
          }
        }
      ]
    }
  ],

  // 跨局永久保存的人生图鉴成就（灵感源自 GitHub lifeRestart / sv-life-reboot）
  ACHIEVEMENTS: [
    { id: "first_job",    seal: "职", title: "初入社会", desc: "告别学生身份，找到第一份工作" },
    { id: "first_10k",    seal: "万", title: "第一桶金", desc: "手头现金首次达到 ¥10,000" },
    { id: "rich_100k",    seal: "富", title: "小镇中产", desc: "总身家（含房车股市）突破 ¥100,000" },
    { id: "millionaire",  seal: "豪", title: "百万身家", desc: "总身家突破 ¥1,000,000，晋升小镇首富" },
    { id: "first_car",    seal: "车", title: "有车一族", desc: "在南城车行买下任意一辆座驾" },
    { id: "buy_home",     seal: "家", title: "安家落户", desc: "告别租房，在小镇买下自己的房子" },
    { id: "buy_villa",    seal: "墅", title: "江景豪宅", desc: "住进滨河大平层，俯瞰清溪河景" },
    { id: "married",      seal: "缘", title: "执子之手", desc: "在小镇收获归宿、成家立业" },
    { id: "social_king",  seal: "友", title: "小镇万人迷", desc: "与至少 5 位镇民交情达到 60 以上" },
    { id: "cat_friend",   seal: "猫", title: "橘猫挚友", desc: "和大橘交情达到 80，被它钦点为铲屎官" },
    { id: "koi_master",   seal: "鲤", title: "锦鲤附体", desc: "在清溪河亲手钓起一条大红锦鲤" },
    { id: "stock_god",    seal: "股", title: "股海弄潮", desc: "在小镇证券所低买高卖赚到利润" },
    { id: "quest_hero",   seal: "侠", title: "热心街坊", desc: "累计完成至少 3 条小镇委托任务" },
    { id: "skill_master", seal: "匠", title: "行业大拿", desc: "任意一项生活技能修炼到满级 Lv.5" },
    { id: "centenarian",  seal: "寿", title: "百岁人瑞", desc: "平安活到 100 岁及以上" },
    { id: "ascend_box",   seal: "仙", title: "陆地神仙", desc: "修成金丹飞升，或撑到百岁开启神秘小盒" },
    { id: "town_builder", seal: "筑", title: "小镇规划师", desc: "在小镇亲手摆放至少 3 件 3D 装饰物" },
    { id: "green_thumb",  seal: "农", title: "院子园艺师", desc: "在自家 3D 菜园亲手种出并收获作物" },
    { id: "pet_owner",    seal: "柴", title: "萌宠相伴", desc: "领养体素小柴犬「阿柴」陪你逛遍全镇" },
    { id: "master_chef",  seal: "厨", title: "小镇食神", desc: "在自家灶台亲手烹饪出美味料理" },
    { id: "home_sweet",   seal: "居", title: "温馨小窝", desc: "推门走进自家 3D 像素室内小屋歇息" },
    { id: "firework_art", seal: "焰", title: "夜空烟花师", desc: "在小镇上空亲手绽放一朵 3D 像素烟花" }
  ],

  // 镇民街头偶遇双人互聊池（灵感源自 GitHub tiny-world）
  NPC_BANTERS: [
    ["今天这风真舒服！", "是啊，晚上去河边走走？"],
    ["晚饭吃啥呀？", "去阿梅那儿来碗牛肉面！"],
    ["听说证券所今天红了？", "别提了，刚卖它就涨！"],
    ["大橘最近是不是又圆了？", "老周天天偷偷喂小鱼干呢。"],
    ["早啊，今天精神不错！", "刚喝完一杯冰美式续命！"],
    ["桥头那棵树开花了。", "春天一到，小镇最好看。"],
    ["忙完这阵歇两天吧。", "好嘞，周末一起去钓鱼！"],
    ["刚路过广场挺热闹的。", "王大爷又在摆棋摊啦！"]
  ]
};
