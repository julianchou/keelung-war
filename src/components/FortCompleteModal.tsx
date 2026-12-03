import React from 'react';
import { Award, Gift, Sparkles, Target, Trophy } from 'lucide-react';
import { FORT_MAP, FORT_SITES } from '../data/forts';

interface FortCompleteModalProps {
  fortId: string;
  completedCount: number;
  onStartShooting: (fortId: string) => void;
  onOpenSouvenirShop: () => void;
  onClose: () => void;
}

export const FortCompleteModal: React.FC<FortCompleteModalProps> = ({
  fortId,
  completedCount,
  onStartShooting,
  onOpenSouvenirShop,
  onClose,
}) => {
  const fort = FORT_MAP[fortId];
  if (!fort) return null;

  const isGrandVictory = completedCount >= FORT_SITES.length;

  return (
    <div className="modal-backdrop" onClick={onClose} style={{ zIndex: 2500 }}>
      <div
        className="panel-card"
        style={{
          width: 'min(540px, 100%)',
          padding: 28,
          textAlign: 'center',
          border: '2px solid #f59e0b',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
            margin: '0 auto 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 36px rgba(245, 158, 11, 0.55)',
          }}
        >
          {isGrandVictory ? <Trophy size={36} color="#fff" /> : <Award size={36} color="#fff" />}
        </div>

        <div style={{ fontSize: 12, fontWeight: 800, color: '#fbbf24', letterSpacing: '0.06em', marginBottom: 6 }}>
          {isGrandVictory
            ? '🏆 基隆 18 處軍事文化資產全制霸！'
            : `✨ 軍事文化導覽完成 (${completedCount}/${FORT_SITES.length})｜獎勵 +80 積分！`}
        </div>

        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 23, fontWeight: 900, marginBottom: 6 }}>
          {fort.name}
        </h2>
        <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 16 }}>
          主題《{fort.questTitle}》已圓滿完成！
        </div>

        <div
          style={{
            background: 'rgba(245, 158, 11, 0.14)',
            border: '1px solid rgba(245, 158, 11, 0.45)',
            borderRadius: 14,
            padding: 14,
            marginBottom: 14,
            textAlign: 'left',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 900, color: '#fde68a', marginBottom: 4 }}>
            <Sparkles size={15} /> 獲得軍事典藏徽章：{fort.relicName}
          </div>
          <p style={{ fontSize: 12, color: '#fef3c7', lineHeight: 1.55 }}>{fort.relicDescription}</p>
        </div>

        <p style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.65, textAlign: 'left', marginBottom: 18 }}>
          <strong style={{ color: '#fff' }}>📜 歷史檔案解鎖：</strong>
          {fort.historicalArchive}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button
            onClick={() => {
              onClose();
              onStartShooting(fort.id);
            }}
            style={{
              width: '100%',
              padding: '12px 18px',
              borderRadius: 999,
              background: 'linear-gradient(135deg, #dc2626, #ea580c)',
              color: '#fff',
              fontSize: 14,
              fontWeight: 900,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 7,
            }}
          >
            <Target size={16} /> 順勢挑戰【{fort.shortName}】砲台射擊比賽！
          </button>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => {
                onClose();
                onOpenSouvenirShop();
              }}
              style={{
                flex: 1,
                padding: '10px 14px',
                borderRadius: 999,
                background: 'linear-gradient(135deg, #ec4899, #f97316)',
                color: '#fff',
                fontSize: 13,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
            >
              <Gift size={14} /> 換伴手禮券
            </button>
            <button
              onClick={onClose}
              style={{
                flex: 1,
                padding: '10px 14px',
                borderRadius: 999,
                background: 'rgba(148,163,184,0.2)',
                color: '#e2e8f0',
                fontSize: 13,
                fontWeight: 800,
              }}
            >
              回到軍事地圖
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
