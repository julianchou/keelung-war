import { ToolDefinition, ToolId } from '../types/game';

export const TOOLS: ToolDefinition[] = [
  {
    id: 'flashlight',
    name: '戰備坑道手電筒',
    shortName: '坑道手電筒',
    englishName: 'Fortress Tactical Flashlight',
    icon: '🔦',
    color: '#F59E0B',
    summary: '在昏暗的地下彈藥庫、機槍碉堡與避彈壕溝中開啟聚光照明，顯露隱藏銘記與戰備通道。',
    usageTip: '切換為主動工具後移動滑鼠，強光束將驅散掩體黑暗並鎖定隱藏熱點。',
    historicalNote: '基隆要塞各砲台普遍設有防潮磚拱彈藥庫與地下坑道，照明是勘查工事不可或缺的裝備。',
  },
  {
    id: 'rangefinder',
    name: '光學測距與砲角儀',
    shortName: '光學測距儀',
    englishName: 'Coastal Artillery Rangefinder',
    icon: '🔭',
    color: '#10B981',
    summary: '量測海面射界距離、觀測所俯角與火砲射程，重現昔日基隆要塞的交叉火網配置。',
    usageTip: '對準觀測所、砲座射口或海防要道啟動測距，判讀射程與海防涵蓋範圍。',
    historicalNote: '日治時期基隆要塞觀測所配備光學測距儀，能將敵艦距離與方位即時通報給隱蔽砲座。',
  },
  {
    id: 'masonry_kit',
    name: '古蹟結構測繪鎚',
    shortName: '結構測繪鎚',
    englishName: 'Heritage Masonry Inspection Kit',
    icon: '📐',
    color: '#F97316',
    summary: '檢視清代條石砌築、日治混凝土弧形砲座與鋼鐵砲軌結構，紀錄不同時代築城工法。',
    usageTip: '點選砲座軌道、石砌城門或機槍堡牆面進行測繪紀錄。',
    historicalNote: '基隆砲台融合清代「抱山式」石城與日治「鐵筋混凝土」要塞建築，為全臺軍事建築活教材。',
  },
  {
    id: 'compass',
    name: '要塞方位羅盤',
    shortName: '方位羅盤',
    englishName: 'Fortress Azimuth Compass',
    icon: '🧭',
    color: '#3B82F6',
    summary: '精準校準 360° 射界方位角，依據文史導覽員提供的度數鎖定隱蔽砲座與海岸防線。',
    usageTip: '左右拖曳環景對準導覽手札記載的方位角，鎖定後即可發現隱藏軍事遺跡。',
    historicalNote: '從大武崙、白米甕到社寮東砲台與槓子寮，各座砲台皆依精確方位角互為犄角守衛基隆港。',
  },
  {
    id: 'uv_camera',
    name: '古蹟銘文 UV 相機',
    shortName: 'UV 勘察機',
    englishName: 'UV Heritage Survey Camera',
    icon: '📷',
    color: '#A855F7',
    summary: '拍攝軍事文化資產存證，並以紫外光濾鏡顯影風化的城門門額、碑文與日治番號刻字。',
    usageTip: '對準「海門天險」門額、清法戰爭碑石或司令部建築紋飾按快門還原歷史細節。',
    historicalNote: '基隆海風與酸雨使百年石碑字跡斑駁，光學增強可清晰還原清代與日治時期重要史料。',
  },
  {
    id: 'field_radio',
    name: '軍史無線電對講機',
    shortName: '無線電對講',
    englishName: 'Fortress Signal Radio',
    icon: '📻',
    color: '#EC4899',
    summary: '模擬基隆要塞司令部與各砲台之間的通話管與無線電信號，還原戰時指揮聯防指令。',
    usageTip: '在傳聲筒、指揮所或未具文資的秘境砲台遺址啟動通訊，解鎖聯防史料與任務點。',
    historicalNote: '槓子寮與白米甕砲台內皆留有金屬「通話管」遺跡，讓觀測所無需電力也能即時喊話指揮砲擊。',
  },
];

export const TOOL_MAP: Record<ToolId, ToolDefinition> = TOOLS.reduce(
  (acc, tool) => {
    acc[tool.id] = tool;
    return acc;
  },
  {} as Record<ToolId, ToolDefinition>
);

export const DEFAULT_EQUIPPED_TOOLS: ToolId[] = ['compass', 'uv_camera', 'rangefinder'];
