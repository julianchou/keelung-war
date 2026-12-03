import { StreetViewScene } from '../types/game';
import { FORT_SITES } from './forts';
import { SOUVENIR_STORES } from './souvenirs';

const FORT_IMAGE_POOL: Record<string, string> = {
  fort_ershawan: './scenes/forts/fort_ershawan.jpg',
  fort_baimiweng: './scenes/forts/fort_baimiweng.jpg',
  fort_dawulun: './scenes/forts/fort_dawulun.jpg',
  fort_mushan: './scenes/forts/fort_mushan.jpg',
  fort_wanrentou: './scenes/forts/fort_wanrentou.jpg',
  fort_sheliao: './scenes/forts/fort_sheliao.jpg',
  fort_dingshige: './scenes/forts/fort_dingshige.jpg',
  fort_bachimen: './scenes/forts/fort_bachimen.jpg',
  fort_sinofrench: './scenes/forts/fort_sinofrench.jpg',
  fort_commander_res: './scenes/forts/fort_commander_res.jpg',
  fort_officers_qtr: './scenes/forts/fort_officers_qtr.jpg',
  fort_command: './scenes/forts/fort_command.jpg',
  fort_yizheng: './scenes/forts/fort_yizheng.jpg',
  fort_gangziliao: './scenes/forts/fort_gangziliao.jpg',
  fort_niuchouling: './scenes/forts/fort_niuchouling.jpg',
  fort_shiqiuling: './scenes/forts/fort_shiqiuling.jpg',
  fort_gongshanwei: './scenes/forts/fort_gongshanwei.jpg',
  fort_shenao: './scenes/forts/fort_shenao.jpg',
};

