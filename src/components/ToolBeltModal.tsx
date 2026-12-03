import React from 'react';
import { Check, Unlock, Wrench, X } from 'lucide-react';
import { TOOLS } from '../data/tools';
import { ToolId } from '../types/game';
import { sound } from '../utils/sound';

interface ToolBeltModalProps {
  equippedTools: ToolId[];
  maxToolSlots: number;
  onToggleTool: (toolId: ToolId) => void;
  onToggleMaxSlots: () => void;
  onClose: () => void;
}

export const ToolBeltModal: React.FC<ToolBeltModalProps> = ({
  equippedTools,
  maxToolSlots,
  onToggleTool,
  onToggleMaxSlots,
  onClose,
}) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="panel-card"
        style={{ width: 'min(780px, 100%)', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid rgba(148,163,184,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 18, fontWeight: 900 }}>
              <Wrench size={20} color="#f59e0b" />
              <span>導覽勘查裝備整備室（已選 {equippedTools.length} / {maxToolSlots} 件）</span>
            </div>
            <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 3 }}>
              依據沿途文史導覽員給你的提示挑選適合該軍事古蹟的勘查工具；隨時皆可開啟裝備箱調整配置。
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              background: 'rgba(148,163,184,0.16)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Tools Grid */}
        <div
          style={{
            padding: 20,
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 12,
          }}
        >
          {TOOLS.map((tool) => {
            const isEquipped = equippedTools.includes(tool.id);
            const fullAndNotEquipped = !isEquipped && equippedTools.length >= maxToolSlots;

            return (
              <button
                key={tool.id}
                onClick={() => {
                  sound.playClick();
                  onToggleTool(tool.id);
                }}
                style={{
                  textAlign: 'left',
                  padding: 14,
                  borderRadius: 14,
                  background: isEquipped
                    ? `linear-gradient(145deg, ${tool.color}28, rgba(15, 23, 42, 0.96))`
                    : 'rgba(30, 41, 59, 0.6)',
                  border: isEquipped ? `2px solid ${tool.color}` : '1.5px solid rgba(148,163,184,0.22)',
                  opacity: fullAndNotEquipped ? 0.62 : 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 26 }}>{tool.icon}</span>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: '#fff' }}>{tool.name}</div>
                      <div style={{ fontSize: 10, color: '#94a3b8' }}>{tool.englishName}</div>
                    </div>
                  </div>
                  <div
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      background: isEquipped ? tool.color : 'rgba(148,163,184,0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fff',
                      flexShrink: 0,
                    }}
                  >
                    {isEquipped && <Check size={14} strokeWidth={3} />}
                  </div>
                </div>

                <p style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.5 }}>{tool.summary}</p>
                <div
                  style={{
                    fontSize: 11,
                    color: '#94a3b8',
                    background: 'rgba(15, 23, 42, 0.65)',
                    padding: '6px 8px',
                    borderRadius: 8,
                    lineHeight: 1.45,
                  }}
                >
                  📜 {tool.historicalNote}
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '14px 20px',
            borderTop: '1px solid rgba(148,163,184,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            background: 'rgba(9, 14, 22, 0.85)',
          }}
        >
          <button
            onClick={() => {
              sound.playClick();
              onToggleMaxSlots();
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              borderRadius: 999,
              background: maxToolSlots === 6 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(59, 130, 246, 0.16)',
              border: `1px solid ${maxToolSlots === 6 ? '#10b981' : '#3b82f6'}`,
              color: maxToolSlots === 6 ? '#6ee7b7' : '#93c5fd',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            <Unlock size={14} />
            <span>
              {maxToolSlots === 6 ? '目前：全 6 件自由攜帶模式（點此切回 3 件策略模式）' : '想輕鬆遊玩？點此解鎖「全 6 件裝備同時攜帶」'}
            </span>
          </button>

          <button
            onClick={onClose}
            style={{
              padding: '10px 24px',
              borderRadius: 999,
              background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
              color: '#fff',
              fontSize: 14,
              fontWeight: 800,
            }}
          >
            完成整備，出發探險！
          </button>
        </div>
      </div>
    </div>
  );
};
