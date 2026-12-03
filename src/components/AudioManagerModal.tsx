import React, { useEffect, useState } from 'react';
import { ExternalLink, Music, Play, RotateCcw, Upload, Volume2, VolumeX, X } from 'lucide-react';
import { BGM_TRACKS, BgmZoneId } from '../data/bgmTracks';
import { deleteCustomTrack, saveCustomTrack } from '../utils/audioStore';
import { sound } from '../utils/sound';

interface AudioManagerModalProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  onClose: () => void;
}

export const AudioManagerModal: React.FC<AudioManagerModalProps> = ({
  soundEnabled,
  onToggleSound,
  onClose,
}) => {
  const [status, setStatus] = useState(() => sound.getStatus());
  const [uploadingZone, setUploadingZone] = useState<BgmZoneId | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    return sound.subscribe(() => {
      setStatus(sound.getStatus());
    });
  }, []);

  const handleFileUpload = async (zoneId: BgmZoneId, file: File | undefined) => {
    if (!file) return;
    setUploadingZone(zoneId);
    try {
      await saveCustomTrack(zoneId, file);
      await sound.refreshCustomTracks();
      sound.playZoneBgm(zoneId, true);
      setNotice(`已成功套用「${file.name}」至該場域並立即試播！`);
    } catch {
      setNotice('匯入音檔失敗，請確認格式為 MP3 / WAV / OGG。');
    } finally {
      setUploadingZone(null);
    }
  };

  const handleRemoveCustom = async (zoneId: BgmZoneId) => {
    await deleteCustomTrack(zoneId);
    await sound.refreshCustomTracks();
    setNotice('已移除自訂 MP3，恢復使用內建場域動態配樂。');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="panel-card"
        style={{ width: 'min(820px, 100%)', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 22px',
            background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.28), rgba(29, 78, 216, 0.25))',
            borderBottom: '1px solid rgba(148,163,184,0.22)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #a855f7, #3b82f6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Music size={22} color="#fff" />
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 900 }}>場域動態音樂與 YouTube 媒體庫管理</div>
              <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 2 }}>
                9 大遊戲場域與動作皆自動切換專屬背景音樂，並支援直接匯入 YouTube 音樂庫下載的免費 MP3！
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

        {/* Volume & YouTube Audio Library Shortcut Strip */}
        <div
          style={{
            padding: '14px 22px',
            background: 'rgba(15, 23, 42, 0.8)',
            borderBottom: '1px solid rgba(148,163,184,0.18)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <button
              onClick={onToggleSound}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 14px',
                borderRadius: 999,
                background: soundEnabled ? '#16a34a' : '#475569',
                color: '#fff',
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
              <span>{soundEnabled ? '音樂音效：開啟' : '音樂音效：靜音'}</span>
            </button>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#cbd5e1' }}>
              <span>背景音樂 (BGM)</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(status.bgmVolume * 100)}
                onChange={(e) => sound.setBgmVolume(Number(e.target.value) / 100)}
                style={{ width: 96, accentColor: '#a855f7' }}
              />
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#cbd5e1' }}>
              <span>動作音效 (SFX)</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(status.sfxVolume * 100)}
                onChange={(e) => sound.setSfxVolume(Number(e.target.value) / 100)}
                style={{ width: 96, accentColor: '#f59e0b' }}
              />
            </label>
          </div>

          <a
            href="https://studio.youtube.com/channel/UC/music"
            target="_blank"
            rel="noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              borderRadius: 999,
              background: '#dc2626',
              color: '#fff',
              fontSize: 12,
              fontWeight: 800,
              textDecoration: 'none',
            }}
          >
            <ExternalLink size={14} /> 前往 YouTube 免費音樂庫下載
          </a>
        </div>

        {/* Track List */}
        <div style={{ padding: 20, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {notice && (
            <div
              style={{
                padding: '9px 14px',
                borderRadius: 10,
                background: 'rgba(22, 163, 74, 0.2)',
                border: '1px solid #4ade80',
                color: '#bbf7d0',
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              🎵 {notice}
            </div>
          )}

          <div
            style={{
              padding: '10px 14px',
              borderRadius: 12,
              background: 'rgba(30, 41, 59, 0.68)',
              border: '1px solid rgba(148,163,184,0.2)',
              fontSize: 12,
              color: '#cbd5e1',
              lineHeight: 1.6,
            }}
          >
            💡 <strong>如何套用 YouTube 媒體庫音樂：</strong>
            目前 9 個場域皆已內建專屬動態合成配樂與環境音（基隆細雨、礦洞水滴等）。若您從 YouTube 音樂庫下載了喜歡的免費 MP3，可直接按下方各場域的 <strong>「匯入 MP3」</strong> 即刻替換（自動存於瀏覽器），或直接放入專案資料夾 <code>public/audio/</code> 並依右側檔名命名即可！
          </div>

          {BGM_TRACKS.map((track) => {
            const isPlaying = status.currentZone === track.id;
            const customFile = status.customFileNames[track.id];

            return (
              <div
                key={track.id}
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: isPlaying
                    ? 'linear-gradient(135deg, rgba(168, 85, 247, 0.2), rgba(30, 41, 59, 0.85))'
                    : 'rgba(30, 41, 59, 0.65)',
                  border: `1.5px solid ${isPlaying ? '#c084fc' : 'rgba(148,163,184,0.2)'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ flex: '1 1 260px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 14, fontWeight: 900, color: '#fff' }}>{track.label}</span>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        padding: '2px 7px',
                        borderRadius: 999,
                        background: customFile ? 'rgba(22, 163, 74, 0.28)' : 'rgba(59, 130, 246, 0.24)',
                        color: customFile ? '#86efac' : '#93c5fd',
                      }}
                    >
                      {customFile ? `已自訂：${customFile}` : `內建配樂・${track.moodTag}`}
                    </span>
                    {isPlaying && (
                      <span style={{ fontSize: 11, fontWeight: 800, color: '#e879f9' }}>● 播放中</span>
                    )}
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 3 }}>
                    {track.sceneDesc}｜YouTube 搜尋建議：<strong style={{ color: '#e2e8f0' }}>{track.ytLibraryKeywords}</strong>
                    {' '}｜檔名：<code>public/audio/{track.fileName}</code>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    onClick={() => {
                      sound.playZoneBgm(track.id, true);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '6px 11px',
                      borderRadius: 999,
                      background: isPlaying ? '#a855f7' : 'rgba(148,163,184,0.18)',
                      color: '#fff',
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    <Play size={12} fill="currentColor" /> 試聽
                  </button>

                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '6px 11px',
                      borderRadius: 999,
                      background: 'rgba(59, 130, 246, 0.24)',
                      border: '1px solid #60a5fa',
                      color: '#bfdbfe',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <Upload size={12} />
                    <span>{uploadingZone === track.id ? '載入中...' : '匯入 MP3'}</span>
                    <input
                      type="file"
                      accept="audio/*"
                      style={{ display: 'none' }}
                      onChange={(e) => handleFileUpload(track.id, e.target.files?.[0])}
                    />
                  </label>

                  {customFile && (
                    <button
                      onClick={() => handleRemoveCustom(track.id)}
                      title="恢復內建配樂"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '6px 9px',
                        borderRadius: 999,
                        background: 'rgba(239, 68, 68, 0.18)',
                        color: '#fca5a5',
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    >
                      <RotateCcw size={12} /> 還原
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