const HUB_SCENES: StreetViewScene[] = [
  {
    id: 'sv_hq_station',
    title: '基隆火車站・軍事文化導覽中心',
    addressLabel: '基隆市仁愛區港西街5號（國門廣場前）',
    coords: [25.1319, 121.7392],
    imageUrl: './scenes/landmarks/keelung_station.jpg',
    atmosphere: 'coastal',
    initialYaw: 120,
    description:
      '走出基隆火車站國門廣場，迎面便是基隆港與東西兩岸環山砲台防線。這裡是《基隆軍事文化資產趴趴走》導覽起點！',
    hotspots: [
      {
        id: 'hs_hq_npc',
        label: '🎖️ 詢問陳館長（軍事路線與伴手禮說明）',
        xPercent: 48,
        yPercent: 56,
        kind: 'npc',
        npcId: 'npc_hq_commander',
      },
      {
        id: 'hs_hq_sign',
        label: '🗺️ 查閱「基隆軍事文化資產」歷史簡介',
        xPercent: 72,
        yPercent: 48,
        kind: 'inspect',
        inspectText:
          '基隆因海港戰略地位，自 17 世紀起便陸續建有不同形態的海防設施；現存明顯遺構以 19 世紀清代及 20 世紀日治基隆要塞為主，涵蓋 13 處古蹟、4 處未具法定文資遺構與瑞芳交界之深澳（四腳亭）砲台。',
      },
    ],
    navArrows: [
      { label: '往東岸沙灣古蹟廊道', direction: 'right', targetSceneId: 'sv_road_zhongzheng' },
      { label: '往西岸白米甕海防線', direction: 'left', targetSceneId: 'sv_road_zhongshan' },
      { label: '往廟口伴手禮與獅球嶺', direction: 'forward', targetSceneId: 'sv_road_renai' },
    ],
  },
  {
    id: 'sv_road_zhongzheng',
    title: '中正路・沙灣歷史文化廊道',
    addressLabel: '基隆市中正區中正路（大沙灣至正濱方向）',
    coords: [25.1362, 121.7512],
    imageUrl: './scenes/keelung_road_harbor.jpg',
    atmosphere: 'coastal',
    initialYaw: 80,
    description: '海風拂過基隆港東岸，沿中正路與壽山路串聯二沙灣砲台、役政公園與沙灣四大軍事古蹟。',
    hotspots: [
      {
        id: 'hs_zz_npc',
        label: '🏛️ 與沙灣文史導覽員 曉彤對話',
        xPercent: 52,
        yPercent: 56,
        kind: 'npc',
        npcId: 'npc_zhongzheng_guide',
      },
    ],
    navArrows: [
      { label: '登上二沙灣砲台（海門天險）', direction: 'forward', targetSceneId: 'sv_fort_ershawan' },
      { label: '前往清法戰爭紀念園區', direction: 'right', targetSceneId: 'sv_fort_sinofrench' },
      { label: '返回基隆火車站', direction: 'back', targetSceneId: 'sv_hq_station' },
    ],
  },
  {
    id: 'sv_road_zhongshan',
    title: '中山區・西岸砲台海港廊道',
    addressLabel: '基隆市中山區中山三路・光華路往太白莊',
    coords: [25.1462, 121.7410],
    imageUrl: './scenes/landmarks/keelung_harbor_west.jpg',
    atmosphere: 'coastal',
    initialYaw: 340,
    description: '基隆港西岸高地俯瞰貨櫃碼頭與外海航道，是前往白米甕、萬人頭與木山砲台的必經路線。',
    hotspots: [
      {
        id: 'hs_zs_npc',
        label: '⚓ 向太白莊老海防志工 忠伯請益',
        xPercent: 46,
        yPercent: 54,
        kind: 'npc',
        npcId: 'npc_zhongshan_veteran',
      },
    ],
    navArrows: [
      { label: '前往白米甕砲台（荷蘭城）', direction: 'forward', targetSceneId: 'sv_fort_baimiweng' },
      { label: '前往萬人頭砲台秘境', direction: 'right', targetSceneId: 'sv_fort_wanrentou' },
      { label: '返回基隆火車站', direction: 'back', targetSceneId: 'sv_hq_station' },
    ],
  },
  {
    id: 'sv_road_anle',
    title: '安樂區・情人湖大武崙砲台步道口',
    addressLabel: '基隆市安樂區基金一路208巷（情人湖上方）',
    coords: [25.1504, 121.7145],
    imageUrl: './scenes/landmarks/dawulun_road.jpg',
    atmosphere: 'misty',
    initialYaw: 315,
    description: '穿過翠綠的情人湖林道，沿石階即可登上國定古蹟大武崙砲台俯瞰壯闊外木山海岸。',
    hotspots: [
      {
        id: 'hs_anle_npc',
        label: '🥾 與健行隊長 俊傑打聽砲台線索',
        xPercent: 50,
        yPercent: 58,
        kind: 'npc',
        npcId: 'npc_anle_hiker',
      },
    ],
    navArrows: [
      { label: '登頂大武崙砲台', direction: 'forward', targetSceneId: 'sv_fort_dawulun' },
      { label: '返回基隆火車站', direction: 'back', targetSceneId: 'sv_hq_station' },
    ],
  },
  {
    id: 'sv_road_renai',
    title: '仁愛區・廟口伴手禮商圈與獅球嶺路口',
    addressLabel: '基隆市仁愛區仁三路・愛二路交叉口',
    coords: [25.1270, 121.7418],
    imageUrl: './scenes/landmarks/renai_shiqiuling.jpg',
    atmosphere: 'rainy',
    initialYaw: 180,
    description: '基隆最具煙火氣息的市中心商圈！連珍、李鵠、珍味香、金興蔴粩等名店林立，往南則直上獅球嶺砲台。',
    hotspots: [
      {
        id: 'hs_ra_npc',
        label: '👴 與獅球嶺晨運阿公 添財伯聊天',
        xPercent: 48,
        yPercent: 55,
        kind: 'npc',
        npcId: 'npc_renai_elder',
      },
    ],
    navArrows: [
      { label: '登上獅球嶺砲台', direction: 'forward', targetSceneId: 'sv_fort_shiqiuling' },
      { label: '返回基隆火車站', direction: 'back', targetSceneId: 'sv_hq_station' },
    ],
  },
  {
    id: 'sv_road_xinyi',
    title: '信義區・田寮河與東岸砲台轉運口',
    addressLabel: '基隆市信義區信二路・月眉路口',
    coords: [25.1318, 121.7662],
    imageUrl: './scenes/landmarks/tianliao_river.jpg',
    atmosphere: 'misty',
    initialYaw: 95,
    description: '沿田寮河往信義區山麓上行，可深入國定古蹟槓子寮砲台、公山尾砲台與跨區深澳（四腳亭）砲台。',
    hotspots: [
      {
        id: 'hs_xy_npc',
        label: '🎓 與海大古蹟志工 宇辰對話',
        xPercent: 54,
        yPercent: 56,
        kind: 'npc',
        npcId: 'npc_xinyi_student',
      },
    ],
    navArrows: [
      { label: '前往槓子寮砲台', direction: 'left', targetSceneId: 'sv_fort_gangziliao' },
      { label: '前往公山尾砲台', direction: 'forward', targetSceneId: 'sv_fort_gongshanwei' },
      { label: '返回中正路沙灣廊道', direction: 'back', targetSceneId: 'sv_road_zhongzheng' },
    ],
  },
];

