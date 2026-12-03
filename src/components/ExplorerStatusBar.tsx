import React from 'react';
import { Gift, Ticket, Trophy } from 'lucide-react';
import { AMMO_MAP } from '../data/souvenirs';
import { GameSaveState } from '../types/game';
import { sound } from '../utils/sound';

interface ExplorerStatusBarProps {
  gameState: GameSaveState;
  compact?: boolean;
  onOpenSouvenirExchange?: () => void;
  onOpenMyVouchers?: () => void;
  onQuickStartShooting?: () => void;
}

export const ExplorerStatusBar: React.FC<ExplorerStatusBarProps> = ({
  gameState,
  compact = false,
  onOpenSouvenirExchange,
  onOpenMyVouchers,
  onQuickStartShooting,
}) => {
  const activeVouchers = gameState.vouchers.filter((v) => !v.redeemedInStore).length;
  const ammo = AMMO_MAP[gameState.equippedAmmo];

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: compact ? 6 : 8,
        flexWrap: 'wrap',
        justifyContent: 'flex-end',
      }}
    >
      {/* 1. Shooting Competition Score Points */}
      <button
        type="button"
        onClick={() => {
          if (!onOpenSouvenirExchange) return;
          sound.playClick();
          onOpenSouvenirExchange();
        }}
        title="目前可用砲台射擊積分（點擊兌換基隆十大伴手禮折扣券！）"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: compact ? 5 : 7,
          background: 'linear-gradient(135deg, rgba(180, 83, 9, 0.94), rgba(15, 23, 42, 0.94))',
          border: '1.5px solid #f59e0b',
          padding: compact ? '5px 10px' : '7px 13px',
          borderRadius: 999,
          boxShadow: '0 4px 14px rgba(0,0,0,0.32)',
          fontSize: compact ? 11 : 12,
          fontWeight: 900,
          cursor: onOpenSouvenirExchange ? 'pointer' : 'default',
          backdropFilter: 'blur(8px)',
        }}
      >
        <Trophy size={compact ? 13 : 15} color="#fde047" />
        <span style={{ fontFamily: 'var(--font-mono)', color: '#fde047', whiteSpace: 'nowrap' }}>
          {gameState.scorePoints.toLocaleString()} 分
        </span>
        <span style={{ opacity: 0.45 }}>|</span>
        <span style={{ color: '#fbcfe8', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
          <Gift size={12} color="#f472b6" /> 換伴手禮券
        </span>
      </button>

      {/* 2. Active Physical Store Vouchers */}
      <button
        type="button"
        onClick={() => {
          if (!onOpenMyVouchers) return;
          sound.playClick();
          onOpenMyVouchers();
        }}
        title="查看已兌換之伴手禮電子折扣券並於實體店出示核銷"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: compact ? 5 : 7,
          background: 'linear-gradient(135deg, rgba(190, 24, 93, 0.92), rgba(15, 23, 42, 0.94))',
          border: '1.5px solid #f472b6',
          padding: compact ? '5px 10px' : '7px 13px',
          borderRadius: 999,
          boxShadow: '0 4px 14px rgba(0,0,0,0.32)',
          fontSize: compact ? 11 : 12,
          fontWeight: 800,
          color: '#fff',
          cursor: onOpenMyVouchers ? 'pointer' : 'default',
          backdropFilter: 'blur(8px)',
          whiteSpace: 'nowrap',
        }}
      >
        <Ticket size={compact ? 13 : 14} color="#fbcfe8" />
        <span>我的折扣券 ({activeVouchers})</span>
      </button>

      {/* 3. Equipped Cannon Ammo + Quick Launch Shooting Match */}
      {onQuickStartShooting && (
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onQuickStartShooting();
          }}
          title="立即啟動砲台射擊比賽，射擊海上移動目標賺積分！"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: compact ? 5 : 6,
            background: 'linear-gradient(135deg, #dc2626, #ea580c)',
            border: '1.5px solid #fde047',
            padding: compact ? '5px 10px' : '7px 13px',
            borderRadius: 999,
            boxShadow: '0 4px 16px rgba(220, 38, 38, 0.42)',
            fontSize: compact ? 11 : 12,
            fontWeight: 900,
            color: '#fff',
            whiteSpace: 'nowrap',
          }}
        >
          <span>🎯 砲台射擊賽</span>
          <span style={{ fontSize: 10, opacity: 0.9 }}>({ammo.icon})</span>
        </button>
      )}
    </div>
  );
};
