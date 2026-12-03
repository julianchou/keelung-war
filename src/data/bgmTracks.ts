export type BgmZoneId =
  | 'title'
  | 'map'
  | 'transit_walk'
  | 'transit_bus'
  | 'transit_taxi'
  | 'streetview_mine'
  | 'mine_3d'
  | 'trading_post'
  | 'npc_dialog'
  | 'battle';

export interface BgmTrackMeta {
  id: BgmZoneId;
  label: string;
  sceneDesc: string;
  fileName: string;
  ytLibraryKeywords: string;
  moodTag: string;
  tempoBpm: number;
}

export const BGM_TRACKS: BgmTrackMeta[] = [
  {
    id: 'title',
    label: '標題與基隆要塞海防序曲',
    sceneDesc: '遊戲首頁與軍事文化導覽片頭',
    fileName: 'title.mp3',
    ytLibraryKeywords: 'Epic Maritime Heritage / Cinematic Brass',
    moodTag: '史詩港都',
    tempoBpm: 80,
  },
  {
    id: 'map',
    label: '基隆軍事古蹟趴趴走地圖',
    sceneDesc: '瀏覽 18 處軍事古蹟與十大伴手禮門市地圖時',
    fileName: 'map.mp3',
    ytLibraryKeywords: 'Acoustic Folk / Harbor Travel Guitar',
    moodTag: '輕快漫遊',
    tempoBpm: 102,
  },
  {
    id: 'transit_walk',
    label: '雨都古蹟步道步行漫遊',
    sceneDesc: '選擇「步行」漫步砲台步道與老街時',
    fileName: 'transit_walk.mp3',
    ytLibraryKeywords: 'Lofi Rain / Gentle Walking Acoustic',
    moodTag: '細雨散策',
    tempoBpm: 84,
  },
  {
    id: 'transit_bus',
    label: '基隆市公車山海防線',
    sceneDesc: '搭乘「基隆市公車」串聯各砲台與門市時',
    fileName: 'transit_bus.mp3',
    ytLibraryKeywords: 'Chill Road Trip / Indie Pop Instrumental',
    moodTag: '濱海巴士',
    tempoBpm: 112,
  },
  {
    id: 'transit_taxi',
    label: '計程車快速直達砲台',
    sceneDesc: '搭乘「計程車」跳錶跨區移動時',
    fileName: 'transit_taxi.mp3',
    ytLibraryKeywords: 'Upbeat City Jazz / Funk Groove',
    moodTag: '都會爵士',
    tempoBpm: 128,
  },
  {
    id: 'streetview_mine',
    label: '軍事古蹟 360° 實景導覽',
    sceneDesc: '進入各砲台與要塞古蹟 360° 實景考證時',
    fileName: 'streetview_mine.mp3',
    ytLibraryKeywords: 'Historical Documentary / Ocean Wind Ambient',
    moodTag: '歷史紀實',
    tempoBpm: 72,
  },
  {
    id: 'mine_3d',
    label: '砲台射擊比賽熱血進行曲',
    sceneDesc: '在海防砲台瞄準海上移動目標射擊競賽時',
    fileName: 'cannon_match.mp3',
    ytLibraryKeywords: 'Naval Battle March / Action Percussion',
    moodTag: '海防射擊',
    tempoBpm: 136,
  },
  {
    id: 'trading_post',
    label: '基隆十大伴手禮兌換商街',
    sceneDesc: '瀏覽伴手禮折扣券中心與實體門市核銷時',
    fileName: 'souvenir_market.mp3',
    ytLibraryKeywords: 'Cheerful Market / Accordion / Acoustic Swing',
    moodTag: '歡樂市集',
    tempoBpm: 116,
  },
  {
    id: 'npc_dialog',
    label: '基隆文史導覽員訪談小調',
    sceneDesc: '與在地海防志工與導覽老師對話時',
    fileName: 'npc_dialog.mp3',
    ytLibraryKeywords: 'Warm Music Box / Traditional Folk',
    moodTag: '溫馨口述',
    tempoBpm: 80,
  },
  {
    id: 'battle',
    label: '要塞總演習高分衝刺',
    sceneDesc: '砲台射擊比賽最終 15 秒衝刺氛圍',
    fileName: 'battle.mp3',
    ytLibraryKeywords: 'Epic Action Battle / Energetic Rock Synth',
    moodTag: '熱血決戰',
    tempoBpm: 142,
  },
];

export const BGM_TRACK_MAP: Record<BgmZoneId, BgmTrackMeta> = BGM_TRACKS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<BgmZoneId, BgmTrackMeta>
);
