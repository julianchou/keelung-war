import { AmmoDefinition, AmmoUpgradeId, SouvenirStore, VoucherTier } from '../types/game';

/** 基隆十大伴手禮實體門市完整資料（含真實地址與座標，可直接於地圖標註與實體店核銷） */
export const SOUVENIR_STORES: SouvenirStore[] = [
  {
    id: 'store_lianzhen',
    rank: 1,
    name: '連珍糕餅店',
    shortName: '連珍糕餅',
    brandTag: '百年芋泥球名店',
    district: '仁愛區',
    address: '基隆市仁愛區愛二路42號',
    coords: [25.1288, 121.7437],
    hours: '08:00 – 21:00',
    phone: '(02) 2422-3676',
    signatureItems: ['招牌芋泥球', '芋泥雪露', '傳統咖哩酥'],
    story: '創立於 1912 年的基隆百年老字號糕餅舖，以綿密香濃、吃得到真實芋頭顆粒的「芋泥球」聞名全臺，為基隆十大伴手禮最具代表性的必買名店。',
    emoji: '🟣',
    accentColor: '#a855f7',
    nodeId: 'node_store_lianzhen',
  },
  {
    id: 'store_leeku',
    rank: 2,
    name: '李鵠餅店',
    shortName: '李鵠餅店',
    brandTag: '清光緒百年老餅舖',
    district: '仁愛區',
    address: '基隆市仁愛區仁三路90號',
    coords: [25.1277, 121.7438],
    hours: '09:00 – 21:30',
    phone: '(02) 2422-3007',
    signatureItems: ['經典鳳梨酥', '綠豆沙餅', '咖哩酥', '蛋黃酥'],
    story: '始於清光緒八年（1882 年），與基隆清代砲台同時代見證港都百餘年風華。酥皮香鬆、內餡古早味的鳳梨酥與咖哩酥深受基隆人與觀光客喜愛。',
    emoji: '🍍',
    accentColor: '#f59e0b',
    nodeId: 'node_store_leeku',
  },
  {
    id: 'store_quanli',
    rank: 3,
    name: '泉利米香',
    shortName: '泉利米香',
    brandTag: '創意海味手作米香',
    district: '中正區',
    address: '基隆市中正區信二路214號',
    coords: [25.1313, 121.7517],
    hours: '09:30 – 20:30',
    phone: '(02) 2423-1698',
    signatureItems: ['海藻米香', '櫻花蝦米香', '黑糖堅果米香'],
    story: '榮獲多次基隆十大伴手禮殊榮！將傳統「爆米香」融入基隆海藻、櫻花蝦、紅麴等在地海味食材，冰過更好吃，就在中正公園與二沙灣砲台山腳下。',
    emoji: '🌾',
    accentColor: '#10b981',
    nodeId: 'node_store_quanli',
  },
  {
    id: 'store_zhenweixiang',
    rank: 4,
    name: '珍味香餅家',
    shortName: '珍味香餅家',
    brandTag: '冠軍帝王酥名舖',
    district: '仁愛區',
    address: '基隆市仁愛區仁三路57號',
    coords: [25.1283, 121.7447],
    hours: '09:30 – 21:30',
    phone: '(02) 2423-3755',
    signatureItems: ['冠軍帝王酥', '手工傳統喜餅', '烏豆沙蛋黃酥'],
    story: '緊鄰基隆廟口夜市的人氣餅家，招牌「帝王酥」融合夏威夷豆、麻糬、奶酥與紅豆沙五層豐厚口感，屢奪伴手禮大獎。',
    emoji: '👑',
    accentColor: '#ea580c',
    nodeId: 'node_store_zhenweixiang',
  },
  {
    id: 'store_jinxing',
    rank: 5,
    name: '基隆廟口金興蔴粩',
    shortName: '金興蔴粩',
    brandTag: '廟口現做古早味蔴粩',
    district: '仁愛區',
    address: '基隆市仁愛區仁三路62號（廟口夜市62號攤）',
    coords: [25.1281, 121.7443],
    hours: '08:30 – 22:30',
    phone: '(02) 2429-3592',
    signatureItems: ['花生蔴粩', '黑芝麻蔴粩', '海苔與地瓜蔴粩'],
    story: '廟口夜市傳承三代的排隊名店，堅持每日手工現炸粿干、裹麥芽糖與飽滿堅果粉，入口酥脆不黏牙，是基隆最具代表性的懷舊零嘴伴手禮。',
    emoji: '🥜',
    accentColor: '#d97706',
    nodeId: 'node_store_jinxing',
  },
  {
    id: 'store_daxin',
    rank: 6,
    name: '大新餅店',
    shortName: '大新餅店',
    brandTag: '孝三路老牌咖哩肉餅',
    district: '仁愛區',
    address: '基隆市仁愛區孝三路33號',
    coords: [25.1304, 121.7405],
    hours: '09:00 – 20:00',
    phone: '(02) 2422-3585',
    signatureItems: ['招牌手工咖哩餅', '綠豆碰', '白豆沙餅'],
    story: '位於基隆火車站前孝三路美食戰區，數十年來只專注做好傳統咖哩餅與漢餅。香氣濃郁的咖哩滷肉搭配層層薄酥外皮，回購率極高。',
    emoji: '🥮',
    accentColor: '#eab308',
    nodeId: 'node_store_daxin',
  },
  {
    id: 'store_tsaiji',
    rank: 7,
    name: '蔡技食品',
    shortName: '蔡技食品',
    brandTag: '豆腐岩煎餅＆鎖管醬',
    district: '七堵區',
    address: '基隆市七堵區福一街129號',
    coords: [25.0915, 121.7011],
    hours: '09:00 – 18:00（週日公休）',
    phone: '(02) 2452-8833',
    signatureItems: ['千層豆腐岩手作煎餅', '夾心手工蛋捲', 'XO 鎖管醬'],
    story: '連年入選基隆十大伴手禮與臺灣百大伴手禮！以基隆和平島「豆腐岩」奇景為靈感烘焙的手作煎餅與鮮美小卷醬，將基隆海味裝進質感禮盒。',
    emoji: '🦑',
    accentColor: '#0ea5e9',
    nodeId: 'node_store_tsaiji',
  },
  {
    id: 'store_xingan',
    rank: 8,
    name: '心干寶貝（永茂商行）',
    shortName: '心干寶貝',
    brandTag: '八斗子手作海味干貝醬',
    district: '中正區',
    address: '基隆市中正區中正路527號',
    coords: [25.1495, 121.7661],
    hours: '10:00 – 19:00',
    phone: '(02) 2462-1231',
    signatureItems: ['幸福干貝醬', '八斗子小卷醬', '飛魚卵 XO 醬'],
    story: '位於正濱漁港與和平島社寮砲台必經之路上，嚴選基隆在地漁港新鮮小卷、干貝與飛魚卵純手工炒製，零防腐劑，拌麵拌飯最對味。',
    emoji: '🐚',
    accentColor: '#ef4444',
    nodeId: 'node_store_xingan',
  },
  {
    id: 'store_sanqi',
    rank: 9,
    name: '三奇壹號咖啡店 Coffee Cards',
    shortName: '三奇壹號咖啡',
    brandTag: '港都文創咖啡明信片',
    district: '仁愛區',
    address: '基隆市仁愛區愛三路21號4樓',
    coords: [25.1289, 121.7431],
    hours: '12:00 – 20:00',
    phone: '(02) 2422-3317',
    signatureItems: ['基隆意象咖啡明信片', '招牌手工千層蛋糕', '雨都手沖濾掛禮盒'],
    story: '入選基隆嚴選伴手禮與 K-STAR 基隆之星，由漁船家族後代打造，將基隆港、正濱漁港與砲台風景繪製成可寄送的咖啡濾掛明信片，文青最愛！',
    emoji: '☕',
    accentColor: '#8b5cf6',
    nodeId: 'node_store_sanqi',
  },
  {
    id: 'store_xiaodao',
    rank: 10,
    name: '小島走走布朗尼專門店',
    shortName: '小島走走布朗尼',
    brandTag: '正濱海風質感甜點禮盒',
    district: '中正區',
    address: '基隆市中正區中正路539號（正濱彩色屋旁）',
    coords: [25.1518, 121.7634],
    hours: '11:30 – 18:30',
    phone: '(02) 2463-5218',
    signatureItems: ['基隆海鹽焦糖布朗尼', '鐵觀音濃巧布朗尼', '小島微醺禮盒'],
    story: '坐落於正濱漁港彩色屋與和平島橋頭，探索完頂石閣砲台與社寮砲台後，正好走進這間海景甜點店，用射擊積分折抵超濃郁手工布朗尼！',
    emoji: '🍫',
    accentColor: '#ec4899',
    nodeId: 'node_store_xiaodao',
  },
];

