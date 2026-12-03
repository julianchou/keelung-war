import React, { useState } from 'react';
import { CheckCircle2, KeyRound, RotateCcw, ShieldCheck, X } from 'lucide-react';
import {
  getLoadedGoogleMapsKey,
  loadGoogleStreetViewLib,
  onGoogleAuthFailure,
  resetGoogleMapsLoader,
} from '../utils/googleMapsLoader';
import { sound } from '../utils/sound';

interface ApiKeyModalProps {
  apiKey: string;
  onSaveApiKey: (key: string) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({
  apiKey,
  onSaveApiKey,
  onResetProgress,
  onClose,
}) => {
  const [draftKey, setDraftKey] = useState(apiKey);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [testState, setTestState] = useState<{ tone: 'info' | 'ok' | 'err'; msg: string } | null>(null);

  const handleSave = () => {
    sound.playClick();
    const nextKey = draftKey.trim();
    const prevLoadedKey = getLoadedGoogleMapsKey();
    resetGoogleMapsLoader();
    onSaveApiKey(nextKey);

    // If Google Maps SDK was already loaded with a different key in this browser tab,
    // reload once cleanly so Google's single-instance JS SDK initializes with the new key!
    if (prevLoadedKey && prevLoadedKey !== nextKey) {
      setSavedNotice('已儲存新 API Key！正在重新載入頁面套用新金鑰…');
      setTimeout(() => window.location.reload(), 650);
      return;
    }

    setSavedNotice('設定已儲存！正在重新初始化 Google Street View 連線…');
    setTimeout(() => setSavedNotice(null), 2600);
  };

  const handleTestKey = async () => {
    const key = draftKey.trim();
    if (!key) {
      setTestState({ tone: 'err', msg: '請先貼入 Google Maps API Key！' });
      return;
    }
    const prevLoadedKey = getLoadedGoogleMapsKey();
    if (prevLoadedKey && prevLoadedKey !== key) {
      onSaveApiKey(key);
      setTestState({
        tone: 'info',
        msg: '偵測到更換了新的 API Key，正在重新整理頁面以載入新金鑰，載入後即可測試與使用！',
      });
      setTimeout(() => window.location.reload(), 700);
      return;
    }

    setTestState({ tone: 'info', msg: '正在向 Google Street View 測試基隆火車站座標…' });
    try {
      resetGoogleMapsLoader();
      onSaveApiKey(key);
      const res = await loadGoogleStreetViewLib(key);
      if (!res.ok || !res.lib) {
        setTestState({ tone: 'err', msg: res.error || '無法載入 Google Street View SDK' });
        return;
      }

      let settled = false;
      let timer: number | undefined;
      let unsubAuth: (() => void) | undefined;

      const finishTest = (tone: 'ok' | 'err', msg: string) => {
        if (settled) return;
        settled = true;
        if (timer !== undefined) window.clearTimeout(timer);
        if (unsubAuth) unsubAuth();
        setTestState({ tone, msg });
      };

      timer = window.setTimeout(() => {
        finishTest(
          'err',
          `❌ Google 街景測試逾時！請確認此 Key 已啟用 Maps JavaScript API、綁定計費帳戶，並在網站限制加入 ${window.location.origin}/*`
        );
      }, 5500);

      unsubAuth = onGoogleAuthFailure(() => {
        finishTest(
          'err',
          `❌ Google 拒絕此網址或金鑰（gm_authFailure）！請至 Google Cloud Console 的 API 金鑰「網站限制」加入：${window.location.origin}/*`
        );
      });

      const sv = new res.lib.StreetViewService();
      const maybePromise = (sv.getPanorama as unknown as (...args: unknown[]) => unknown)(
        { location: { lat: 25.1319, lng: 121.7392 }, radius: 500 },
        (data: { location?: { pano?: string; description?: string } } | null, status: string) => {
          if (status === 'OK' && data?.location?.pano) {
            finishTest(
              'ok',
              `✅ 連線成功！已取得基隆火車站真實 Google 街景（${data.location.description || data.location.pano}），現在步行與實景都會顯示真正 Google 街景！`
            );
          } else {
            finishTest(
              'err',
              `❌ Google 回應錯誤碼：${status}（請確認此 Key 已啟用 Maps JavaScript API、綁定計費帳戶，且網站限制允許 ${window.location.origin}/*）`
            );
          }
        }
      );
      if (maybePromise && typeof (maybePromise as Promise<unknown>).catch === 'function') {
        (maybePromise as Promise<unknown>).catch((err) => {
          finishTest(
            'err',
            `❌ Google 街景測試被拒絕：${err instanceof Error ? err.message : String(err)}（請確認網站限制已加入 ${window.location.origin}/*）`
          );
        });
      }
    } catch (err) {
      setTestState({
        tone: 'err',
        msg: `❌ 測試街景發生例外：${err instanceof Error ? err.message : String(err)}`,
      });
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="panel-card"
        style={{ width: 'min(520px, 100%)', padding: 24 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 17, fontWeight: 900 }}>
            <KeyRound size={18} color="#fbbf24" />
            <span>地圖引擎與 Google Maps API Key 設定</span>
          </div>
          <button
            onClick={onClose}
            style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: 'rgba(148,163,184,0.16)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            padding: 12,
            borderRadius: 12,
            background: apiKey ? 'rgba(22, 163, 74, 0.2)' : 'rgba(234, 88, 12, 0.16)',
            border: `1px solid ${apiKey ? 'rgba(74, 222, 128, 0.5)' : 'rgba(251, 146, 60, 0.45)'}`,
            fontSize: 13,
            color: apiKey ? '#dcfce7' : '#fed7aa',
            lineHeight: 1.6,
            marginBottom: 16,
            display: 'flex',
            gap: 10,
          }}
        >
          <ShieldCheck size={20} color={apiKey ? '#4ade80' : '#fb923c'} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>
              {apiKey
                ? '目前運作模式：🌐 真實 Google Street View 360° 實景模式已啟用！'
                : '目前運作模式：免費照片模擬預覽模式（尚未輸入 Google API Key）'}
            </strong>
            <br />
            {apiKey
              ? '步行／乘車移動與各地點街景皆會呼叫真實 Google StreetViewPanorama 隨 GPS 座標即時切換基隆街景！'
              : '未填 Key 時僅能以靜態地標照片模擬移動；貼入已啟用「Maps JavaScript API」的 Google Maps API Key 後，將立即啟用真正的 360° Google 實景街景與沿路街景推進！'}
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 800, color: '#cbd5e1', marginBottom: 6 }}>
            預留 Google Maps JavaScript / Street View API Key（選填，僅儲存在本機瀏覽器）
          </label>
          <input
            type="password"
            value={draftKey}
            onChange={(e) => setDraftKey(e.target.value)}
            placeholder="AIzaSy...（若日後想串接真實 Google Street View 可在此貼入）"
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: 10,
              background: 'rgba(30, 41, 59, 0.9)',
              border: '1px solid rgba(148,163,184,0.35)',
              color: '#fff',
              fontSize: 13,
              outline: 'none',
            }}
          />
          <p style={{ fontSize: 11, color: '#94a3b8', marginTop: 6, lineHeight: 1.5 }}>
            提示：留空即維持目前的免費模擬實景模式；日後若您評估滿意並提供 API Key，我們可立即啟用 Google Maps JS SDK 與真實 StreetViewPanorama 串接層。
          </p>
        </div>

        {savedNotice && (
          <div
            style={{
              marginBottom: 10,
              fontSize: 12,
              color: '#86efac',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <CheckCircle2 size={15} /> {savedNotice}
          </div>
        )}

        {testState && (
          <div
            style={{
              marginBottom: 12,
              padding: '9px 12px',
              borderRadius: 10,
              fontSize: 12,
              lineHeight: 1.5,
              background:
                testState.tone === 'ok'
                  ? 'rgba(22, 163, 74, 0.2)'
                  : testState.tone === 'err'
                  ? 'rgba(239, 68, 68, 0.2)'
                  : 'rgba(59, 130, 246, 0.2)',
              border: `1px solid ${
                testState.tone === 'ok'
                  ? '#4ade80'
                  : testState.tone === 'err'
                  ? '#f87171'
                  : '#60a5fa'
              }`,
              color: '#fff',
            }}
          >
            {testState.msg}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button
            onClick={() => {
              if (window.confirm('確定要清除所有基隆軍事文化導覽進度、射擊積分與伴手禮折扣券重來嗎？')) {
                onResetProgress();
                onClose();
              }
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              borderRadius: 999,
              background: 'rgba(239, 68, 68, 0.16)',
              border: '1px solid rgba(239, 68, 68, 0.45)',
              color: '#fca5a5',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            <RotateCcw size={14} /> 重置遊戲存檔
          </button>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={handleTestKey}
              style={{
                padding: '9px 14px',
                borderRadius: 999,
                background: 'rgba(22, 163, 74, 0.85)',
                color: '#fff',
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              🧪 測試街景連線
            </button>
            <button
              onClick={onClose}
              style={{
                padding: '9px 14px',
                borderRadius: 999,
                background: 'rgba(148,163,184,0.16)',
                color: '#cbd5e1',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              關閉
            </button>
            <button
              onClick={handleSave}
              style={{
                padding: '9px 18px',
                borderRadius: 999,
                background: '#1a73e8',
                color: '#fff',
                fontSize: 13,
                fontWeight: 800,
              }}
            >
              儲存設定
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
