import React, { useState } from 'react';
import { Award, BookOpen, Compass, MapPin, Target, X } from 'lucide-react';
import { FORT_MAP, FORT_SITES } from '../data/forts';
import { CLUES } from '../data/routesAndNpcs';
import { TOOL_MAP } from '../data/tools';
import { GameSaveState } from '../types/game';
import { sound } from '../utils/sound';

interface ClueNotebookProps {
  gameState: GameSaveState;
  onJumpToFort: (fortId: string) => void;
  onStartFortShooting: (fortId: string) => void;
  onClose: () => void;
}

export const ClueNotebook: React.FC<ClueNotebookProps> = ({
  gameState,
  onJumpToFort,
  onStartFortShooting,
  onClose,
}) => {
  const [tab, setTab] = useState<'forts' | 'clues' | 'relics'>('forts');

  const unlockedClues = CLUES.filter((c) => gameState.unlockedClueIds.includes(c.id));

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="panel-card"
        style={{ width: 'min(860px, 100%)', maxHeight: '88vh', display: 'flex', flexDirection: 'column' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 22px',
            borderBottom: '1px solid rgba(148,163,184,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BookOpen size={20} color="#60a5fa" />
            <div>
              <div style={{ fontSize: 18, fontWeight: 900 }}>基隆軍事文化資產導覽手札</div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>
                已完成導覽 {gameState.completedFortIds.length}/{FORT_SITES.length} 處｜已收集線索 {unlockedClues.length}/{CLUES.length}｜累計射擊積分 {gameState.lifetimePoints.toLocaleString()} 分
              </div>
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

        {/* Tabs */}
        <div
          style={{
            display: 'flex',
            gap: 8,
            padding: '12px 20px 0',
            borderBottom: '1px solid rgba(148,163,184,0.18)',
            overflowX: 'auto',
          }}
        >
          {(
            [
              { id: 'forts', label: `🏰 基隆 18 處軍事文化資產 (${gameState.completedFortIds.length}/${FORT_SITES.length})` },
              { id: 'clues', label: `💬 導覽員提示線索 (${unlockedClues.length})` },
              { id: 'relics', label: `🏅 軍事典藏徽章 (${gameState.collectedRelicFortIds.length}/${FORT_SITES.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => {
                sound.playClick();
                setTab(t.id);
              }}
              style={{
                padding: '9px 14px',
                borderBottom: tab === t.id ? '3px solid #f59e0b' : '3px solid transparent',
                color: tab === t.id ? '#fbbf24' : '#94a3b8',
                fontWeight: 800,
                fontSize: 13,
                whiteSpace: 'nowrap',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div style={{ padding: 20, overflowY: 'auto', flex: 1 }}>
          {tab === 'forts' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 12 }}>
              {FORT_SITES.map((fort) => {
                const done = gameState.completedFortIds.includes(fort.id);
                const doneSteps = fort.steps.filter((s) => gameState.completedStepIds.includes(s.id)).length;
                const best = gameState.fortBestScores[fort.id] || 0;
                return (
                  <div
                    key={fort.id}
                    style={{
                      padding: 14,
                      borderRadius: 14,
                      background: done ? 'rgba(20, 83, 45, 0.25)' : 'rgba(30, 41, 59, 0.72)',
                      border: `1px solid ${done ? '#4ade80' : 'rgba(148,163,184,0.22)'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <div>
                        <div style={{ fontSize: 11, color: '#94a3b8' }}>
                          {fort.code}｜{fort.district}｜{fort.heritageStatus}｜{fort.defenseLine}
                        </div>
                        <div style={{ fontSize: 15, fontWeight: 900, color: '#fff', marginTop: 2 }}>{fort.name}</div>
                      </div>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          padding: '3px 8px',
                          borderRadius: 999,
                          background: done ? '#16a34a' : '#d97706',
                          color: '#fff',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {done ? '✓ 已完成' : `${doneSteps}/${fort.steps.length}`}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.5 }}>{fort.questBrief}</div>
                    {best > 0 && (
                      <div style={{ fontSize: 11, color: '#fde047', fontWeight: 800, fontFamily: 'var(--font-mono)' }}>
                        🏆 砲台射擊最高紀錄：{best} 分
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                      <button
                        onClick={() => {
                          sound.playClick();
                          onJumpToFort(fort.id);
                          onClose();
                        }}
                        style={{
                          flex: 1,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 5,
                          padding: '7px 10px',
                          borderRadius: 999,
                          background: 'rgba(26, 115, 232, 0.22)',
                          border: '1px solid #3b82f6',
                          color: '#93c5fd',
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        <MapPin size={13} /> 地圖定位
                      </button>
                      <button
                        onClick={() => {
                          sound.playClick();
                          onClose();
                          onStartFortShooting(fort.id);
                        }}
                        style={{
                          flex: 1,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 5,
                          padding: '7px 10px',
                          borderRadius: 999,
                          background: 'linear-gradient(135deg, #dc2626, #ea580c)',
                          color: '#fff',
                          fontSize: 12,
                          fontWeight: 800,
                        }}
                      >
                        <Target size={13} /> 砲台射擊賽
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'clues' && (
            <>
              {unlockedClues.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8' }}>
                  <div style={{ fontSize: 36, marginBottom: 10 }}>📝</div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: '#e2e8f0', marginBottom: 6 }}>
                    尚未記錄任何導覽員提示
                  </div>
                  <p style={{ fontSize: 13 }}>
                    點擊地圖上的「💬」文史導覽員據點並對話，重要砲台方位角與歷史解謎線索將自動收錄在此！
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {unlockedClues.map((clue) => {
                    const fort = FORT_MAP[clue.fortId];
                    const tool = clue.recommendedTool ? TOOL_MAP[clue.recommendedTool] : null;
                    return (
                      <div
                        key={clue.id}
                        style={{
                          padding: 14,
                          borderRadius: 14,
                          background: 'rgba(30, 41, 59, 0.72)',
                          border: '1px solid rgba(148,163,184,0.22)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
                          <div style={{ fontSize: 14, fontWeight: 900, color: '#fde68a' }}>{clue.title}</div>
                          <span style={{ fontSize: 11, color: '#93c5fd', fontWeight: 700 }}>
                            來源：{clue.sourceNpcName}
                          </span>
                        </div>
                        <p style={{ fontSize: 13, color: '#e2e8f0', lineHeight: 1.6 }}>{clue.content}</p>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10, alignItems: 'center' }}>
                          {fort && (
                            <span style={{ fontSize: 11, padding: '3px 9px', borderRadius: 999, background: 'rgba(234,88,12,0.2)', color: '#fdba74', fontWeight: 700 }}>
                              🏰 {fort.name}
                            </span>
                          )}
                          {tool && (
                            <span style={{ fontSize: 11, padding: '3px 9px', borderRadius: 999, background: 'rgba(59,130,246,0.2)', color: '#bfdbfe', fontWeight: 700 }}>
                              建議裝備：{tool.icon} {tool.name}
                            </span>
                          )}
                          {clue.bearingHint !== undefined && (
                            <span style={{ fontSize: 11, padding: '3px 9px', borderRadius: 999, background: 'rgba(16,185,129,0.2)', color: '#6ee7b7', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <Compass size={12} /> 目標方位：{clue.bearingHint}°
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === 'relics' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              {FORT_SITES.map((fort) => {
                const collected = gameState.collectedRelicFortIds.includes(fort.id);
                return (
                  <div
                    key={fort.id}
                    style={{
                      padding: 14,
                      borderRadius: 14,
                      background: collected
                        ? 'linear-gradient(145deg, rgba(245, 158, 11, 0.18), rgba(15, 23, 42, 0.9))'
                        : 'rgba(15, 23, 42, 0.6)',
                      border: `1px solid ${collected ? '#f59e0b' : 'rgba(148,163,184,0.16)'}`,
                      opacity: collected ? 1 : 0.55,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <Award size={18} color={collected ? '#fbbf24' : '#64748b'} />
                      <div style={{ fontSize: 13, fontWeight: 900, color: collected ? '#fef3c7' : '#94a3b8' }}>
                        {collected ? fort.relicName : '尚未解鎖軍事徽章'}
                      </div>
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 4 }}>
                      {fort.district}・{fort.shortName}
                    </div>
                    <p style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.5 }}>
                      {collected ? fort.relicDescription : '完成此軍事文化資產之 360° 實景導覽即可獲得徽章與 +80 額外積分！'}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
