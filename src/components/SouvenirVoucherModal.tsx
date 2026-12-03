import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  Gift,
  MapPin,
  Navigation,
  Phone,
  QrCode,
  Sparkles,
  Store,
  Ticket,
  Trophy,
  X,
} from 'lucide-react';
import { SOUVENIR_STORES, SOUVENIR_STORE_MAP, VOUCHER_TIERS } from '../data/souvenirs';
import { RedeemedVoucher, VoucherTier } from '../types/game';
import { sound } from '../utils/sound';

interface SouvenirVoucherModalProps {
  scorePoints: number;
  lifetimePoints: number;
  vouchers: RedeemedVoucher[];
  initialTab?: 'exchange' | 'my_vouchers' | 'stores';
  preselectedStoreId?: string | null;
  currentNodeId: string;
  onExchangeVoucher: (storeId: string, tier: VoucherTier) => void;
  onRedeemVoucherInStore: (voucherId: string) => void;
  onLocateStoreOnMap: (storeNodeId: string) => void;
  onEnterStoreStreetView: (storeId: string, storeNodeId: string) => void;
  onClose: () => void;
}

/** Deterministic mini QR-style matrix SVG derived from voucher code */
const VoucherQrSvg: React.FC<{ code: string; redeemed: boolean }> = ({ code, redeemed }) => {
  const cells = useMemo(() => {
    const size = 11;
    const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
    let hash = 2166136261;
    for (let i = 0; i < code.length; i++) {
      hash ^= code.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          grid[r0 + r][c0 + c] = r === 0 || r === 2 || c === 0 || c === 2 || (r === 1 && c === 1);
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 3);
    drawFinder(size - 3, 0);

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inFinder =
          (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
        if (inFinder) continue;
        hash = Math.imul(hash ^ (r * 31 + c * 17), 2246822519);
        grid[r][c] = ((hash >>> 15) & 1) === 1;
      }
    }
    return grid;
  }, [code]);

  return (
    <div
      style={{
        width: 82,
        height: 82,
        padding: 6,
        borderRadius: 10,
        background: '#ffffff',
        opacity: redeemed ? 0.45 : 1,
        flexShrink: 0,
        position: 'relative',
      }}
    >
      <svg viewBox="0 0 11 11" width="70" height="70" shapeRendering="crispEdges">
        {cells.map((row, r) =>
          row.map((on, c) =>
            on ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0f172a" /> : null
          )
        )}
      </svg>
    </div>
  );
};