export const SOUVENIR_STORE_MAP: Record<string, SouvenirStore> = SOUVENIR_STORES.reduce(
  (acc, s) => {
    acc[s.id] = s;
    return acc;
  },
  {} as Record<string, SouvenirStore>
);

/** 積分兌換基隆十大伴手禮實體門市折扣券方案 */
export const VOUCHER_TIERS: VoucherTier[] = [
  {
    id: 'tier_100',
    name: '見習砲手・伴手禮輕享券',
    badge: '🥉 95 折 / 折 $30',
    pointsCost: 100,
    discountLabel: '門市消費折抵 NT$ 30（或享 95 折）',
    discountAmount: 30,
    minSpendText: '單筆消費滿 NT$ 200 即可於實體門市折抵',
    color: '#10b981',
    description: '輕鬆玩一局砲台射擊即可兌換！出示核銷條碼即可在指定基隆十大伴手禮實體門市現折。',
  },
  {
    id: 'tier_250',
    name: '海防砲手・精選折扣券',
    badge: '🥈 88 折 / 折 $80',
    pointsCost: 250,
    discountLabel: '門市消費現折 NT$ 80（或享 88 折）',
    discountAmount: 80,
    minSpendText: '單筆消費滿 NT$ 500 即可於實體門市折抵',
    color: '#3b82f6',
    description: '最受旅客歡迎的伴手禮採購方案，買芋泥球、鳳梨酥、米香或干貝醬超划算！',
  },
  {
    id: 'tier_500',
    name: '要塞砲長・貴賓禮盒券',
    badge: '🥇 8 折 / 折 $180',
    pointsCost: 500,
    discountLabel: '伴手禮盒現折 NT$ 180（最高享 8 折）',
    discountAmount: 180,
    minSpendText: '單筆消費滿 NT$ 900 即可於實體門市折抵',
    color: '#f59e0b',
    description: '高分神砲手專屬！適合一次入手多盒基隆名產送親友，憑核銷券直接享貴賓折抵。',
  },
  {
    id: 'tier_900',
    name: '基隆要塞司令・尊榮大禮券',
    badge: '👑 現折 $350 尊榮券',
    pointsCost: 900,
    discountLabel: '基隆十大伴手禮尊榮折抵 NT$ 350',
    discountAmount: 350,
    minSpendText: '單筆消費滿 NT$ 1,500 即可於實體門市折抵（再贈店家限定試吃包）',
    color: '#ec4899',
    description: '砲台射擊王與軍事古蹟全制霸旅人專屬最高榮譽券，帶回滿滿基隆港都好禮！',
  },
];

