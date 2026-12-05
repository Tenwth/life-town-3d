/**
 * 人生小镇 2.0 核心数据
 * 2400 x 1650 真实生活大地图 · 12处地点 · 12位NPC · 真实货币/职业/座驾/房产/股市/街头奇遇
 */
window.TOWN_DATA = {
  WORLD_W: 2400,
  WORLD_H: 1650,

  SHIRT_COLORS: ["#bf3b2b", "#2a628f", "#2f7a53", "#b07419", "#6c4b8c", "#3a3a38"],

  VEHICLES: [
    { id: "walk", name: "步行", speed: 175, price: 0, desc: "两条腿走天下" },
    { id: "bike", name: "二八自行车", speed: 255, price: 600, desc: "蹬得飞快，顺便练腿（移速+45%）" },
    { id: "ebike", name: "小电驴", speed: 320, price: 2800, desc: "小镇通勤之王，不堵车（移速+80%）" },
    { id: "car", name: "代步小轿车", speed: 400, price: 88000, desc: "遮风挡雨有面子，颜面+3（移速+130%）", chrBonus: 3 }
  ],

  HOUSES: [
    { id: "rent", name: "老城合租单间", price: 0, rent: 600, spr: 0, desc: "隔音不太好，但离早点铺近" },
    { id: "apt", name: "电梯精装两居", price: 180000, rent: 0, spr: 2, desc: "彻底告别房东涨租，每年快乐+2" },
    { id: "villa", name: "滨河景观大平层", price: 680000, rent: 0, spr: 4, desc: "推窗见河，全镇最体面的房子，每年快乐+4" }
  ],

  STOCKS: [
    { id: "s_bbq", name: "阿强餐饮", code: "001", price: 24, vol: 0.22, desc: "夜市龙头，夏天经常暴涨" },
    { id: "s_tech", name: "红砖科技", code: "002", price: 68, vol: 0.36, desc: "高波动科技股，一念天堂一念天台" },
    { id: "s_house", name: "老城地产", code: "003", price: 42, vol: 0.18, desc: "稳健蓝筹，跟着城镇规划走" },
    { id: "s_cat", name: "大橘宠物", code: "004", price: 15, vol: 0.28, desc: "妖股，经常莫名其妙涨停" }
  ],

  FISH_POOL: [
    { itemId: "fish_cruc", name: "小鲫鱼", price: 45, chance: 0.38, spr: 1 },
    { itemId: "fish_carp", name: "大草鱼", price: 120, chance: 0.28, spr: 2 },
    { itemId: "fish_big",  name: "肥鲤鱼", price: 240, chance: 0.16, spr: 2 },
    { itemId: "fish_turt", name: "野生大甲鱼", price: 680, chance: 0.08, spr: 3 },
    { itemId: "fish_koi",  name: "金色大锦鲤", price: 1888, chance: 0.04, spr: 5 },
    { itemId: "old_shoe",  name: "破胶鞋", price: 5, chance: 0.06, spr: -1 }
  ],

  TALENTS: [
    { id: "t_box", name: "神秘小盒子", grade: 3, desc: "据说活到100岁打开有惊喜。", effect: {}, flags: ["mystery_box"] },
    { id: "t_rich", name: "家里拆迁", grade: 3, desc: "开局直接带 ¥50,000 启动资金。", effect: { CASH: 50000, SPR: 1 } },
    { id: "t_koi", name: "手气离谱", grade: 3, desc: "刮刮乐和钓鱼爆率飙升。全属性+2。", effect: { CHR: 2, INT: 2, STR: 2, SPR: 2 }, flags: ["lucky"] },
    { id: "t_smart", name: "过目不忘", grade: 2, desc: "考试进修如鱼得水。智力+4。", effect: { INT: 4 } },
    { id: "t_beauty", name: "老天赏脸", grade: 2, desc: "街坊邻居见了就夸。颜值+4，快乐+1。", effect: { CHR: 4, SPR: 1 } },
    { id: "t_iron", name: "铁打的身板", grade: 2, desc: "极少生病，抗造得很。体质+4。", effect: { STR: 4 } },
    { id: "t_dao", name: "好根骨", grade: 2, desc: "河边王大爷看你眼神不对劲。体质+2，智力+2。", effect: { STR: 2, INT: 2 }, flags: ["dao_root"] },
    { id: "t_coder", name: "爱折腾电脑", grade: 2, desc: "写代码像玩游戏。智力+3，开局+¥2,000。", effect: { INT: 3, CASH: 2000 }, flags: ["coder"] },
    { id: "t_social", name: "自来熟", grade: 1, desc: "跟镇上谁聊天都能涨更多交情。颜值+2，快乐+2。", effect: { CHR: 2, SPR: 2 }, flags: ["social_pro"] },
    { id: "t_cat", name: "招猫体质", grade: 1, desc: "小区大橘天天粘着你。快乐+3。", effect: { SPR: 3 }, flags: ["cat_lover"] },
    { id: "t_optimist", name: "心特别大", grade: 1, desc: "天塌下来先睡一觉。快乐+4。", effect: { SPR: 4 } },
    { id: "t_early", name: "早起遛弯", grade: 1, desc: "作息极规律。体质+3。", effect: { STR: 3 } },
    { id: "t_book", name: "爱看闲书", grade: 0, desc: "什么杂书都翻过两页。智力+2。", effect: { INT: 2 } },
    { id: "t_voice", name: "嗓门好听", grade: 0, desc: "说话讨喜。颜值+2。", effect: { CHR: 2 } },
    { id: "t_piggy", name: "压岁钱归自己", grade: 0, desc: "攒了 ¥5,000 私房钱。", effect: { CASH: 5000 } },
    { id: "t_foodie", name: "干饭人", grade: 0, desc: "吃嘛嘛香。体质+1，快乐+1。", effect: { STR: 1, SPR: 1 } },
    { id: "t_poor", name: "穷人家的娃", grade: 0, desc: "开局穷但早熟。智力+2，体质+2。", effect: { INT: 2, STR: 2 } },
    { id: "t_night", name: "熬夜选手", grade: 0, desc: "半夜脑子最活。智力+3，体质-1。", effect: { INT: 3, STR: -1 } }
  ],

  /**
   * 12 处真实生活地点（分布在 2400 x 1650 四大片区，中间横穿清溪河）
   * 河流位于 y = 805 ~ 915，有两座石拱桥在 x = 580~700 和 x = 1660~1780
   */
  BUILDINGS: [
    // ---- 西北：老城生活区 ----
    {
      id: "home",
      name: "自家住处",
      sub: "睡觉过年 / 休息",
      district: "老城生活区",
      x: 130, y: 120, w: 200, h: 135,
      roof: "#b84a39", wall: "#f2e7d3", doorX: 230, doorY: 266,
      getMenu(s) {
        const h = window.TOWN_DATA.HOUSES.find((x) => x.id === s.house) || window.TOWN_DATA.HOUSES[0];
        return {
          speaker: `${h.name}`,
          role: "自家住处",
          text: `当前住在【${h.name}】${h.rent ? `（年租金 ¥${h.rent}）` : "（自有产权，免房租！）"}。今年还剩 ${s.energy} 点精力。`,
          options: [
            {
              label: "在家补觉回健康（耗1精力，健康+15，快乐+2）",
              disabled: s.energy <= 0,
              run: () => ({ text: "拉上窗帘美美睡了一觉，闹钟都没设，血条回满不少。", effect: { HP: 15, SPR: 2 }, energy: -1 })
            },
            {
              label: "洗洗睡，直接过完今年",
              run: () => ({ advanceYear: true })
            },
            { label: "再出门逛逛", close: true }
          ]
        };
      }
    },
    {
      id: "breakfast",
      name: "阿梅早点铺",
      sub: "吃早饭 / 兼职",
      district: "老城生活区",
      x: 410, y: 125, w: 185, h: 130,
      roof: "#c97b36", wall: "#f5ebd8", doorX: 502, doorY: 266,
      getMenu(s) {
        return {
          speaker: "阿梅早点铺",
          role: "老城烟火",
          text: "铁板上滋滋冒油，现摊的煎饼果子加双蛋香得人走不动道。",
          options: [
            {
              label: "买份煎饼装进背包（¥18，可随时吃或送人）",
              disabled: s.cash < 18,
              run: () => ({ text: "阿梅给你用牛皮纸仔细包好装进背包里了，趁热吃或者送熟人都行！", effect: { CASH: -18 }, giveItem: { id: "pancake", count: 1 } })
            },
            {
              label: "买杯冰美式装进背包（¥22，喝完立刻回1点精力！）",
              disabled: s.cash < 22,
              run: () => ({ text: "冰美式装进背包！精力不够时打开背包喝一口立竿见影。", effect: { CASH: -22 }, giveItem: { id: "coffee", count: 1 } })
            },
            {
              label: "顺手买根猫条/鲜花束（猫条¥30）",
              disabled: s.cash < 30,
              run: () => ({ text: "买了一根金枪鱼猫条放进背包，去逗逗大橘吧！", effect: { CASH: -30 }, giveItem: { id: "cat_treat", count: 1 } })
            },
            {
              label: "早高峰帮忙端盘子（耗1精力，赚 ¥220）",
              disabled: s.energy <= 0 || s.age < 12,
              run: () => ({ text: "忙活了一早上胳膊发酸，阿梅痛快结了 ¥220 现钱，还塞了俩肉包。", effect: { CASH: 220, STR: 1, HP: -4 }, energy: -1, skillXp: { work: 15 } })
            },
            { label: "闻闻味先走", close: true }
          ]
        };
      }
    },
    {
      id: "hospital",
      name: "社区卫生院",
      sub: "看病 / 体检",
      district: "老城生活区",
      x: 130, y: 455, w: 220, h: 145,
      roof: "#3a7d78", wall: "#f3f6f4", doorX: 240, doorY: 612,
      getMenu(s) {
        return {
          speaker: "社区卫生院",
          role: "医疗健康",
          text: `大厅飘着消毒水味。你当前健康值 ${s.hp}/100，体质 ${s.stats.STR}。苏医生提醒别等扛不住了才来。`,
          options: [
            {
              label: "挂号抓药调理（¥300，健康回满至100）",
              disabled: s.cash < 300 || s.hp >= 100,
              run: () => ({ text: "挂了两瓶水又开了副调理中药，走出医院觉得自己又能蹦跶了。", effect: { CASH: -300, HP: 100 } })
            },
            {
              label: "做个全面体检+理疗（¥800，耗1精力，体质+2，健康+30）",
              disabled: s.cash < 800 || s.energy <= 0,
              run: () => ({ text: "苏医生按着报告逐条给你调整了作息和饮食，身子骨硬朗不少。", effect: { CASH: -800, STR: 2, HP: 30 }, energy: -1 })
            },
            { label: "没病，溜了", close: true }
          ]
        };
      }
    },

    // ---- 东北：科教与商业中心 ----
    {
      id: "school",
      name: "清风书院",
      sub: "读书 / 考证",
      district: "科教商区",
      x: 920, y: 115, w: 240, h: 145,
      roof: "#365f7a", wall: "#eee7da", doorX: 1040, doorY: 272,
      getMenu(s) {
        return {
          speaker: "清风书院",
          role: s.age < 18 ? "镇中心学校" : "镇图书馆与考证中心",
          text: s.age < 18
            ? "教室里电风扇吱呀转着，黑板右上角写着距离期末考的天数。"
            : "馆里坐满考公考研和学编程的年轻人，氛围卷得让人坐不住。",
          options: [
            {
              label: "埋头啃书刷题（耗1精力，智力+2~3）",
              disabled: s.energy <= 0,
              run: () => {
                const crit = Math.random() < 0.25;
                return crit
                  ? { text: "今天状态炸裂，一口气啃透两本大部头，脑子通透极了！", effect: { INT: 3, SPR: 1, HP: -4 }, energy: -1 }
                  : { text: "老老实实学了一下午，笔记记了满满十页。", effect: { INT: 2, HP: -3 }, energy: -1 };
              }
            },
            {
              label: "花 ¥500 报职业技能/编程班（耗1精力，智力+3）",
              disabled: s.energy <= 0 || s.cash < 500,
              run: () => ({ text: "跟着老师实战练完一整套技能，简历瞬间厚实了不少！", effect: { CASH: -500, INT: 3, SPR: 1 }, energy: -1, addFlag: "certified" })
            },
            { label: "改天再学", close: true }
          ]
        };
      }
    },
    {
      id: "office",
      name: "高新创业园",
      sub: "上班 / 跑外卖 / 创业",
      district: "科教商区",
      x: 1380, y: 120, w: 255, h: 150,
      roof: "#4e5b6e", wall: "#e6e3dc", doorX: 1508, doorY: 282,
      getMenu(s) {
        if (s.age < 16) {
          return {
            speaker: "高新创业园",
            role: "商业办公",
            text: "前台姐姐笑着摆摆手：“小朋友满 16 岁再来实习打工吧，先好好读书！”",
            options: [{ label: "好嘞，长大再来", close: true }]
          };
        }
        const salary = Math.round(1600 + s.stats.INT * 280 + (s.has("certified") ? 1200 : 0) + (s.has("coder") ? 900 : 0));
        return {
          speaker: "高新创业园",
          role: "赚钱主战场",
          text: `写字楼门口停满外卖车，里面键盘敲得噼啪响。按你现在的智力(${s.stats.INT})，正经干一票能拿 ¥${salary.toLocaleString()}。`,
          options: [
            {
              label: `接项目/上班搬砖（耗1精力，赚 ¥${salary.toLocaleString()}，健康-8）`,
              disabled: s.energy <= 0,
              run: () => ({
                text: `连轴转把需求全交上去了，手机叮咚到账 ¥${salary.toLocaleString()}！就是颈椎嘎吱响。`,
                effect: { CASH: salary, INT: 1, HP: -8, SPR: -1 },
                energy: -1,
                setJob: s.stats.INT >= 14 ? "资深工程师" : "园区打工人"
              })
            },
            {
              label: "借电驴跑一天同城外卖（耗1精力，赚 ¥650，体质+1）",
              disabled: s.energy <= 0,
              run: () => ({
                text: "风里来雨里去跑了四十多单，爬楼梯练出铁腿，结算 ¥650，顾客还全给了好评。",
                effect: { CASH: 650, STR: 1, HP: -6 },
                energy: -1,
                setJob: "金牌骑手"
              })
            },
            {
              label: "投 ¥8,000 搞副业/创业（高风险高回报，耗1精力）",
              disabled: s.energy <= 0 || s.cash < 8000,
              run: (st) => {
                const winProb = Math.min(0.75, 0.25 + st.stats.INT * 0.025 + (st.has("lucky") ? 0.12 : 0));
                if (Math.random() < winProb) {
                  const profit = Math.round(22000 + st.stats.INT * 1800);
                  return {
                    text: `成了！你捣鼓的副业突然爆单，净赚 ¥${profit.toLocaleString()}，连隔壁老板都来打听！`,
                    effect: { CASH: profit, INT: 2, SPR: 4 },
                    energy: -1,
                    addFlag: "biz_win",
                    setJob: "小镇创业老板"
                  };
                }
                return {
                  text: "市场比想的冷清，¥8,000 投进去打了个水漂，不过摸清了避坑门道。",
                  effect: { CASH: -8000, INT: 2, SPR: -2 },
                  energy: -1
                };
              }
            },
            { label: "下班！不干了", close: true }
          ]
        };
      }
    },
    {
      id: "bank",
      name: "小镇证券所",
      sub: "实时炒股 / 理财",
      district: "科教商区",
      x: 1920, y: 130, w: 235, h: 145,
      roof: "#8f3229", wall: "#f0e8da", doorX: 2038, doorY: 286,
      getMenu(s) {
        return {
          speaker: "小镇证券营业部",
          role: "股票与金融",
          text: "大厅红绿电子屏闪烁不停，几个大叔正盯着 K 线图喝茶吹牛。",
          options: [
            {
              label: "打开实时行情大盘（买卖股票）",
              run: () => ({ openStockMarket: true })
            },
            {
              label: "打听今年市场小道消息（免费）",
              run: (st) => ({
                text: `大户室老股民压低声音说：“${st.marketHint || "最近行情震荡，别一把梭哈！"}”`
              })
            },
            { label: "先看看，不买", close: true }
          ]
        };
      }
    },
    {
      id: "realestate",
      name: "安居房产中介",
      sub: "看房 / 买房升级",
      district: "科教商区",
      x: 1920, y: 465, w: 225, h: 140,
      roof: "#2e6b4e", wall: "#eef2eb", doorX: 2032, doorY: 618,
      getMenu(s) {
        const opts = [];
        const apt = window.TOWN_DATA.HOUSES[1];
        const villa = window.TOWN_DATA.HOUSES[2];
        if (s.house === "rent") {
          opts.push({
            label: `全款买【${apt.name}】（¥${apt.price.toLocaleString()}，免房租，快乐+4）`,
            disabled: s.cash < apt.price,
            run: () => ({
              text: "红本本拿到手的那一刻，你终于在小镇真正扎下了根！以后再也不用交房租了！",
              effect: { CASH: -apt.price, SPR: 5, CHR: 2 },
              setHouse: "apt",
              addFlag: "bought_house"
            })
          });
        }
        if (s.house !== "villa") {
          opts.push({
            label: `全款买【${villa.name}】（¥${villa.price.toLocaleString()}，推窗见河！）`,
            disabled: s.cash < villa.price,
            run: () => ({
              text: "搬进了滨河景观大平层！整个老街的邻居都跑来参观温居，倍儿有面子！",
              effect: { CASH: -villa.price, SPR: 8, CHR: 4 },
              setHouse: "villa",
              addFlag: "bought_villa"
            })
          });
        }
        opts.push({ label: "先看看户型，攒够钱再来", close: true });
        return {
          speaker: "安居房产中介",
          role: "置业安家",
          text: `橱窗贴满红底黄字房源单。你手头现金 ¥${s.cash.toLocaleString()}。张姐热情迎上来：“买套自己的房，住着多踏实！”`,
          options: opts
        };
      }
    },

    // ---- 河畔中南：公园、钓鱼台、体育馆 ----
    {
      id: "fishing",
      name: "清溪钓鱼台",
      sub: "真实钓鱼小游戏",
      district: "清溪河畔",
      x: 990, y: 690, w: 190, h: 100,
      isDock: true,
      doorX: 1085, doorY: 745,
      getMenu(s) {
        return {
          speaker: "清溪钓鱼台",
          role: "河畔休闲",
          text: "木栈道伸进碧绿的清溪河，水下隐约有大鱼吐泡泡！王大爷说钓上金锦鲤能卖一千八。",
          options: [
            {
              label: "甩一竿！（开始钓鱼小游戏，耗1精力）",
              disabled: s.energy <= 0,
              run: () => ({ openFishing: true })
            },
            { label: "坐河边发会儿呆", close: true }
          ]
        };
      }
    },
    {
      id: "gym",
      name: "全民体育馆",
      sub: "撸铁 / 篮球赛",
      district: "清溪河畔",
      x: 920, y: 1050, w: 230, h: 145,
      roof: "#346894", wall: "#e8eef2", doorX: 1035, doorY: 1206,
      getMenu(s) {
        return {
          speaker: "全民体育馆",
          role: "运动健身",
          text: "馆里篮球撞地声咚咚响，跑步机和杠铃区热火朝天。",
          options: [
            {
              label: "器械撸铁+慢跑（¥50，耗1精力，体质+2，健康+10）",
              disabled: s.energy <= 0 || s.cash < 50,
              run: () => ({ text: "练到背心湿透，照照镜子感觉肩宽了不少，精气神爆棚！", effect: { CASH: -50, STR: 2, CHR: 1, HP: 10, SPR: 2 }, energy: -1 })
            },
            {
              label: "报名街头3v3篮球赛（耗1精力，赢了拿 ¥800 奖金）",
              disabled: s.energy <= 0 || s.age < 12,
              run: (st) => {
                if (st.stats.STR >= 9 || Math.random() < 0.4) {
                  return { text: "最后一秒绝杀三分！全场欢呼，你扛着 ¥800 奖金请队友喝了一箱汽水！", effect: { CASH: 800, STR: 2, CHR: 2, SPR: 4 }, energy: -1 };
                }
                return { text: "惜败两分止步半决赛，虽然没拿奖金，但打得酣畅淋漓。", effect: { STR: 1, SPR: 2, HP: -4 }, energy: -1 };
              }
            },
            { label: "改天再来练", close: true }
          ]
        };
      }
    },

    // ---- 南城：夜市、车行、网吧、旧货铺 ----
    {
      id: "market",
      name: "南门大排档",
      sub: "烧烤 / 刮刮乐",
      district: "南城烟火街",
      x: 180, y: 1080, w: 230, h: 145,
      roof: "#c45b28", wall: "#f0e1cb", doorX: 295, doorY: 1238,
      getMenu(s) {
        return {
          speaker: "南门大排档",
          role: "夜市江湖",
          text: "红灯笼一串串亮起来，炭火滋滋作响，旁边桌正划拳拼啤酒。",
          options: [
            {
              label: "整一顿大烧烤（¥120，耗1精力，快乐+4，健康+6）",
              disabled: s.energy <= 0 || s.cash < 120,
              run: () => ({ text: "十串羊肉配冰啤酒，一口下去什么烦心事都烟消云散。", effect: { CASH: -120, SPR: 4, HP: 6 }, energy: -1 })
            },
            {
              label: "买张 ¥50 顶呱刮搏手气（耗1精力）",
              disabled: s.energy <= 0 || s.cash < 50,
              run: (st) => {
                const r = Math.random() - (st.has("lucky") ? 0.14 : 0);
                if (r < 0.1) return { text: "中特等奖了！！阿强手抖着扫码给你转了 ¥20,000，整条夜市全围过来看！", effect: { CASH: 19950, SPR: 6 }, energy: -1, addFlag: "lottery_jackpot" };
                if (r < 0.42) return { text: "刮出个 ¥300 小奖，今晚烤串老板请客！", effect: { CASH: 250, SPR: 2 }, energy: -1 };
                return { text: "谢谢惠顾。阿强递来根牙签：“就当给公益事业做贡献了。”", effect: { CASH: -50, SPR: -1 }, energy: -1 };
              }
            },
            {
              label: "买一束鲜花装进背包（¥120，送人好感大涨）",
              disabled: s.cash < 120,
              run: () => ({ text: "挑了一束开得正旺的鲜花束放进背包，送给在乎的人吧！", effect: { CASH: -120 }, giveItem: { id: "bouquet", count: 1 } })
            },
            { label: "逛逛就走", close: true }
          ]
        };
      }
    },
    {
      id: "dealer",
      name: "飞驰车行",
      sub: "买车提速（地图实装）",
      district: "南城烟火街",
      x: 1380, y: 1080, w: 235, h: 145,
      roof: "#a34031", wall: "#ebe5dc", doorX: 1498, doorY: 1238,
      getMenu(s) {
        const opts = [];
        const curIdx = window.TOWN_DATA.VEHICLES.findIndex((v) => v.id === s.vehicle);
        window.TOWN_DATA.VEHICLES.slice(1).forEach((v, idx) => {
          const vIndex = idx + 1;
          if (vIndex > curIdx) {
            opts.push({
              label: `买【${v.name}】（¥${v.price.toLocaleString()}，${v.desc}）`,
              disabled: s.cash < v.price,
              run: () => ({
                text: `喜提【${v.name}】！快出门试试，地图上直接骑/开着走，速度快了一大截！`,
                effect: { CASH: -v.price, SPR: 4, CHR: v.chrBonus || 1 },
                setVehicle: v.id
              })
            });
          }
        });
        opts.push({ label: "看看不买，省点油钱", close: true });
        return {
          speaker: "飞驰车行",
          role: "交通工具",
          text: `买了车以后你直接在小镇地图上骑/开着兜风，逛街效率翻倍！你当前现金 ¥${s.cash.toLocaleString()}。`,
          options: opts
        };
      }
    },
    {
      id: "curio",
      name: "老街旧货铺",
      sub: "淘古董 / 买网吧/奇遇",
      district: "南城烟火街",
      x: 1920, y: 1080, w: 220, h: 140,
      roof: "#4f4a5c", wall: "#e3dccd", doorX: 2030, doorY: 1232,
      getMenu(s) {
        return {
          speaker: "老街旧货铺",
          role: "江湖奇遇",
          text: "货架上摆着旧怀表、泛黄线装书和不知道哪个年代的瓷罐，灰尘在光柱里飘。",
          options: [
            {
              label: "花 ¥400 盲淘一件老货（耗1精力）",
              disabled: s.energy <= 0 || s.cash < 400,
              run: (st) => {
                const r = Math.random();
                if (r < 0.22 && !st.has("mystery_box")) {
                  return { text: "翻出一个冰凉沉手的【神秘小盒子】，莫先生说千万留着，活到100岁自有天机。", effect: { CASH: -400, SPR: 3 }, energy: -1, addFlag: "mystery_box" };
                }
                if (r < 0.5) {
                  return { text: "捡漏到一套真品青花小盏，出门就被古玩贩子加价 ¥4,500 收走了！", effect: { CASH: 4100, INT: 1, SPR: 3 }, energy: -1 };
                }
                if (r < 0.78) {
                  return { text: "翻出一本缺角吐纳古册，照着练了两回居然浑身暖洋洋的！", effect: { CASH: -400, STR: 3, INT: 2 }, energy: -1, addFlag: "cultivating" };
                }
                return { text: "买了个底款写着“大明微波炉专用”的假瓷碗，交了 ¥400 智商税。", effect: { CASH: -400, INT: 1, SPR: -1 }, energy: -1 };
              }
            },
            { label: "随便转转", close: true }
          ]
        };
      }
    }
  ],

  /**
   * 12 位活跃在四大片区的 NPC 小人
   */
  NPCS: [
    {
      id: "npc_deer", name: "林小鹿", role: "发小",
      shirt: "#d46a6a", hair: "#3b2a22", skin: "#f4cfb4",
      homeX: 660, homeY: 380, patrolR: 150,
      barks: ["去河边吹风吗？", "阿梅家煎饼好香", "待会儿一起逛街", "你走那么快干嘛"],
      buildDialogue(s, npc) {
        const aff = s.getAffinity(npc.id);
        const chatted = s.chattedThisYear.has(npc.id);
        let greeting = "嘿，大老远就认出你了！今天打算去哪个片区转悠？";
        if (aff >= 80 && !s.has("married") && s.age >= 22) {
          greeting = "咱俩在小镇里一起长大这么多年……要不别折腾相亲了，咱俩去领证过日子得了？";
        } else if (s.has("married_deer")) {
          greeting = "回来了？晚上炖排骨还是去南门吃烧烤？听你的。";
        } else if (aff >= 50) {
          greeting = "刚路过早点铺给你带了杯热豆浆，快趁热喝！";
        }

        const options = [];
        if (aff >= 80 && !s.has("married") && s.age >= 22) {
          options.push({
            label: "好啊，咱俩去扯证！（结婚）",
            run: () => ({
              text: "林小鹿耳朵一下红透了，笑着锤了你一拳：“不许反悔！”你们在小镇办了场热热闹闹的喜宴，街坊随礼 ¥20,000！",
              effect: { CASH: 20000, SPR: 8, CHR: 2 },
              affinity: 20,
              addFlags: ["married", "married_deer"]
            })
          });
        }
        options.push({
          label: chatted ? "再瞎聊几句" : "顺路陪她走一段聊聊天",
          run: () => chatted
            ? { text: "你们靠在河边石栏杆上又唠了十分钟，风吹得挺舒服。" }
            : { text: "俩人一路互相吐槽镇上的八卦，笑得前仰后合，交情又深了一截。", effect: { SPR: 2, CHR: 1 }, affinity: 16 }
        });
        options.push({
          label: "请喝奶茶吃甜点（¥60，大幅涨交情）",
          disabled: s.cash < 60,
          run: () => ({ text: "林小鹿眼睛弯成月牙：“今天怎么突然这么会来事！”", effect: { CASH: -60, SPR: 2 }, affinity: 22 })
        });
        options.push({ label: "回见", close: true });
        return { speaker: npc.name, role: s.has("married_deer") ? "老伴" : npc.role, affinity: aff, text: greeting, options };
      }
    },
    {
      id: "npc_mei", name: "阿梅", role: "早点铺老板娘",
      shirt: "#d49a4a", hair: "#2b221e", skin: "#f2ccb0",
      homeX: 520, homeY: 315, patrolR: 85,
      barks: ["热乎煎饼果子咯！", "加脆饼还是加油条？", "今天鸡蛋涨价啦", "趁热吃别凉了"],
      buildDialogue(s, npc) {
        const aff = s.getAffinity(npc.id);
        const chatted = s.chattedThisYear.has(npc.id);
        return {
          speaker: npc.name, role: npc.role, affinity: aff,
          text: aff >= 40 ? "老主顾来了！今天锅里刚出炉的茶叶蛋，送你一个尝尝！" : "早啊！干啥都要先吃饱饭，饿着肚子哪有力气折腾？",
          options: [
            {
              label: "夸阿梅手艺全镇第一",
              run: () => chatted
                ? { text: "阿梅笑得合不拢嘴，忙着给下位客人摊饼去了。" }
                : { text: "阿梅乐得直拍大腿，硬往你兜里塞了俩茶叶蛋（健康+8）！", effect: { HP: 8, SPR: 2 }, affinity: 16 }
            },
            { label: "阿梅忙着，我先逛去", close: true }
          ]
        };
      }
    },
    {
      id: "npc_doctor", name: "苏医生", role: "社区值班大夫",
      shirt: "#eaf2f0", hair: "#2c3438", skin: "#f4d4be",
      homeX: 330, homeY: 645, patrolR: 95,
      barks: ["多喝热水少熬夜", "体检别老拖着", "血压又高了吧？", "刚下夜班透口气"],
      buildDialogue(s, npc) {
        const aff = s.getAffinity(npc.id);
        const chatted = s.chattedThisYear.has(npc.id);
        return {
          speaker: npc.name, role: npc.role, affinity: aff,
          text: s.hp < 60 ? "你脸色怎么这么差？赶紧多休息或者进卫生院调理一下！" : "难得出来晒太阳，平时工作再忙也要盯紧自己的健康条。",
          options: [
            {
              label: "向苏医生请教养生窍门",
              run: () => chatted
                ? { text: "苏医生嘱咐你早点睡，别躺床上刷手机。" }
                : { text: "苏医生教了你一套肩颈放松操，做完浑身轻松（健康+10，体质+1）。", effect: { HP: 10, STR: 1 }, affinity: 16 }
            },
            { label: "谢谢苏医生，回见", close: true }
          ]
        };
      }
    },
    {
      id: "npc_teacher", name: "陈老师", role: "毒舌教书匠",
      shirt: "#3c5266", hair: "#2b2b2b", skin: "#f0cbb0",
      homeX: 1060, homeY: 330, patrolR: 110,
      barks: ["又考这点分？", "多看书少刷屏", "这道题讲八遍了", "过来背首诗"],
      buildDialogue(s, npc) {
        const aff = s.getAffinity(npc.id);
        const chatted = s.chattedThisYear.has(npc.id);
        const quizzes = [
          { q: "1、1、2、3、5、8 下一个数是多少？", a: "13", wrong: "12" },
          { q: "《出师表》是谁写的？", a: "诸葛亮", wrong: "司马迁" },
          { q: "一年有多少个节气？", a: "24个", wrong: "18个" },
          { q: "股票买低卖高叫盈利，那高买低卖叫啥？", a: "当韭菜", wrong: "价值投资" }
        ];
        const q = quizzes[(s.age + aff) % quizzes.length];
        if (chatted) {
          return { speaker: npc.name, role: npc.role, affinity: aff, text: "今年已经考过你了，别老在书院门口晃，自己进去看书！", options: [{ label: "溜了溜了", close: true }] };
        }
        return {
          speaker: npc.name, role: npc.role, affinity: aff,
          text: `站住！顺路随堂抽查：${q.q}`,
          options: [
            { label: `答：${q.a}`, run: () => ({ text: "陈老师难得点头赞许：“脑瓜子挺灵光，没白教。”", effect: { INT: 2, SPR: 1 }, affinity: 18 }) },
            { label: `蒙：${q.wrong}`, run: () => ({ text: "陈老师扶额：“回去把书再翻两遍！”", effect: { INT: 1, SPR: -1 }, affinity: 8 }) },
            { label: "装没听见开溜", close: true }
          ]
        };
      }
    },
    {
      id: "npc_coder", name: "阿哲", role: "996程序员",
      shirt: "#3c7a6b", hair: "#242220", skin: "#f2d2bc",
      homeX: 1520, homeY: 360, patrolR: 130,
      barks: ["本地明明能跑啊", "谁又改接口了？", "喝口冰美式续命", "下周肯定不加班"],
      buildDialogue(s, npc) {
        const aff = s.getAffinity(npc.id);
        const chatted = s.chattedThisYear.has(npc.id);
        const opts = [
          {
            label: "聊两句代码顺手帮他查个 Bug",
            run: () => chatted
              ? { text: "阿哲又低头盯着手机告警发呆去了。" }
              : { text: "你一眼瞅出他数组越界，阿哲激动地给你转了 ¥500 奶茶钱！", effect: { CASH: 500, INT: 2 }, affinity: 18 }
          }
        ];
        if (aff >= 55 && !s.has("tech_unicorn") && s.age >= 18) {
          opts.push({
            label: "跟阿哲合伙把秘密项目上线！（发大财机会）",
            run: (st) => (st.stats.INT >= 12 || st.has("coder"))
              ? { text: "产品一炮而红被大厂高价收购！你分红到手 ¥350,000，直接起飞！", effect: { CASH: 350000, INT: 3, SPR: 6 }, affinity: 25, addFlags: ["tech_unicorn"] }
              : { text: "小赚了一波外快 ¥18,000，阿哲说等你再练练手咱再干票大的。", effect: { CASH: 18000, INT: 2, SPR: 2 }, affinity: 15 }
          });
        }
        opts.push({ label: "少熬夜，先走了", close: true });
        return {
          speaker: npc.name, role: npc.role, affinity: aff,
          text: aff >= 55 ? "兄弟/姐妹，我手里有个压箱底的好产品，要不要咱俩合伙干一票？" : "刚修完线上故障出来喘口气，头发又少了几根……",
          options: opts
        };
      }
    },
    {
      id: "npc_agent", name: "张姐", role: "消息灵通房产中介",
      shirt: "#496989", hair: "#3d281f", skin: "#f3ceb5",
      homeX: 1960, homeY: 660, patrolR: 110,
      barks: ["滨河大平层降价啦！", "地段地段还是地段", "早买早享受", "有内幕消息哦"],
      buildDialogue(s, npc) {
        const aff = s.getAffinity(npc.id);
        const chatted = s.chattedThisYear.has(npc.id);
        return {
          speaker: npc.name, role: npc.role, affinity: aff,
          text: "小帅哥/小美女看房不？不买也没关系，张姐啥消息都知道！",
          options: [
            {
              label: "打听股市和房价内幕",
              run: () => chatted
                ? { text: `张姐冲你挤挤眼：“记住我刚说的，${s.marketHint || "低买高卖准没错"}！”` }
                : { text: `张姐压低声音：“偷偷告诉你，${s.marketHint || "最近股市有大动静"}，快去证券所瞅瞅！”`, effect: { INT: 1 }, affinity: 16 }
            },
            { label: "谢了张姐，我再攒攒钱", close: true }
          ]
        };
      }
    },
    {
      id: "npc_rider", name: "小李", role: "闪电外卖骑手",
      shirt: "#e6a82e", hair: "#26221e", skin: "#e6be9a",
      homeX: 1260, homeY: 640, patrolR: 260,
      barks: ["让让让让，快超时啦！", "南门大排档单子真多", "电驴充满电就是爽", "全镇哪条路我都熟"],
      buildDialogue(s, npc) {
        const aff = s.getAffinity(npc.id);
        const chatted = s.chattedThisYear.has(npc.id);
        return {
          speaker: npc.name, role: npc.role, affinity: aff,
          text: "呼——刚抢了五单顺路单！你在镇上光靠走累不累？攒点钱去南城飞驰车行买辆小电驴，爽翻天！",
          options: [
            {
              label: "帮小李扶一下歪掉的餐箱",
              run: () => chatted
                ? { text: "小李朝你挥挥手：“走了哈，下单记得给五星好评！”" }
                : { text: "小李特仗义，递给你一瓶冰红茶，还教你几条抄近路绝招（快乐+2，体质+1）。", effect: { SPR: 2, STR: 1 }, affinity: 18 }
            },
            { label: "路上小心，慢点骑！", close: true }
          ]
        };
      }
    },
    {
      id: "npc_wang", name: "王大爷", role: "河边钓王/太极高手",
      shirt: "#e6dec8", hair: "#d9d9d9", skin: "#e6be9e",
      homeX: 930, homeY: 740, patrolR: 120,
      barks: ["这鱼精着呢", "沉住气，别急着拉竿", "年轻人身板太脆", "早起打套拳"],
      buildDialogue(s, npc) {
        const aff = s.getAffinity(npc.id);
        const chatted = s.chattedThisYear.has(npc.id);
        const opts = [
          {
            label: "讨教钓鱼和下棋窍门",
            run: () => chatted
              ? { text: "王大爷摇着蒲扇：“钓鱼讲究耐心，去旁边钓鱼台自己试试！”" }
              : { text: "王大爷给你传授了看浮漂的绝活，顺手夸你悟性不错。", effect: { INT: 2, SPR: 1 }, affinity: 16 }
          },
          {
            label: "跟着大爷练两招太极吐纳",
            run: () => {
              if (chatted) return { text: "大爷说今天练够了，明天再来。" };
              if (aff >= 50 && !s.has("golden_core") && s.stats.STR >= 10) {
                return { text: "王大爷收起笑脸往你背心一拍——你浑身热流涌动，居然练出了传说中的内劲！", effect: { STR: 5, INT: 2, HP: 30 }, affinity: 20, addFlags: ["cultivating", "golden_core"] };
              }
              return { text: "练完一套拳浑身微汗，腰不酸了腿不疼了。", effect: { STR: 2, HP: 8 }, affinity: 14 };
            }
          },
          { label: "大爷慢慢钓，我走啦", close: true }
        ];
        return {
          speaker: npc.name, role: npc.role, affinity: aff,
          text: s.has("dao_root") || s.has("cultivating") ? "哟，你身上有股子清气啊，常来河边找老头子练练。" : "坐河边看一天水，比刷一天手机强多咯。",
          options: opts
        };
      }
    },
    {
      id: "npc_cat", name: "大橘", role: "全镇猫王",
      isCat: true, shirt: "#de8a38", hair: "#de8a38", skin: "#f7d49c",
      homeX: 740, homeY: 1080, patrolR: 260,
      barks: ["喵~", "喵？（鱼呢？）", "呼噜呼噜…", "盯——"],
      buildDialogue(s, npc) {
        const aff = s.getAffinity(npc.id);
        const chatted = s.chattedThisYear.has(npc.id);
        const opts = [
          {
            label: "蹲下来rua猫肚皮",
            run: () => chatted
              ? { text: "大橘高冷地甩了甩尾巴，翻身继续晒太阳。" }
              : { text: "大橘发出拖拉机似的呼噜声，一天的疲劳全没了。", effect: { SPR: 3, HP: 4 }, affinity: 16 }
          },
          {
            label: "买根 ¥30 猫条喂它",
            disabled: s.cash < 30,
            run: () => {
              if (aff >= 50 && Math.random() < 0.5) {
                return { text: "大橘吃完猫条，转头从草丛叼来一条金链子/红包 ¥888 拍你脚边！不愧是招财猫！", effect: { CASH: 858, SPR: 4 }, affinity: 22 };
              }
              return { text: "大橘三口炫完猫条，赏脸用脑袋顶了顶你的裤脚。", effect: { CASH: -30, SPR: 3 }, affinity: 22 };
            }
          },
          { label: "猫王再见", close: true }
        ];
        return {
          speaker: npc.name, role: npc.role, affinity: aff,
          text: aff >= 50 ? "大橘迈着六亲不认的步子走来，直接往你鞋背上一躺。" : "大橘眯眼看着你，仿佛在问：带鱼了没有？",
          options: opts
        };
      }
    },
    {
      id: "npc_zhou", name: "老周", role: "人字拖房东大佬",
      shirt: "#4f6d7a", hair: "#4a4a4a", skin: "#ecc3a5",
      homeX: 520, homeY: 1180, patrolR: 130,
      barks: ["收租真累啊", "别把鸡蛋放一个篮子", "老板来两瓶冰啤", "年轻人胆子要大"],
      buildDialogue(s, npc) {
        const aff = s.getAffinity(npc.id);
        const chatted = s.chattedThisYear.has(npc.id);
        const opts = [
          {
            label: "陪老周撸串聊生意经",
            run: () => chatted
              ? { text: "老周剔着牙：“该教的都教了，自己去证券所和创业园练手吧。”" }
              : { text: "老周三言两语点透了投资门道，顺手帮你结了桌上的茶钱。", effect: { INT: 2, SPR: 2 }, affinity: 16 }
          }
        ];
        if (aff >= 60 && !s.has("zhou_invest") && s.age >= 18) {
          opts.push({
            label: "找老周借力投个大项目",
            run: () => ({
              text: "老周直接微信转你 ¥60,000 启动金：“看你小子靠谱，赚了算你的，赔了请我喝顿酒！”",
              effect: { CASH: 60000, SPR: 4 },
              affinity: 15,
              addFlags: ["zhou_invest"]
            })
          });
        }
        opts.push({ label: "周叔慢喝，我先走啦", close: true });
        return {
          speaker: npc.name, role: npc.role, affinity: aff,
          text: aff >= 60 ? "来了？坐！我看你这股子冲劲像我年轻时候，缺本钱跟周叔说！" : "穿着背心人字拖吃大排档才叫人生。你平时炒股不？",
          options: opts
        };
      }
    },
    {
      id: "npc_qiang", name: "阿强", role: "大排档老板",
      shirt: "#c75d38", hair: "#2b241d", skin: "#e8be9c",
      homeX: 310, homeY: 1290, patrolR: 95,
      barks: ["滋滋冒油羊肉串！", "刮刮乐刚到新货！", "老周又吹牛呢", "微辣还是中辣？"],
      buildDialogue(s, npc) {
        const aff = s.getAffinity(npc.id);
        const chatted = s.chattedThisYear.has(npc.id);
        const tips = [
          "河边钓鱼台那儿，手稳的话能钓到值一千八的金锦鲤！",
          "攒够六百块赶紧去东边车行买辆自行车，这镇子大，光靠走脚底板起泡！",
          "证券所每年都会变盘，多找房产张姐或证券所大叔打听消息再买，稳赚！",
          "老城卫生院平时别嫌远，健康值掉太低容易生大病花冤枉钱。"
        ];
        return {
          speaker: npc.name, role: npc.role, affinity: aff,
          text: "来啦老铁！咱这不光串儿香，全镇的小道消息都从我这过！",
          options: [
            {
              label: "听阿强唠一条实用攻略",
              run: () => {
                const t = tips[(s.age + aff) % tips.length];
                return chatted ? { text: `阿强边撒孜然边喊：“${t}”` } : { text: `阿强递来串烤面筋：“${t}”`, effect: { SPR: 2 }, affinity: 14 };
              }
            },
            { label: "谢了老板！", close: true }
          ]
        };
      }
    },
    {
      id: "npc_mo", name: "莫先生", role: "古董铺掌柜",
      shirt: "#584f69", hair: "#8f8b84", skin: "#ebd0b9",
      homeX: 2020, homeY: 1280, patrolR: 95,
      barks: ["有缘自会相逢", "老物件最懂人心", "莫急，慢慢看", "百岁并非虚言"],
      buildDialogue(s, npc) {
        const aff = s.getAffinity(npc.id);
        const chatted = s.chattedThisYear.has(npc.id);
        return {
          speaker: npc.name, role: npc.role, affinity: aff,
          text: s.has("mystery_box") ? "那只小盒子还在你身上吧？养好身板，活过百岁自然见分晓。" : "这世间万物皆有定数，客官今天气色倒是不俗。",
          options: [
            {
              label: "请莫先生给句忠告",
              run: () => chatted
                ? { text: "莫先生笑而不语，低头继续擦拭手里的铜镜。" }
                : { text: "莫先生捋须道：“常去河边走动，善待街坊与猫狗，福报自在后头。”", effect: { INT: 1, SPR: 2 }, affinity: 16 }
            },
            { label: "告辞", close: true }
          ]
        };
      }
    }
  ],

  /**
   * 街头走路时随机触发的真实生活奇遇
   */
  STREET_ENCOUNTERS: [
    {
      id: "enc_wallet",
      title: "路边捡到鼓鼓的钱包",
      text: "你走路踢到一个黑皮钱包，里面有 ¥1,200 现金和一张老人的社保卡。",
      options: [
        {
          label: "原地等失主归还",
          run: () => ({ text: "十分钟后大爷急匆匆跑回来，非要塞给你 ¥200 谢礼，还夸你人品顶呱呱！", effect: { CASH: 200, CHR: 2, SPR: 3 } })
        },
        {
          label: "悄悄揣兜里溜走",
          run: () => ({ text: "兜里多了 ¥1,200，但这一天老觉得背后有人盯着你，心里有点发虚。", effect: { CASH: 1200, SPR: -2, CHR: -1 } })
        }
      ]
    },
    {
      id: "enc_street_interview",
      title: "撞上街头采访",
      text: "一个举着麦克风的短视频博主拦住你：“帅哥/美女，给现在的年轻人一句忠告吧！”",
      options: [
        {
          label: "淡定说一句：“少内耗，多搞钱，早点睡。”",
          run: () => ({ text: "视频发出去意外点赞破十万，你在镇上小火了一把，还有商家塞给你 ¥800 推广费！", effect: { CASH: 800, CHR: 3, SPR: 3 } })
        },
        {
          label: "社恐发作，摆摆手赶紧溜",
          run: () => ({ text: "你飞快溜出镜头，松了一口气，还是安静逛街舒服。", effect: { SPR: 1 } })
        }
      ]
    },
    {
      id: "enc_jade",
      title: "巷口大叔低价推销“祖传玉佩”",
      text: "一个神秘大叔凑过来压低声音：“急用钱，祖传老玉 ¥300 卖你，保真！”",
      options: [
        {
          label: "花 ¥300 赌一把眼光",
          disabled: (s) => s.cash < 300,
          run: (s) => (s.stats.INT >= 12 || Math.random() < 0.28)
            ? { text: "拿去古董铺一验，居然真是清代老翡翠，转手卖了 ¥3,800！", effect: { CASH: 3500, SPR: 4 } }
            : { text: "拿阳光底下一照，里头居然还有气泡……玻璃做的，纯交学费。", effect: { CASH: -300, INT: 1, SPR: -1 } }
        },
        {
          label: "“大叔我比你还穷”，直接婉拒",
          run: () => ({ text: "大叔叹了口气收起玉佩走了，你成功保住钱包。", effect: { INT: 1 } })
        }
      ]
    },
    {
      id: "enc_rain_umbrella",
      title: "路上突然下起太阳雨",
      text: "天边飘来一块乌云，豆大的雨点哗啦啦砸下来，街边小摊正卖 ¥25 的透明伞。",
      options: [
        {
          label: "买把伞慢慢走（¥25）",
          disabled: (s) => s.cash < 25,
          run: () => ({ text: "撑着透明伞听着雨声踩过石板路，莫名有点浪漫。", effect: { CASH: -25, SPR: 2 } })
        },
        {
          label: "一路狂奔淋雨回家",
          run: () => ({ text: "跑得像只落汤鸡，回家赶紧喝了碗姜汤，体质莫名抗造了点但有点着凉。", effect: { STR: 1, HP: -8 } })
        }
      ]
    }
  ],

  ANNUAL_EVENTS: [
    {
      id: "ev_gaokao", minAge: 18, maxAge: 18, once: true,
      text: (s) => s.stats.INT >= 11
        ? "18岁高考放榜考出全镇前列！亲戚凑了 ¥8,000 升学红包！"
        : "18岁成年啦！告别了每天写不完的卷子，正式踏入社会。",
      effect: (s) => s.stats.INT >= 11 ? { CASH: 8000, INT: 2, SPR: 3 } : { CASH: 1000, SPR: 2 }
    },
    {
      id: "ev_retire", minAge: 60, maxAge: 60, once: true,
      text: () => "60岁光荣退休！以后每年稳领 ¥12,000 退休金，可以天天河边钓鱼逛夜市了！",
      effect: { CASH: 12000, SPR: 4 },
      addFlags: ["retired"]
    },
    {
      id: "ev_box_100", minAge: 100, maxAge: 100, once: true,
      cond: (s) => s.has("mystery_box"),
      text: () => "百岁大寿那天，床底的【神秘小盒子】啪地弹开了——暖光裹身，你重焕青春，健康回满！",
      effect: { CHR: 6, INT: 6, STR: 8, HP: 100, SPR: 10 },
      addFlags: ["opened_box"]
    },
    {
      id: "ev_ascend", minAge: 78, maxAge: 118, once: true,
      cond: (s) => s.has("golden_core") && s.stats.STR >= 16 && s.stats.INT >= 14,
      text: () => "你在清溪河畔晨练时雷云翻涌，你挥袖散去天劫，当着全镇熟人的面踏云飞升！",
      effect: { STR: 8, INT: 8, SPR: 10 },
      addFlags: ["ascended"],
      death: true
    },
    {
      id: "ev_aging", minAge: 64, maxAge: 120,
      cond: (s) => !s.has("golden_core") && !s.has("opened_box") && Math.random() < 0.45,
      text: () => "又老了一岁，精力大不如前，但看着清溪河水静静流淌觉得很知足。",
      effect: { STR: -2, HP: -10 }
    },
    {
      id: "ev_normal_year", minAge: 7, maxAge: 120,
      text: () => "新的一年到了，早点铺冒着白气，小镇又开始了热热闹闹的一天。",
      effect: { SPR: 1 }
    }
  ]
};
