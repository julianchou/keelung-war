export interface NpcSceneMeta {
  npcId: string;
  sceneTitle: string;
  ambientCaption: string;
  photoUrl: string;
  fallbackPhotoUrl: string;
}

export const NPC_SCENES: Record<string, NpcSceneMeta> = {
  npc_hq_commander: {
    npcId: 'npc_hq_commander',
    sceneTitle: '基隆火車站・軍事文化資產導覽中心',
    ambientCaption: '港都海風伴隨船笛聲，展示桌上攤開著《基隆軍事文化資產趴趴走路線》摺頁地圖…',
    photoUrl: './scenes/landmarks/keelung_station.jpg',
    fallbackPhotoUrl: './scenes/landmarks/keelung_station.jpg',
  },
  npc_zhongzheng_guide: {
    npcId: 'npc_zhongzheng_guide',
    sceneTitle: '中正路・沙灣歷史文化園區導覽站',
    ambientCaption: '大沙灣海風吹過百年古樹與日式官邸屋簷，曉彤正整理清法戰爭與要塞司令部圖冊…',
    photoUrl: './scenes/keelung_road_harbor.jpg',
    fallbackPhotoUrl: './scenes/keelung_road_harbor.jpg',
  },
  npc_zhongshan_veteran: {
    npcId: 'npc_zhongshan_veteran',
    sceneTitle: '中山區太白莊・西岸海防觀景平台',
    ambientCaption: '遠方基隆嶼在蔚藍海面上清晰可見，忠伯指著白米甕四連砲座講述百年守港故事…',
    photoUrl: './scenes/landmarks/keelung_harbor_west.jpg',
    fallbackPhotoUrl: './scenes/landmarks/keelung_harbor_west.jpg',
  },
  npc_anle_hiker: {
    npcId: 'npc_anle_hiker',
    sceneTitle: '安樂區情人湖・大武崙砲台步道口',
    ambientCaption: '山嵐輕拂稜線步道，身穿防風外套的俊傑剛從大武崙山頂踏查回來…',
    photoUrl: './scenes/landmarks/dawulun_road.jpg',
    fallbackPhotoUrl: './scenes/landmarks/dawulun_road.jpg',
  },
  npc_renai_elder: {
    npcId: 'npc_renai_elder',
    sceneTitle: '仁愛區廟口商圈・獅球嶺登山入口',
    ambientCaption: '廟口飄來百年餅舖的鳳梨酥與咖哩餅香氣，添財伯笑著指往上方獅球嶺古砲台…',
    photoUrl: './scenes/landmarks/renai_shiqiuling.jpg',
    fallbackPhotoUrl: './scenes/landmarks/renai_shiqiuling.jpg',
  },
  npc_xinyi_student: {
    npcId: 'npc_xinyi_student',
    sceneTitle: '信義區田寮河畔・東岸砲台縱走集合點',
    ambientCaption: '微雨落在田寮河水面，海大志工宇辰拿著槓子寮通話管結構圖向你揮手…',
    photoUrl: './scenes/landmarks/tianliao_river.jpg',
    fallbackPhotoUrl: './scenes/landmarks/tianliao_river.jpg',
  },
};