export const VOUCHER_TIER_MAP: Record<string, VoucherTier> = VOUCHER_TIERS.reduce(
  (acc, t) => {
    acc[t.id] = t;
    return acc;
  },
  {} as Record<string, VoucherTier>
);

/** 砲台射擊比賽可用砲彈升級（可用積分或免費標準彈） */
export const AMMO_UPGRADES: AmmoDefinition[] = [
  {
    id: 'standard_iron',
    name: '清代實心鑄鐵彈',
    icon: '⚫',
    costPoints: 0,
    reloadMs: 780,
    blastRadius: 34,
    scoreMultiplier: 1.0,
    color: '#94a3b8',
    description: '基隆古砲台標準配發砲彈，彈道穩定、免費無限發射，適合練習提前量瞄準海上移動靶船。',
  },
  {
    id: 'rapid_breech',
    name: '日治速射後膛砲組',
    icon: '⚡',
    costPoints: 180,
    reloadMs: 420,
    blastRadius: 38,
    scoreMultiplier: 1.15,
    color: '#38bdf8',
    description: '縮短近半裝填時間！可快速連射攔截高速靶艇與海面浮標，輕鬆累積高倍率連擊 Combo。',
  },
  {
    id: 'he_shell',
    name: '克魯伯高爆開花彈',
    icon: '💥',
    costPoints: 320,
    reloadMs: 700,
    blastRadius: 62,
    scoreMultiplier: 1.25,
    color: '#f97316',
    description: '著彈時產生超大範圍水柱與破片爆震，一次波及鄰近多艘移動靶船，得分倍率 1.25x！',
  },
  {
    id: 'armstrong_heavy',
    name: '28公分榴彈重砲（要塞王牌）',
    icon: '🔥',
    costPoints: 520,
    reloadMs: 560,
    blastRadius: 74,
    scoreMultiplier: 1.5,
    color: '#fbbf24',
    description: '還原日治白米甕與槓子寮要塞主力重砲威力！超高爆震半徑＋1.5x 積分加成，刷伴手禮積分神器！',
  },
];

export const AMMO_MAP: Record<AmmoUpgradeId, AmmoDefinition> = AMMO_UPGRADES.reduce(
  (acc, a) => {
    acc[a.id] = a;
    return acc;
  },
  {} as Record<AmmoUpgradeId, AmmoDefinition>
);

export function generateVoucherCode(storeRank: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 6; i++) {
    rand += chars[Math.floor(Math.random() * chars.length)];
  }
  const rankStr = String(storeRank).padStart(2, '0');
  return `KLW${rankStr}-${rand.slice(0, 3)}-${rand.slice(3)}`;
}