// Dynamically generate bright daytime 360° scenes for all 18 Fort sites matching their exact mission steps
const FORT_SCENES: StreetViewScene[] = FORT_SITES.map((fort) => {
  const hotspots = fort.steps.map((step, idx) => ({
    id: step.hotspotId,
    label: `${idx === 0 ? '🎯' : '🔎'} ${step.title}`,
    xPercent: idx === 0 ? 36 : 66,
    yPercent: idx === 0 ? 48 : 54,
    kind: 'mission' as const,
    requiredTool: step.requiredTool,
    requiresLight: false,
    requiresUv: false,
    targetBearing: step.targetBearing,
    missionStepId: step.id,
  }));

  hotspots.push({
    id: `hs_info_${fort.id}`,
    label: `📜 歷史解說牌：${fort.shortName}`,
    xPercent: 50,
    yPercent: 72,
    kind: 'inspect' as const,
    requiredTool: undefined,
    requiresLight: false,
    requiresUv: false,
    targetBearing: undefined,
    missionStepId: undefined,
    inspectText: fort.historicalArchive,
  } as never);

  const backTarget =
    fort.defenseLine === '西岸海防線'
      ? 'sv_road_zhongshan'
      : fort.defenseLine === '內陸山防線'
      ? 'sv_road_renai'
      : 'sv_road_zhongzheng';

  return {
    id: fort.entrySceneId,
    title: fort.name,
    addressLabel: `${fort.district}｜${fort.heritageStatus}｜${fort.activeYears}`,
    coords: fort.coords,
    imageUrl: FORT_IMAGE_POOL[fort.id] || './scenes/keelung_mountain_trail.jpg',
    atmosphere: 'coastal',
    isDark: false,
    initialYaw: fort.steps[0]?.targetBearing ? (fort.steps[0].targetBearing + 140) % 360 : 160,
    description: `${fort.questBrief}（提示：隨時可點下方「🎯 開始砲台射擊比賽」射擊海上移動目標賺伴手禮積分！）`,
    hotspots,
    navArrows: [
      { label: '返回鄰近幹道', direction: 'back', targetSceneId: backTarget },
      { label: '回基隆火車站導覽中心', direction: 'left', targetSceneId: 'sv_hq_station' },
    ],
  };
});

// Street views for all 10 Keelung Souvenir physical stores with real store/street photos & adjacent store walking links
const STORE_NEIGHBORS: Record<string, Array<{ label: string; direction: 'forward' | 'left' | 'right' | 'back'; targetSceneId: string }>> = {
  store_lianzhen: [
    { label: '步行至李鵠餅店（仁三路）', direction: 'forward', targetSceneId: 'sv_store_store_leeku' },
    { label: '步行至三奇壹號咖啡（愛三路）', direction: 'right', targetSceneId: 'sv_store_store_sanqi' },
    { label: '回基隆火車站導覽中心', direction: 'back', targetSceneId: 'sv_hq_station' },
  ],
  store_leeku: [
    { label: '步行至金興蔴粩（廟口夜市）', direction: 'forward', targetSceneId: 'sv_store_store_jinxing' },
    { label: '步行至珍味香餅家（仁三路）', direction: 'right', targetSceneId: 'sv_store_store_zhenweixiang' },
    { label: '返回連珍糕餅店（愛二路）', direction: 'back', targetSceneId: 'sv_store_store_lianzhen' },
  ],
  store_quanli: [
    { label: '登上役政公園＆二沙灣砲台', direction: 'forward', targetSceneId: 'sv_fort_yizheng' },
    { label: '步行往廟口伴手禮商圈', direction: 'left', targetSceneId: 'sv_store_store_leeku' },
    { label: '回基隆火車站導覽中心', direction: 'back', targetSceneId: 'sv_hq_station' },
  ],
  store_zhenweixiang: [
    { label: '步行至金興蔴粩（廟口62號攤）', direction: 'left', targetSceneId: 'sv_store_store_jinxing' },
    { label: '步行至李鵠餅店', direction: 'forward', targetSceneId: 'sv_store_store_leeku' },
    { label: '往仁愛區獅球嶺路口', direction: 'back', targetSceneId: 'sv_road_renai' },
  ],
  store_jinxing: [
    { label: '步行至珍味香餅家', direction: 'right', targetSceneId: 'sv_store_store_zhenweixiang' },
    { label: '步行至李鵠餅店', direction: 'left', targetSceneId: 'sv_store_store_leeku' },
    { label: '往仁愛區獅球嶺路口', direction: 'back', targetSceneId: 'sv_road_renai' },
  ],
  store_daxin: [
    { label: '前往獅球嶺砲台', direction: 'forward', targetSceneId: 'sv_fort_shiqiuling' },
    { label: '步行至連珍糕餅店', direction: 'right', targetSceneId: 'sv_store_store_lianzhen' },
    { label: '回基隆火車站導覽中心', direction: 'back', targetSceneId: 'sv_hq_station' },
  ],
  store_tsaiji: [
    { label: '前往大武崙砲台方向', direction: 'forward', targetSceneId: 'sv_road_anle' },
    { label: '前往深澳（四腳亭）砲台', direction: 'right', targetSceneId: 'sv_fort_shenao' },
    { label: '回基隆火車站導覽中心', direction: 'back', targetSceneId: 'sv_hq_station' },
  ],
  store_xingan: [
    { label: '步行至小島走走布朗尼（彩色屋旁）', direction: 'forward', targetSceneId: 'sv_store_store_xiaodao' },
    { label: '前往頂石閣砲台', direction: 'right', targetSceneId: 'sv_fort_dingshige' },
    { label: '返回要塞校官眷舍', direction: 'back', targetSceneId: 'sv_fort_officers_qtr' },
  ],
  store_sanqi: [
    { label: '步行至連珍糕餅店（愛二路）', direction: 'left', targetSceneId: 'sv_store_store_lianzhen' },
    { label: '步行至廟口金興蔴粩', direction: 'forward', targetSceneId: 'sv_store_store_jinxing' },
    { label: '回基隆火車站導覽中心', direction: 'back', targetSceneId: 'sv_hq_station' },
  ],
  store_xiaodao: [
    { label: '過橋登和平島社寮東砲台', direction: 'forward', targetSceneId: 'sv_fort_sheliao' },
    { label: '步行至心干寶貝（中正路527號）', direction: 'back', targetSceneId: 'sv_store_store_xingan' },
  ],
};

