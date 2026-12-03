import React from 'react';
import { Compass, Gift, Map, Play, RotateCcw, Sparkles, Target } from 'lucide-react';
import { FORT_SITES } from '../data/forts';
import { SOUVENIR_STORES } from '../data/souvenirs';

interface StartScreenProps {
  hasSavedProgress: boolean;
  completedFortsCount: number;
  currentPoints: number;
  vouchersCount: number;
  onStartGame: () => void;
  onResetAndStart: () => void;
  onViewFoldingMap: () => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  hasSavedProgress,
  completedFortsCount,
  currentPoints,
  vouchersCount,
  onStartGame,
  onResetAndStart,
  onViewFoldingMap,
}) => {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 3000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        background: '#080c14',
        overflowY: 'auto',
      }}
    >
      {/* Atmospheric Military Map Background */}
      <img
        src="./scenes/keelung_military_map.jpg"
        alt="基隆軍事文化資產趴趴走路線地圖背景"
        style={{
          position: 'fixed',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          opacity: 0.28,
          filter: 'blur(2px) contrast(1.08)',
        }}
      />
      <div
        style={{
          position: 'fixed',
          inset: 0,
          background:
            'radial-gradient(circle at 50% 35%, rgba(15, 23, 42, 0.48) 0%, rgba(7, 11, 18, 0.94) 80%)',
        }}
      />

      <div
        className="panel-card"
        style={{
          position: 'relative',
          zIndex: 10,
          width: 'min(820px, 100%)',
          padding: '28px 28px',
          border: '1.5px solid rgba(245, 158, 11, 0.45)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 12,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '5px 14px',
              borderRadius: 999,
              background: 'rgba(245, 158, 11, 0.16)',
              border: '1px solid rgba(245, 158, 11, 0.45)',
              color: '#fcd34d',
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            <Sparkles size={14} /> 基隆軍事文化資產趴趴走路線・互動實景導覽 × 砲台射擊
          </div>

          <button
            onClick={onViewFoldingMap}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 12px',
              borderRadius: 999,
              background: 'rgba(59, 130, 246, 0.2)',
              border: '1px solid rgba(96, 165, 250, 0.5)',
              color: '#bfdbfe',
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            <Map size={14} /> 查看原版軍事摺頁地圖
          </button>
        </div>

        <h1
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: 'clamp(26px, 4.8vw, 42px)',
            fontWeight: 900,
            lineHeight: 1.2,
            letterSpacing: '0.02em',
            background: 'linear-gradient(135deg, #fffbeb 0%, #fbbf24 55%, #f97316 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: 10,
          }}
        >
          基隆要塞紀行：軍事文化導覽 × 砲台射擊賽
        </h1>

        <p style={{ fontSize: 14, color: '#cbd5e1', lineHeight: 1.7, marginBottom: 18 }}>
          基隆自十七世紀便是扼守北臺灣的海防要港！本地圖依循《基隆軍事文化資產趴趴走路線》完整收錄 <strong>{FORT_SITES.length} 處</strong>砲台與軍事文化資產（含 13 處古蹟與文化園區、牛稠嶺／八尺門／公山尾／萬人頭等 4 處遺構與深澳四腳亭砲台），並在地圖精準標註 <strong>{SOUVENIR_STORES.length} 家基隆十大伴手禮實體門市</strong>。
          登上任一座砲台參加「<strong>砲台射擊比賽</strong>」，瞄準海上移動目標贏取積分，立即兌換伴手禮電子折扣券至實體店核銷！
        </p>

        {/* Feature Highlights */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: 10,
            marginBottom: 20,
          }}
        >
          {[
            {
              icon: <Compass size={18} color="#fbbf24" />,
              title: `${FORT_SITES.length} 處軍事古蹟導覽`,
              desc: '大武崙、白米甕、二沙灣、槓子寮、要塞司令部全收錄',
            },
            {
              icon: <Target size={18} color="#ef4444" />,
              title: '砲台射擊比賽賺積分',
              desc: '瞄準海上移動靶船／快艇／黃金旗艦，連擊最高 3x 加分',
            },
            {
              icon: <Gift size={18} color="#ec4899" />,
              title: '積分換伴手禮折扣券',
              desc: '滿 100 分即換 QR 電子折扣券，直接出示實體門市核銷',
            },
            {
              icon: <Map size={18} color="#60a5fa" />,
              title: `標註 ${SOUVENIR_STORES.length} 大伴手禮門市`,
              desc: '連珍、李鵠、泉利米香、心干寶貝等真實地址一鍵導航',
            },
          ].map((item, i) => (
            <div
              key={i}
              style={{
                background: 'rgba(30, 41, 59, 0.76)',
                border: '1px solid rgba(148,163,184,0.22)',
                borderRadius: 12,
                padding: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800, fontSize: 13, marginBottom: 4 }}>
                {item.icon}
                <span>{item.title}</span>
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8', lineHeight: 1.45 }}>{item.desc}</div>
            </div>
          ))}
        </div>

        {/* Saved Progress Summary */}
        {hasSavedProgress && (
          <div
            style={{
              marginBottom: 18,
              padding: '10px 14px',
              borderRadius: 12,
              background: 'rgba(22, 163, 74, 0.14)',
              border: '1px solid rgba(74, 222, 128, 0.35)',
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              fontSize: 12,
              color: '#bbf7d0',
              fontWeight: 800,
            }}
          >
            <span>🏰 已完成導覽：{completedFortsCount} / {FORT_SITES.length} 處軍事據點</span>
            <span>🏆 可用射擊積分：{currentPoints.toLocaleString()} 分</span>
            <span>🎟️ 已兌換伴手禮券：{vouchersCount} 張</span>
          </div>
        )}

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            onClick={onStartGame}
            style={{
              flex: '1 1 260px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: '14px 24px',
              borderRadius: 999,
              background: 'linear-gradient(135deg, #f59e0b, #dc2626)',
              color: '#fff',
              fontSize: 16,
              fontWeight: 900,
              boxShadow: '0 8px 26px rgba(220, 38, 38, 0.45)',
            }}
          >
            <Play size={18} fill="currentColor" />
            <span>
              {hasSavedProgress
                ? `繼續基隆軍事趴趴走（積分 ${currentPoints} 分）`
                : '出發！展開基隆軍事文化導覽與砲台射擊賽'}
            </span>
          </button>

          {hasSavedProgress && (
            <button
              onClick={onResetAndStart}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '13px 18px',
                borderRadius: 999,
                background: 'rgba(30, 41, 59, 0.9)',
                border: '1px solid rgba(148,163,184,0.35)',
                color: '#cbd5e1',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              <RotateCcw size={15} />
              <span>重新開始</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
