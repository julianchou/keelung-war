import { Clue, MapRoadNode, NpcCharacter } from '../types/game';
import { FORT_SITES } from './forts';
import { SOUVENIR_STORES } from './souvenirs';

export const CLUES: Clue[] = [
  {
    id: 'clue_ershawan',
    fortId: 'fort_ershawan',
    sourceNpcName: '沙灣文史導覽員 曉彤',
    title: '二沙灣「抱山式」砲台與海門天險',
    content: '清法戰爭後劉銘傳重建二沙灣砲台時，特別把營盤與彈藥庫藏於山凹高地，稱為「抱山式」設計！入口石城門的「海門天險」門額可用 UV 相機還原清晰字跡。',
    recommendedTool: 'uv_camera',
  },
  {
    id: 'clue_baimiweng',
    fortId: 'fort_baimiweng',
    sourceNpcName: '太白莊老海防志工 忠伯',
    title: '白米甕「荷蘭城」四座一字排開巨砲',
    content: '雖然大家都叫它荷蘭城，但現存壯觀的四座大型半圓形砲座其實是日治明治 33-35 年間為備戰日俄戰爭所建！登上左側指揮所拿光學測距儀能直眺基隆嶼。',
    recommendedTool: 'rangefinder',
  },
  {
    id: 'clue_dawulun',
    fortId: 'fort_dawulun',
    sourceNpcName: '情人湖健行隊長 俊傑',
    title: '大武崙砲台西北防線方位 315°',
    content: '大武崙砲台高踞海拔 231 公尺山頂，拿出要塞方位羅盤對準西北「315°」就能俯瞰整個外木山與大武崙澳海岸線，別忘了拿手電筒進石砌洞窟營舍看看！',
    recommendedTool: 'compass',
    bearingHint: 315,
  },
  {
    id: 'clue_sinofrench',
    fortId: 'fort_sinofrench',
    sourceNpcName: '大沙灣歷史解說員 雅文',
    title: '1884「西仔反」與大沙灣古海岸 300°',
    content: '基隆老一輩稱清法戰爭為「西仔反」！站在清法戰爭紀念園區用 UV 相機掃描法軍紀念碑，再將羅盤朝西北「300°」就能對照百年前大沙灣的古海岸線。',
    recommendedTool: 'uv_camera',
    bearingHint: 300,
  },
  {
    id: 'clue_command',
    fortId: 'fort_command',
    sourceNpcName: '基隆要塞文史講師 鄭老師',
    title: '要塞司令部的防空「十三溝面磚」',
    content: '祥豐街的基隆要塞司令部建於 1928 年，外牆的土黃色十三溝面磚不只耐基隆酸雨，更能大幅減少反光作為「防空保護色」！帶上無線電去作戰室體驗聯防指揮。',
    recommendedTool: 'field_radio',
  },
  {
    id: 'clue_gangziliao',
    fortId: 'fort_gangziliao',
    sourceNpcName: '海洋大學古蹟志工 宇辰',
    title: '槓子寮砲台「無電力通話管」與 360° 砲軌',
    content: '槓子寮砲台保留全臺罕見可 360° 旋轉的榴彈砲軌，觀測所與砲座之間更埋有金屬「通話管」，免插電就能直接喊話通報敵艦距離與砲擊方位！',
    recommendedTool: 'field_radio',
  },
  {
    id: 'clue_shiqiuling',
    fortId: 'fort_shiqiuling',
    sourceNpcName: '獅球嶺晨運阿公 添財伯',
    title: '獅球嶺正北 15° 鎖定基隆港咽喉',
    content: '1884 年清軍死守獅球嶺，法軍才攻不進臺北盆地！站在扇形砲座把要塞羅盤轉向正北「15°」，整個基隆港外海與貨櫃碼頭盡收眼底。',
    recommendedTool: 'compass',
    bearingHint: 15,
  },
  {
    id: 'clue_unregistered',
    fortId: 'fort_bachimen',
    sourceNpcName: '正濱漁港文史巡守員 阿宏',
    title: '四處未具法定文資身分的秘境砲台',
    content: '基隆軍事文化資產地圖除了 13 處古蹟外，還收錄了牛稠嶺、八尺門、公山尾、萬人頭四處遺構不完整的秘境砲台！八尺門砲座在東北「45°」、牛稠嶺在「60°」、公山尾在「140°」！',
    recommendedTool: 'compass',
    bearingHint: 45,
  },
];

export const CLUE_MAP: Record<string, Clue> = CLUES.reduce(
  (acc, c) => {
    acc[c.id] = c;
    return acc;
  },
  {} as Record<string, Clue>
);