export const SouvenirVoucherModal: React.FC<SouvenirVoucherModalProps> = ({
  scorePoints,
  lifetimePoints,
  vouchers,
  initialTab = 'exchange',
  preselectedStoreId = null,
  currentNodeId,
  onExchangeVoucher,
  onRedeemVoucherInStore,
  onLocateStoreOnMap,
  onEnterStoreStreetView,
  onClose,
}) => {
  const [tab, setTab] = useState<'exchange' | 'my_vouchers' | 'stores'>(initialTab);
  const [selectedStoreId, setSelectedStoreId] = useState<string>(
    preselectedStoreId || SOUVENIR_STORES[0].id
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmRedeemId, setConfirmRedeemId] = useState<string | null>(null);

  const selectedStore = SOUVENIR_STORE_MAP[selectedStoreId] || SOUVENIR_STORES[0];
  const activeVouchersCount = vouchers.filter((v) => !v.redeemedInStore).length;

  const handleExchange = (tier: VoucherTier) => {
    if (scorePoints < tier.pointsCost) return;
    sound.playCoinSell();
    onExchangeVoucher(selectedStore.id, tier);
    setNotice(
      `🎉 兌換成功！已獲得「${selectedStore.name}」${tier.badge} 實體門市電子折扣券，可至「我的折扣券」出示核銷！`
    );
    setTab('my_vouchers');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="panel-card"
        style={{
          width: 'min(920px, 100%)',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          border: '1.5px solid rgba(236, 72, 153, 0.45)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 22px',
            background: 'linear-gradient(135deg, rgba(190, 24, 93, 0.36), rgba(234, 88, 12, 0.28))',
            borderBottom: '1px solid rgba(148,163,184,0.22)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: 14,
                background: 'linear-gradient(135deg, #ec4899, #f97316)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 16px rgba(236, 72, 153, 0.4)',
              }}
            >
              <Gift size={24} color="#fff" />
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 900, color: '#fff' }}>
                基隆十大伴手禮・積分兌換折扣券＆實體門市核銷中心
              </div>
              <div style={{ fontSize: 12, color: '#fbcfe8', marginTop: 2 }}>
                用砲台射擊比賽與軍事古蹟導覽積分，兌換基隆十大伴手禮實體店專屬折扣券！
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

        {/* Points Summary Strip */}
        <div
          style={{
            padding: '10px 22px',
            background: 'rgba(15, 23, 42, 0.86)',
            borderBottom: '1px solid rgba(148,163,184,0.16)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>目前可用射擊積分</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: '#fde047', fontFamily: 'var(--font-mono)', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Trophy size={18} color="#f59e0b" /> {scorePoints.toLocaleString()} 分
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>歷史累計總積分</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#cbd5e1', fontFamily: 'var(--font-mono)', marginTop: 3 }}>
                {lifetimePoints.toLocaleString()} 分
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>可使用之門市折扣券</div>
              <div style={{ fontSize: 16, fontWeight: 900, color: '#f472b6', fontFamily: 'var(--font-mono)', marginTop: 3 }}>
                {activeVouchersCount} 張（累計 {vouchers.length} 張）
              </div>
            </div>
          </div>

          <div style={{ fontSize: 11, color: '#fde68a', background: 'rgba(245,158,11,0.14)', border: '1px solid rgba(245,158,11,0.35)', padding: '6px 12px', borderRadius: 999 }}>
            💡 前往任一砲台參加「🎯 砲台射擊比賽」即可快速刷積分！
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          style={{
            display: 'flex',
            gap: 8,
            padding: '10px 20px 0',
            borderBottom: '1px solid rgba(148,163,184,0.18)',
            overflowX: 'auto',
          }}
        >
          {(
            [
              { id: 'exchange', label: '🎁 積分兌換折扣券' },
              { id: 'my_vouchers', label: `🎟️ 我的折扣券・實體店核銷 (${activeVouchersCount})` },
              { id: 'stores', label: '🏪 基隆十大伴手禮實體門市地圖 (10)' },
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
                borderBottom: tab === t.id ? '3px solid #ec4899' : '3px solid transparent',
                color: tab === t.id ? '#f9a8d4' : '#94a3b8',
                fontWeight: 900,
                fontSize: 13,
                whiteSpace: 'nowrap',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content Body */}
        <div style={{ padding: 20, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {notice && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 12,
                background: 'rgba(22, 163, 74, 0.2)',
                border: '1px solid #4ade80',
                color: '#bbf7d0',
                fontSize: 13,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Sparkles size={16} color="#4ade80" /> {notice}
            </div>
          )}

          {/* TAB 1: EXCHANGE POINTS FOR VOUCHER */}
          {tab === 'exchange' && (
            <>
              <div>
                <div style={{ fontSize: 13, fontWeight: 900, color: '#fbcfe8', marginBottom: 8 }}>
                  步驟 1：選擇欲前往兌換的【基隆十大伴手禮】實體門市
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(162px, 1fr))',
                    gap: 8,
                  }}
                >
                  {SOUVENIR_STORES.map((store) => {
                    const active = selectedStoreId === store.id;
                    return (
                      <button
                        key={store.id}
                        onClick={() => {
                          sound.playClick();
                          setSelectedStoreId(store.id);
                        }}
                        style={{
                          padding: '9px 10px',
                          borderRadius: 12,
                          textAlign: 'left',
                          background: active ? 'rgba(236, 72, 153, 0.22)' : 'rgba(30, 41, 59, 0.72)',
                          border: active ? `2px solid ${store.accentColor}` : '1px solid rgba(148,163,184,0.22)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        <span style={{ fontSize: 22 }}>{store.emoji}</span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 12, fontWeight: 900, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {store.rank}. {store.shortName}
                          </div>
                          <div style={{ fontSize: 10, color: '#cbd5e1', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {store.district}・{store.signatureItems[0]}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Store Info Banner */}
              <div
                style={{
                  padding: 14,
                  borderRadius: 14,
                  background: 'rgba(30, 41, 59, 0.85)',
                  border: `1.5px solid ${selectedStore.accentColor}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <div style={{ flex: '1 1 360px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 24 }}>{selectedStore.emoji}</span>
                    <span style={{ fontSize: 16, fontWeight: 900, color: '#fff' }}>{selectedStore.name}</span>
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 999, background: 'rgba(236,72,153,0.2)', color: '#f9a8d4', fontWeight: 800 }}>
                      基隆十大伴手禮 #{selectedStore.rank}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: '#fde68a', fontWeight: 700, marginBottom: 4 }}>
                    📍 實體門市：{selectedStore.address}｜⏰ {selectedStore.hours}
                  </div>
                  <div style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.5 }}>
                    招牌必買：{selectedStore.signatureItems.join('、')} — {selectedStore.story}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    onClick={() => {
                      sound.playClick();
                      onEnterStoreStreetView(selectedStore.id, selectedStore.nodeId);
                      onClose();
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '9px 14px',
                      borderRadius: 999,
                      background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
                      color: '#fff',
                      fontSize: 12,
                      fontWeight: 900,
                    }}
                  >
                    <Eye size={14} /> 360° 門市實景
                  </button>
                  <button
                    onClick={() => {
                      sound.playClick();
                      onLocateStoreOnMap(selectedStore.nodeId);
                      onClose();
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '9px 14px',
                      borderRadius: 999,
                      background: '#1a73e8',
                      color: '#fff',
                      fontSize: 12,
                      fontWeight: 800,
                    }}
                  >
                    <MapPin size={14} /> 在地圖標註門市
                  </button>
                </div>
              </div>

              {/* Step 2: Select Discount Tier */}
              <div>
                <div style={{ fontSize: 13, fontWeight: 900, color: '#fde68a', marginBottom: 8 }}>
                  步驟 2：選擇積分折扣券方案（立即生成實體門市專屬 QR 核銷券）
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
                  {VOUCHER_TIERS.map((tier) => {
                    const canAfford = scorePoints >= tier.pointsCost;
                    return (
                      <div
                        key={tier.id}
                        style={{
                          padding: 15,
                          borderRadius: 14,
                          background: 'rgba(15, 23, 42, 0.85)',
                          border: `1.5px solid ${canAfford ? tier.color : 'rgba(148,163,184,0.2)'}`,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                          <div>
                            <div style={{ fontSize: 11, fontWeight: 900, color: tier.color }}>{tier.badge}</div>
                            <div style={{ fontSize: 15, fontWeight: 900, color: '#fff', marginTop: 2 }}>{tier.name}</div>
                          </div>
                          <span
                            style={{
                              padding: '4px 10px',
                              borderRadius: 999,
                              background: 'rgba(245,158,11,0.18)',
                              color: '#fde047',
                              fontFamily: 'var(--font-mono)',
                              fontSize: 13,
                              fontWeight: 900,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {tier.pointsCost} 分
                          </span>
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 800, color: '#86efac' }}>{tier.discountLabel}</div>
                        <div style={{ fontSize: 11, color: '#94a3b8' }}>使用門檻：{tier.minSpendText}</div>
                        <p style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.5 }}>{tier.description}</p>
                        <button
                          disabled={!canAfford}
                          onClick={() => handleExchange(tier)}
                          style={{
                            marginTop: 'auto',
                            width: '100%',
                            padding: '10px 14px',
                            borderRadius: 999,
                            background: canAfford
                              ? `linear-gradient(135deg, ${tier.color}, #ea580c)`
                              : 'rgba(71, 85, 105, 0.48)',
                            color: '#fff',
                            fontSize: 13,
                            fontWeight: 900,
                            opacity: canAfford ? 1 : 0.55,
                            cursor: canAfford ? 'pointer' : 'not-allowed',
                          }}
                        >
                          {canAfford
                            ? `🎟️ 以 ${tier.pointsCost} 積分兌換【${selectedStore.shortName}】折扣券`
                            : `積分尚差 ${tier.pointsCost - scorePoints} 分（快去打砲台比賽！）`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* TAB 2: MY REDEEMED VOUCHERS (FOR PHYSICAL STORE REDEMPTION) */}
          {tab === 'my_vouchers' && (
            <>
              {vouchers.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '44px 20px', color: '#94a3b8' }}>
                  <div style={{ fontSize: 44, marginBottom: 10 }}>🎟️</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: '#e2e8f0', marginBottom: 6 }}>
                    尚未兌換任何伴手禮折扣券
                  </div>
                  <p style={{ fontSize: 13, marginBottom: 16 }}>
                    先到任一座基隆砲台參加「🎯 砲台射擊比賽」擊中海上移動目標賺取積分，滿 100 分即可兌換實體門市折扣券！
                  </p>
                  <button
                    onClick={() => setTab('exchange')}
                    style={{
                      padding: '10px 18px',
                      borderRadius: 999,
                      background: 'linear-gradient(135deg, #ec4899, #f97316)',
                      color: '#fff',
                      fontSize: 13,
                      fontWeight: 900,
                    }}
                  >
                    前往挑選伴手禮折扣券
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {vouchers.map((v) => {
                    const store = SOUVENIR_STORE_MAP[v.storeId];
                    const isHere = store && currentNodeId === store.nodeId;
                    const expDate = new Date(v.expiresAt).toLocaleDateString('zh-TW');
                    const isConfirming = confirmRedeemId === v.id;

                    return (
                      <div
                        key={v.id}
                        style={{
                          padding: 16,
                          borderRadius: 16,
                          background: v.redeemedInStore
                            ? 'rgba(30, 41, 59, 0.55)'
                            : 'linear-gradient(135deg, rgba(30, 41, 59, 0.94), rgba(88, 28, 135, 0.28))',
                          border: v.redeemedInStore
                            ? '1.5px dashed rgba(148,163,184,0.35)'
                            : '2px solid #f472b6',
                          display: 'flex',
                          gap: 14,
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          position: 'relative',
                        }}
                      >
                        <VoucherQrSvg code={v.code} redeemed={v.redeemedInStore} />

                        <div style={{ flex: '1 1 280px', minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                            <span style={{ fontSize: 18 }}>{v.storeEmoji}</span>
                            <span style={{ fontSize: 16, fontWeight: 900, color: '#fff' }}>{v.storeName}</span>
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 900,
                                padding: '2px 9px',
                                borderRadius: 999,
                                background: v.redeemedInStore ? '#475569' : '#16a34a',
                                color: '#fff',
                              }}
                            >
                              {v.redeemedInStore ? '✓ 已於實體店核銷' : '可使用・實體門市專屬'}
                            </span>
                            {isHere && !v.redeemedInStore && (
                              <span style={{ fontSize: 11, fontWeight: 900, color: '#fde047' }}>
                                📍 你目前就在本店門口！
                              </span>
                            )}
                          </div>

                          <div style={{ fontSize: 14, fontWeight: 900, color: '#fde047', marginBottom: 3 }}>
                            <Ticket size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 5 }} />
                            {v.discountLabel}
                          </div>
                          <div style={{ fontSize: 12, color: '#cbd5e1', marginBottom: 4 }}>
                            📍 兌換實體門市：{v.storeAddress}
                          </div>
                          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: 11, color: '#94a3b8' }}>
                            <span style={{ fontFamily: 'var(--font-mono)', color: '#93c5fd', fontWeight: 800 }}>
                              <QrCode size={12} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 3 }} />
                              核銷序號：{v.code}
                            </span>
                            <span>使用期限至：{expDate}</span>
                            <span>{v.minSpendText}</span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 7, minWidth: 165 }}>
                          {!v.redeemedInStore ? (
                            <>
                              {!isConfirming ? (
                                <button
                                  onClick={() => {
                                    sound.playClick();
                                    setConfirmRedeemId(v.id);
                                  }}
                                  style={{
                                    padding: '9px 14px',
                                    borderRadius: 999,
                                    background: 'linear-gradient(135deg, #16a34a, #15803d)',
                                    color: '#fff',
                                    fontSize: 12,
                                    fontWeight: 900,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 5,
                                    boxShadow: '0 4px 14px rgba(22,163,74,0.4)',
                                  }}
                                >
                                  <Store size={14} /> 實體門市店員核銷
                                </button>
                              ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, padding: 8, borderRadius: 10, background: 'rgba(22,163,74,0.2)', border: '1px solid #4ade80' }}>
                                  <div style={{ fontSize: 11, fontWeight: 800, color: '#bbf7d0', textAlign: 'center' }}>
                                    請由門市店員確認核銷？
                                  </div>
                                  <div style={{ display: 'flex', gap: 5 }}>
                                    <button
                                      onClick={() => {
                                        sound.playMissionComplete();
                                        onRedeemVoucherInStore(v.id);
                                        setConfirmRedeemId(null);
                                        setNotice(`✅ 已於【${v.storeName}】完成折扣券核銷（序號 ${v.code}），祝您購物愉快！`);
                                      }}
                                      style={{
                                        flex: 1,
                                        padding: '6px 8px',
                                        borderRadius: 8,
                                        background: '#16a34a',
                                        color: '#fff',
                                        fontSize: 11,
                                        fontWeight: 900,
                                      }}
                                    >
                                      確認核銷
                                    </button>
                                    <button
                                      onClick={() => setConfirmRedeemId(null)}
                                      style={{
                                        padding: '6px 8px',
                                        borderRadius: 8,
                                        background: 'rgba(148,163,184,0.25)',
                                        color: '#e2e8f0',
                                        fontSize: 11,
                                        fontWeight: 700,
                                      }}
                                    >
                                      取消
                                    </button>
                                  </div>
                                </div>
                              )}

                              {store && (
                                <button
                                  onClick={() => {
                                    sound.playClick();
                                    onLocateStoreOnMap(store.nodeId);
                                    onClose();
                                  }}
                                  style={{
                                    padding: '8px 12px',
                                    borderRadius: 999,
                                    background: 'rgba(26, 115, 232, 0.24)',
                                    border: '1px solid #3b82f6',
                                    color: '#93c5fd',
                                    fontSize: 12,
                                    fontWeight: 800,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 5,
                                  }}
                                >
                                  <Navigation size={13} /> 導航前往實體店
                                </button>
                              )}
                            </>
                          ) : (
                            <div
                              style={{
                                padding: '8px 12px',
                                borderRadius: 10,
                                background: 'rgba(22, 163, 74, 0.15)',
                                border: '1px solid rgba(74, 222, 128, 0.4)',
                                color: '#86efac',
                                fontSize: 11,
                                fontWeight: 800,
                                textAlign: 'center',
                              }}
                            >
                              <CheckCircle2 size={15} style={{ display: 'inline', verticalAlign: '-3px', marginRight: 4 }} />
                              已核銷完成
                              {v.redeemedAt && (
                                <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>
                                  {new Date(v.redeemedAt).toLocaleString('zh-TW')}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* TAB 3: KEELUNG TOP 10 SOUVENIR PHYSICAL STORES DIRECTORY */}
          {tab === 'stores' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 12 }}>
              {SOUVENIR_STORES.map((store) => (
                <div
                  key={store.id}
                  style={{
                    padding: 15,
                    borderRadius: 14,
                    background: 'rgba(30, 41, 59, 0.78)',
                    border: `1.5px solid ${store.accentColor}66`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 30 }}>{store.emoji}</span>
                      <div>
                        <div style={{ fontSize: 15, fontWeight: 900, color: '#fff' }}>
                          {store.rank}. {store.name}
                        </div>
                        <div style={{ fontSize: 11, color: store.accentColor, fontWeight: 800 }}>
                          {store.district}｜{store.brandTag}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style={{ fontSize: 12, color: '#fde68a', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <MapPin size={13} /> {store.address}
                  </div>
                  <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 11, color: '#94a3b8' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={12} /> {store.hours}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Phone size={12} /> {store.phone}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                    {store.signatureItems.map((item) => (
                      <span
                        key={item}
                        style={{
                          fontSize: 11,
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: 'rgba(255,255,255,0.08)',
                          color: '#f8fafc',
                          fontWeight: 700,
                        }}
                      >
                        ★ {item}
                      </span>
                    ))}
                  </div>
                  <p style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.5 }}>{store.story}</p>

                  <div style={{ display: 'flex', gap: 7, marginTop: 'auto', paddingTop: 4, flexWrap: 'wrap' }}>
                    <button
                      onClick={() => {
                        sound.playClick();
                        onEnterStoreStreetView(store.id, store.nodeId);
                        onClose();
                      }}
                      style={{
                        flex: '1 1 110px',
                        padding: '8px 10px',
                        borderRadius: 999,
                        background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
                        color: '#fff',
                        fontSize: 12,
                        fontWeight: 900,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 5,
                      }}
                    >
                      <Eye size={13} /> 360° 實景
                    </button>
                    <button
                      onClick={() => {
                        sound.playClick();
                        onLocateStoreOnMap(store.nodeId);
                        onClose();
                      }}
                      style={{
                        flex: '1 1 110px',
                        padding: '8px 10px',
                        borderRadius: 999,
                        background: '#1a73e8',
                        color: '#fff',
                        fontSize: 12,
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 5,
                      }}
                    >
                      <MapPin size={13} /> 地圖導航
                    </button>
                    <button
                      onClick={() => {
                        sound.playClick();
                        setSelectedStoreId(store.id);
                        setTab('exchange');
                      }}
                      style={{
                        flex: '1 1 120px',
                        padding: '8px 10px',
                        borderRadius: 999,
                        background: 'linear-gradient(135deg, #ec4899, #f97316)',
                        color: '#fff',
                        fontSize: 12,
                        fontWeight: 900,
                      }}
                    >
                      🎟️ 換折扣券
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
