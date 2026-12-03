import React from 'react';
import { Map, X } from 'lucide-react';

interface FoldingMapModalProps {
  onClose: () => void;
}

export const FoldingMapModal: React.FC<FoldingMapModalProps> = ({ onClose }) => {
  return (
    <div className="modal-backdrop" onClick={onClose} style={{ zIndex: 2700 }}>
      <div
        className="panel-card"
        style={{
          width: 'min(1040px, 96vw)',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          border: '2px solid rgba(245, 158, 11, 0.55)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid rgba(148,163,184,0.22)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'rgba(15, 23, 42, 0.92)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Map size={20} color="#fbbf24" />
            <div>
              <div style={{ fontSize: 16, fontWeight: 900, color: '#fff' }}>
                《基隆軍事文化資產趴趴走路線》原版導覽地圖參考
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>
                收錄 13 處基隆市軍事文化古蹟、4 處未具法定文資砲台遺構（牛稠嶺、八尺門、公山尾、萬人頭）與瑞芳交界之深澳（四腳亭）砲台
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              background: 'rgba(148,163,184,0.18)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: 14, overflow: 'auto', flex: 1, background: '#070b12', textAlign: 'center' }}>
          <img
            src="./scenes/keelung_military_map.jpg"
            alt="基隆軍事文化資產趴趴走路線地圖"
            style={{
              width: '100%',
              height: 'auto',
              borderRadius: 12,
              border: '1px solid rgba(255,255,255,0.16)',
              boxShadow: '0 10px 32px rgba(0,0,0,0.55)',
            }}
          />
          <p style={{ marginTop: 10, fontSize: 12, color: '#fde68a', fontWeight: 700 }}>
            ⚠️ 貼心提醒：前往戶外軍事遺構參觀時，請衡量自身身體狀況並穿著防滑好走的合適服飾！
          </p>
        </div>
      </div>
    </div>
  );
};