export const NPCS: NpcCharacter[] = [
  {
    id: 'npc_hq_commander',
    name: '基隆要塞文史館長 陳館長',
    role: '基隆火車站・軍事文化導覽中心',
    avatarEmoji: '🎖️',
    accentColor: '#f59e0b',
    locationNodeId: 'node_hq',
    relatedFortId: 'fort_ershawan',
    greeting:
      '歡迎來到《基隆軍事文化資產趴趴走》！這張地圖涵蓋了基隆 13 處軍事古蹟、4 處秘境砲台遺構與瑞芳交界的深澳（四腳亭）砲台，共 18 處據點！到任一座砲台參加「砲台射擊比賽」擊中海上移動目標賺積分，就能直接兌換「基隆十大伴手禮」實體門市折扣券！',
    dialogues: [
      {
        id: 'd_hq_1',
        prompt: '砲台射擊積分要怎麼兌換伴手禮折扣券？',
        reply:
          '每座砲台都可以點擊「🎯 砲台射擊比賽」瞄準海上移動靶船！射中獲得的積分可以隨時點擊上方「🎁 伴手禮兌換中心」換成 95折、88折或最高現折 $350 的電子折扣券，並直接在地圖上找到連珍、李鵠、泉利米香等 10 家實體門市出示核銷！',
      },
      {
        id: 'd_hq_2',
        prompt: '推薦先走哪一條軍事古蹟路線？',
        reply:
          '新手強烈推薦先往東岸的「二沙灣砲台（海門天險）」、「役政公園」與「沙灣歷史文化園區（清法戰爭園區、司令官邸、校官眷舍、要塞司令部）」，下山順路就能逛泉利米香、連珍、李鵠跟心干寶貝！',
        unlockClueId: 'clue_ershawan',
      },
    ],
    afterFortCompleteLine: '太棒了！你已經成功完成二沙灣砲台導覽，別忘了多打幾場砲台射擊比賽，把基隆十大伴手禮折扣券通通帶回家！',
  },
  {
    id: 'npc_zhongzheng_guide',
    name: '沙灣文史導覽員 曉彤',
    role: '中正路・沙灣歷史文化園區',
    avatarEmoji: '🏛️',
    accentColor: '#3b82f6',
    locationNodeId: 'node_road_zhongzheng',
    relatedFortId: 'fort_sinofrench',
    greeting:
      '你好！這一帶是全基隆軍事古蹟密度最高的黃金走廊！從海門天險、役政公園，一路串聯清法戰爭園區、要塞司令官邸、校官眷舍到要塞司令部，走路就能一次蒐集 6 座重量級地標！',
    dialogues: [
      {
        id: 'd_zz_1',
        prompt: '請告訴我清法戰爭紀念園區（法國公墓）的故事！',
        reply:
          '1884 年法軍孤拔艦隊進攻基隆，在地長輩稱之為「西仔反」。園區長眠著當年戰死或病逝的法軍官兵。用 UV 相機拍下法文碑文，再用羅盤朝西北 300° 看看百年前的大沙灣古海岸吧！',
        unlockClueId: 'clue_sinofrench',
      },
      {
        id: 'd_zz_2',
        prompt: '祥豐街的基隆要塞司令部有什麼建築亮點？',
        reply:
          '建於 1928 年的司令部貼滿土黃色「十三溝面磚」，能減少陽光反光作為防空保護色！它是北臺灣所有砲台的最高神經中樞。',
        unlockClueId: 'clue_command',
      },
    ],
    afterFortCompleteLine: '沙灣歷史文化園區走完一圈是不是收穫滿滿？順路到信二路的「泉利米香」或正濱漁港「心干寶貝」兌換伴手禮吧！',
  },
  {
    id: 'npc_zhongshan_veteran',
    name: '太白莊老海防志工 忠伯',
    role: '中山區・西岸砲台導覽站',
    avatarEmoji: '⚓',
    accentColor: '#0ea5e9',
    locationNodeId: 'node_road_zhongshan',
    relatedFortId: 'fort_baimiweng',
    greeting:
      '基隆港西岸從港口的萬人頭砲台、白米甕砲台、木山砲台一路連到大武崙砲台，四座砲台排成一道鋼鐵海防長城！從這裡看出去的基隆嶼海景跟射擊靶場視野都是一等一的！',
    dialogues: [
      {
        id: 'd_zs_1',
        prompt: '白米甕砲台為什麼又叫「荷蘭城」？',
        reply:
          '傳說十七世紀荷蘭人曾在這裡蓋過堡壘，不過今天看到的四座巨大半圓形一字排開砲座，其實是日治明治 33 至 35 年間蓋的基隆要塞重砲陣地！帶上光學測距儀去指揮所看基隆嶼準沒錯。',
        unlockClueId: 'clue_baimiweng',
      },
      {
        id: 'd_zs_2',
        prompt: '往西走到大武崙砲台要注意什麼？',
        reply:
          '大武崙砲台位在海拔 231 公尺山頂，把羅盤轉向西北 315° 可以一次掌握外木山與大武崙澳海防線，拱形洞窟營舍裡面很暗，記得準備戰備手電筒！',
        unlockClueId: 'clue_dawulun',
      },
    ],
    afterFortCompleteLine: '白米甕四連砲射擊過癮吧？海風吹完正好回火車站前孝三路「大新餅店」用積分換咖哩餅折扣！',
  },
  {
    id: 'npc_anle_hiker',
    name: '情人湖健行隊長 俊傑',
    role: '安樂區・大武崙砲台步道口',
    avatarEmoji: '🥾',
    accentColor: '#10b981',
    locationNodeId: 'node_road_anle',
    relatedFortId: 'fort_dawulun',
    greeting:
      '準備攻頂國定古蹟「大武崙砲台」了嗎？這邊提醒一下，附件地圖有特別叮嚀：前往戶外軍事遺構參觀時，請衡量自身體能並穿著防滑好走的鞋子喔！',
    dialogues: [
      {
        id: 'd_anle_1',
        prompt: '大武崙砲台的羅盤方位提示是什麼？',
        reply:
          '站在大武崙山頂稜堡面向大海，將要塞方位羅盤對準西北方「315°」，就能鎖定昔日防禦金山萬里海域的關鍵射界！',
        unlockClueId: 'clue_dawulun',
      },
    ],
    afterFortCompleteLine: '大武崙砲台跟外木山海景超美對吧！你的砲台射擊積分應該累積不少了，快去伴手禮門市兌換好禮！',
  },
  {
    id: 'npc_renai_elder',
    name: '獅球嶺晨運阿公 添財伯',
    role: '仁愛區・獅球嶺與廟口伴手禮商圈',
    avatarEmoji: '👴',
    accentColor: '#ea580c',
    locationNodeId: 'node_road_renai',
    relatedFortId: 'fort_shiqiuling',
    greeting:
      '仁愛區可是寶地啊！往山上是清法戰爭關鍵古蹟「獅球嶺砲台」，往山下三分鐘就是基隆廟口商圈——連珍芋泥球、李鵠鳳梨酥、珍味香帝王酥、金興蔴粩、三奇壹號咖啡全都在這附近！',
    dialogues: [
      {
        id: 'd_ra_1',
        prompt: '獅球嶺砲台要怎麼抓準基隆港方位？',
        reply:
          '走上獅球嶺扇形砲座後，拿出要塞方位羅盤轉向正北「15°」，就能直接瞄準基隆港主航道！清法戰爭時清軍就是守住這裡才保住臺北城。',
        unlockClueId: 'clue_shiqiuling',
      },
    ],
    afterFortCompleteLine: '獅球嶺看完風景、打完砲台比賽，趕緊下山去愛二路連珍、仁三路李鵠跟廟口金興蔴粩把折扣券花掉吧！',
  },
  {
    id: 'npc_xinyi_student',
    name: '海洋大學古蹟志工 宇辰',
    role: '信義區・槓子寮與東岸縱走入口',
    avatarEmoji: '🎓',
    accentColor: '#8b5cf6',
    locationNodeId: 'node_road_xinyi',
    relatedFortId: 'fort_gangziliao',
    greeting:
      '歡迎挑戰基隆東岸重度軍事迷路線！這條線涵蓋國定古蹟「槓子寮砲台」，還能串聯未具文資的秘境「牛稠嶺砲台」、「公山尾砲台」，一路延伸到瑞芳交界的「深澳（四腳亭）砲台」！',
    dialogues: [
      {
        id: 'd_xy_1',
        prompt: '槓子寮砲台最特別的設施是什麼？',
        reply:
          '槓子寮是全臺保存最完整的日治要塞！除了 360° 環形砲軌外，觀測所和砲座之間還有免插電的「金屬通話管」，用無線電配合現場遺構就能解開它的秘密！',
        unlockClueId: 'clue_gangziliao',
      },
      {
        id: 'd_xy_2',
        prompt: '四處未具法定文資身分的秘境砲台在哪裡？',
        reply:
          '附件地圖特別註明四處遺構較不完整的秘境：八尺門砲台（東北 45°）、牛稠嶺砲台（東北東 60°）、公山尾砲台（東南 140°）以及西岸的萬人頭砲台！',
        unlockClueId: 'clue_unregistered',
      },
    ],
    afterFortCompleteLine: '連槓子寮跟深澳砲台都能攻克，你已經是貨真價實的基隆要塞司令等級！快去兌換尊榮伴手禮券吧！',
  },
];