const SOUVENIR_SCENES: StreetViewScene[] = SOUVENIR_STORES.map((store) => ({
  id: `sv_store_${store.id}`,
  title: `🎁 ${store.name}（360° 實體門市實景）`,
  addressLabel: `${store.address}｜營業：${store.hours}｜電話：${store.phone}`,
  coords: store.coords,
  imageUrl: `./scenes/stores/${store.id}.jpg`,
  atmosphere: 'coastal',
  isDark: false,
  initialYaw: 180,
  description: `【基隆十大伴手禮 #${store.rank}】${store.story} 可左右拖曳 360° 環視店面街區，並直接點擊櫃台熱點兌換或核銷折扣券！`,
  hotspots: [
    {
      id: `hs_store_goods_${store.id}`,
      label: `${store.emoji} 招牌必買：${store.signatureItems.join('、')}`,
      xPercent: 28,
      yPercent: 52,
      kind: 'inspect',
      inspectText: `✨ ${store.name} 招牌必買推薦\n${store.signatureItems.map((it, i) => `${i + 1}. ${it}`).join('\n')}\n\n${store.story}`,
    },
    {
      id: `hs_store_redeem_${store.id}`,
      label: `🎟️ 門市核銷櫃台：兌換／出示折扣券`,
      xPercent: 52,
      yPercent: 48,
      kind: 'npc',
    },
    {
      id: `hs_store_info_${store.id}`,
      label: `📍 門市地址＆營業時間牌`,
      xPercent: 76,
      yPercent: 56,
      kind: 'inspect',
      inspectText: `🏪 ${store.name}（基隆十大伴手禮 #${store.rank}）\n📍 實體地址：${store.address}\n⏰ 營業時間：${store.hours}\n📞 門市電話：${store.phone}\n💡 出示砲台射擊積分兌換之 QR 電子折扣券，由店員現場核銷即可享消費折抵！`,
    },
  ],
  navArrows: STORE_NEIGHBORS[store.id] || [
    { label: '回基隆火車站導覽中心', direction: 'back', targetSceneId: 'sv_hq_station' },
  ],
}));

export const STREET_VIEWS: StreetViewScene[] = [...HUB_SCENES, ...FORT_SCENES, ...SOUVENIR_SCENES];

export const STREET_VIEW_MAP: Record<string, StreetViewScene> = STREET_VIEWS.reduce(
  (acc, sv) => {
    acc[sv.id] = sv;
    return acc;
  },
  {} as Record<string, StreetViewScene>
);