export const NPC_MAP: Record<string, NpcCharacter> = NPCS.reduce(
  (acc, npc) => {
    acc[npc.id] = npc;
    return acc;
  },
  {} as Record<string, NpcCharacter>
);

const BASE_HUB_NODES: MapRoadNode[] = [
  {
    id: 'node_hq',
    name: '基隆火車站・軍事文化導覽中心',
    district: '仁愛區',
    type: 'hq',
    coords: [25.1319, 121.7392],
    npcIds: ['npc_hq_commander'],
    streetViewSceneId: 'sv_hq_station',
    connectedTo: [
      'node_road_zhongzheng',
      'node_road_zhongshan',
      'node_road_renai',
      'node_road_anle',
      'node_store_daxin',
      'node_store_lianzhen',
      'node_store_sanqi',
    ],
    description:
      '基隆軍事文化資產趴趴走起點！可領取導覽地圖、啟動砲台射擊練習、並查看基隆十大伴手禮實體門市與折扣券兌換中心。',
  },
  {
    id: 'node_road_zhongzheng',
    name: '中正路・沙灣歷史文化廊道',
    district: '中正區',
    type: 'road',
    coords: [25.1362, 121.7512],
    npcIds: ['npc_zhongzheng_guide'],
    streetViewSceneId: 'sv_road_zhongzheng',
    connectedTo: [
      'node_hq',
      'node_fort_ershawan',
      'node_fort_yizheng',
      'node_fort_sinofrench',
      'node_store_quanli',
      'node_road_xinyi',
    ],
    description: '串聯二沙灣砲台（海門天險）、役政公園與沙灣歷史文化園區（清法戰爭園區、要塞司令官邸與司令部）的東岸幹線。',
  },
  {
    id: 'node_road_zhongshan',
    name: '中山區・西岸砲台海港廊道',
    district: '中山區',
    type: 'road',
    coords: [25.1462, 121.7410],
    npcIds: ['npc_zhongshan_veteran'],
    streetViewSceneId: 'sv_road_zhongshan',
    connectedTo: ['node_hq', 'node_fort_wanrentou', 'node_fort_baimiweng', 'node_fort_mushan', 'node_road_anle'],
    description: '基隆港西岸軍事走廊，沿途經基隆燈塔通往萬人頭砲台、白米甕砲台（荷蘭城）與木山砲台。',
  },
  {
    id: 'node_road_anle',
    name: '安樂區・情人湖大武崙登山口',
    district: '安樂區',
    type: 'road',
    coords: [25.1504, 121.7145],
    npcIds: ['npc_anle_hiker'],
    streetViewSceneId: 'sv_road_anle',
    connectedTo: ['node_hq', 'node_road_zhongshan', 'node_fort_dawulun', 'node_store_tsaiji'],
    description: '前往國定古蹟大武崙砲台與外木山海岸防線的西稜入口，亦銜接七堵方向。',
  },
  {
    id: 'node_road_renai',
    name: '仁愛區・廟口伴手禮與獅球嶺路口',
    district: '仁愛區',
    type: 'road',
    coords: [25.1270, 121.7418],
    npcIds: ['npc_renai_elder'],
    streetViewSceneId: 'sv_road_renai',
    connectedTo: [
      'node_hq',
      'node_fort_shiqiuling',
      'node_store_lianzhen',
      'node_store_leeku',
      'node_store_zhenweixiang',
      'node_store_jinxing',
      'node_store_sanqi',
      'node_store_daxin',
      'node_road_xinyi',
      'node_store_tsaiji',
    ],
    description: '基隆最熱鬧的十大伴手禮核心商圈！南上即達清代古蹟獅球嶺砲台，周圍步行 3 分鐘內聚集六大名產老店。',
  },
  {
    id: 'node_road_xinyi',
    name: '信義區・田寮河與東岸砲台轉運口',
    district: '信義區',
    type: 'road',
    coords: [25.1318, 121.7662],
    npcIds: ['npc_xinyi_student'],
    streetViewSceneId: 'sv_road_xinyi',
    connectedTo: [
      'node_road_zhongzheng',
      'node_road_renai',
      'node_fort_command',
      'node_fort_gangziliao',
      'node_fort_gongshanwei',
      'node_fort_shenao',
    ],
    description: '通往槓子寮砲台、牛稠嶺砲台、公山尾砲台與跨區深澳（四腳亭）砲台的信義區要道。',
  },
];

// Generate Fort nodes from FORT_SITES
const FORT_NODES: MapRoadNode[] = FORT_SITES.map((fort) => ({
  id: `node_${fort.id}`,
  name: fort.name,
  district: fort.district,
  type: 'fort',
  coords: fort.coords,
  fortId: fort.id,
  npcIds: [],
  streetViewSceneId: fort.entrySceneId,
  connectedTo: fort.connectedNodeIds,
  description: `${fort.heritageStatus}｜${fort.subtitle}`,
}));

// Generate Souvenir Store nodes from SOUVENIR_STORES
const SOUVENIR_CONNECTIONS: Record<string, string[]> = {
  node_store_lianzhen: ['node_hq', 'node_road_renai', 'node_store_sanqi', 'node_store_leeku'],
  node_store_leeku: ['node_road_renai', 'node_store_lianzhen', 'node_store_jinxing', 'node_store_zhenweixiang'],
  node_store_quanli: ['node_road_zhongzheng', 'node_fort_yizheng', 'node_road_renai'],
  node_store_zhenweixiang: ['node_road_renai', 'node_store_jinxing', 'node_store_leeku'],
  node_store_jinxing: ['node_road_renai', 'node_store_leeku', 'node_store_zhenweixiang'],
  node_store_daxin: ['node_hq', 'node_road_renai', 'node_fort_shiqiuling'],
  node_store_tsaiji: ['node_road_renai', 'node_road_anle', 'node_fort_shenao'],
  node_store_xingan: ['node_fort_officers_qtr', 'node_fort_dingshige', 'node_store_xiaodao'],
  node_store_sanqi: ['node_hq', 'node_road_renai', 'node_store_lianzhen'],
  node_store_xiaodao: ['node_store_xingan', 'node_fort_sheliao', 'node_fort_dingshige'],
};

const SOUVENIR_NODES: MapRoadNode[] = SOUVENIR_STORES.map((store) => ({
  id: store.nodeId,
  name: `🎁 ${store.name}`,
  district: store.district,
  type: 'souvenir',
  coords: store.coords,
  souvenirStoreId: store.id,
  npcIds: [],
  streetViewSceneId: `sv_store_${store.id}`,
  connectedTo: SOUVENIR_CONNECTIONS[store.nodeId] || ['node_hq', 'node_road_renai'],
  description: `基隆十大伴手禮實體門市｜${store.address}｜招牌：${store.signatureItems.join('、')}`,
}));

// Combine all nodes and ensure symmetric undirected adjacency!
const RAW_NODES: MapRoadNode[] = [...BASE_HUB_NODES, ...FORT_NODES, ...SOUVENIR_NODES];
const adjacencySets: Record<string, Set<string>> = {};
RAW_NODES.forEach((n) => {
  adjacencySets[n.id] = new Set(n.connectedTo);
});
RAW_NODES.forEach((n) => {
  n.connectedTo.forEach((targetId) => {
    if (adjacencySets[targetId]) {
      adjacencySets[targetId].add(n.id);
    }
  });
});

export const MAP_NODES: MapRoadNode[] = RAW_NODES.map((n) => ({
  ...n,
  connectedTo: Array.from(adjacencySets[n.id]).filter((id) => Boolean(adjacencySets[id])),
}));

export const MAP_NODE_MAP: Record<string, MapRoadNode> = MAP_NODES.reduce(
  (acc, node) => {
    acc[node.id] = node;
    return acc;
  },
  {} as Record<string, MapRoadNode>
);

/** BFS shortest path between any two map nodes in Keelung */
export function findShortestPath(startId: string, endId: string): string[] {
  if (startId === endId) return [startId];
  if (!MAP_NODE_MAP[startId] || !MAP_NODE_MAP[endId]) return [];

  const queue: string[][] = [[startId]];
  const visited = new Set<string>([startId]);

  while (queue.length > 0) {
    const path = queue.shift()!;
    const last = path[path.length - 1];
    const node = MAP_NODE_MAP[last];
    if (!node) continue;

    for (const neighbor of node.connectedTo) {
      if (neighbor === endId) {
        return [...path, neighbor];
      }
      if (!visited.has(neighbor) && MAP_NODE_MAP[neighbor]) {
        visited.add(neighbor);
        queue.push([...path, neighbor]);
      }
    }
  }
  return [startId, endId];
}
