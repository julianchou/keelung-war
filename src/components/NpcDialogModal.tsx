import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  MapPin,
  MessageCircle,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { FORT_MAP } from '../data/forts';
import { NPC_SCENES } from '../data/npcScenes';
import { CLUE_MAP, NPC_MAP } from '../data/routesAndNpcs';
import { TOOL_MAP } from '../data/tools';
import { npcVoice } from '../utils/npcVoice';
import { sound } from '../utils/sound';

interface NpcDialogModalProps {
  npcId: string;
  soundEnabled: boolean;
  unlockedClueIds: string[];
  completedFortIds: string[];
  onUnlockClue: (clueId: string) => void;
  onClose: () => void;
}

export const NpcDialogModal: React.FC<NpcDialogModalProps> = ({
  npcId,
  soundEnabled,
  unlockedClueIds,
  completedFortIds,
  onUnlockClue,
  onClose,
}) => {
  const npc = NPC_MAP[npcId];
  const sceneMeta = NPC_SCENES[npcId];

  const [selectedDialogueId, setSelectedDialogueId] = useState<string | null>(null);
  const [newlyUnlockedClueId, setNewlyUnlockedClueId] = useState<string | null>(null);
  const [imgSrc, setImgSrc] = useState<string>(sceneMeta?.photoUrl || './scenes/keelung_road_harbor.jpg');
  const [usingFallbackPhoto, setUsingFallbackPhoto] = useState(false);
  const [voiceState, setVoiceState] = useState(() => npcVoice.getState());
  const [typedLength, setTypedLength] = useState(0);

  const relatedFort = npc ? FORT_MAP[npc.relatedFortId] : null;
  const isRelatedFortDone = Boolean(relatedFort && completedFortIds.includes(relatedFort.id));
  const activeDialogue = npc?.dialogues.find((d) => d.id === selectedDialogueId) || null;

  const fullSpeechText = !npc
    ? ''
    : activeDialogue
    ? activeDialogue.reply
    : isRelatedFortDone
    ? npc.afterFortCompleteLine
    : npc.greeting;

  // Subscribe to voice speaking status
  useEffect(() => {
    return npcVoice.subscribe(() => {
      setVoiceState(npcVoice.getState());
    });
  }, []);

  // Reset image when switching NPC
  useEffect(() => {
    setUsingFallbackPhoto(false);
    setImgSrc(sceneMeta?.photoUrl || './scenes/keelung_road_harbor.jpg');
    setSelectedDialogueId(null);
    setNewlyUnlockedClueId(null);
  }, [npcId, sceneMeta]);

  // Speak aloud in zh-TW + animate typewriter text whenever speech line changes!
  useEffect(() => {
    if (!npc || !fullSpeechText) return;
    setTypedLength(0);
    npcVoice.speak(npc.id, fullSpeechText, soundEnabled);

    const timer = window.setInterval(() => {
      setTypedLength((prev) => {
        if (prev >= fullSpeechText.length) {
          window.clearInterval(timer);
          return fullSpeechText.length;
        }
        return prev + 2;
      });
    }, 32);

    return () => {
      window.clearInterval(timer);
    };
  }, [npc?.id, fullSpeechText, soundEnabled]);

  // Stop voice cleanly on modal unmount
  useEffect(() => {
    return () => {
      npcVoice.stop();
    };
  }, []);

  if (!npc) return null;

  const handleAsk = (dialogueId: string, unlockClueId?: string) => {
    sound.playClick();
    setSelectedDialogueId(dialogueId);
    if (unlockClueId && !unlockedClueIds.includes(unlockClueId)) {
      sound.playClueUnlock();
      onUnlockClue(unlockClueId);
      setNewlyUnlockedClueId(unlockClueId);
    } else {
      setNewlyUnlockedClueId(null);
    }
  };

  const handleReplayVoice = () => {
    setTypedLength(0);
    npcVoice.speak(npc.id, fullSpeechText, soundEnabled);
  };

  const handleToggleVoice = () => {
    const next = !voiceState.voiceEnabled;
    npcVoice.setVoiceEnabled(next);
    if (next) {
      npcVoice.speak(npc.id, fullSpeechText, soundEnabled);
    }
  };

  const handleClose = () => {
    npcVoice.stop();
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={handleClose}>
      <div
        className="panel-card"
        style={{
          width: 'min(740px, 100%)',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          border: `1.5px solid ${npc.accentColor}88`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* REAL-WORLD ENVIRONMENTAL SCENE + REALISTIC NPC PHOTO VIEWPORT */}
        <div
          style={{
            position: 'relative',
            height: 'clamp(220px, 36vh, 320px)',
            flexShrink: 0,
            overflow: 'hidden',
            background: '#090f19',
          }}
        >
          <img
            src={imgSrc}
            alt={`${sceneMeta?.sceneTitle || npc.name} 實景對話`}
            onError={() => {
              if (sceneMeta && imgSrc !== sceneMeta.fallbackPhotoUrl) {
                setUsingFallbackPhoto(true);
                setImgSrc(sceneMeta.fallbackPhotoUrl);
              }
            }}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center 25%',
              filter: usingFallbackPhoto ? 'brightness(0.76) saturate(1.08)' : 'none',
              transform: voiceState.isSpeaking ? 'scale(1.035)' : 'scale(1.0)',
              transition: 'transform 1.2s ease-in-out',
            }}
          />

          {/* Center Character Presence Frame when dedicated portrait photo is awaiting generation */}
          {usingFallbackPhoto && (
            <div
              style={{
                position: 'absolute',
                top: '44%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                pointerEvents: 'none',
              }}
            >
              <div
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: '50%',
                  background: `radial-gradient(circle at 35% 30%, ${npc.accentColor}66, rgba(15, 23, 42, 0.92))`,
                  border: `3px solid ${voiceState.isSpeaking ? '#4ade80' : npc.accentColor}`,
                  boxShadow: voiceState.isSpeaking
                    ? '0 0 0 10px rgba(74, 222, 128, 0.22), 0 12px 30px rgba(0,0,0,0.6)'
                    : '0 12px 30px rgba(0,0,0,0.55)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 52,
                  transition: 'all 0.25s ease',
                }}
              >
                {npc.avatarEmoji}
              </div>
            </div>
          )}

          {/* Cinematic Gradient Vignette */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(to top, rgba(9, 14, 24, 0.96) 0%, rgba(9, 14, 24, 0.28) 42%, rgba(9, 14, 24, 0.48) 100%)',
            }}
          />

          {/* Top-Left Scene Location Badge */}
          <div
            style={{
              position: 'absolute',
              top: 14,
              left: 14,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 999,
              background: 'rgba(10, 16, 28, 0.84)',
              border: '1px solid rgba(255,255,255,0.22)',
              backdropFilter: 'blur(8px)',
              fontSize: 12,
              fontWeight: 800,
              color: '#f8fafc',
            }}
          >
            <MapPin size={13} color="#fbbf24" />
            <span>{sceneMeta?.sceneTitle || npc.role}</span>
          </div>

          {/* Top-Right Voice Controls + Close */}
          <div
            style={{
              position: 'absolute',
              top: 14,
              right: 14,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <button
              onClick={handleReplayVoice}
              title="再聽一次語音"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 11px',
                borderRadius: 999,
                background: 'rgba(15, 23, 42, 0.84)',
                border: '1px solid rgba(255,255,255,0.25)',
                color: '#fde68a',
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              <RotateCcw size={13} /> 重聽語音
            </button>

            <button
              onClick={handleToggleVoice}
              title={voiceState.voiceEnabled ? '關閉人聲朗讀' : '開啟人聲朗讀'}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 11px',
                borderRadius: 999,
                background: voiceState.voiceEnabled ? 'rgba(22, 163, 74, 0.88)' : 'rgba(71, 85, 105, 0.88)',
                color: '#fff',
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              {voiceState.voiceEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              <span>{voiceState.voiceEnabled ? '人聲語音 ON' : '語音靜音'}</span>
            </button>

            <button
              onClick={handleClose}
              style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                background: 'rgba(15, 23, 42, 0.85)',
                border: '1px solid rgba(255,255,255,0.24)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={17} />
            </button>
          </div>

          {/* Bottom of Scene Photo: Character Nameplate + Live Speaking Audio Equalizer */}
          <div
            style={{
              position: 'absolute',
              bottom: 14,
              left: 18,
              right: 18,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    fontSize: 22,
                    fontWeight: 900,
                    color: '#fff',
                    textShadow: '0 2px 10px rgba(0,0,0,0.8)',
                  }}
                >
                  {npc.name}
                </span>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    padding: '3px 10px',
                    borderRadius: 999,
                    background: npc.accentColor,
                    color: '#fff',
                  }}
                >
                  {npc.role}
                </span>
              </div>
              {sceneMeta?.ambientCaption && (
                <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 4, fontStyle: 'italic' }}>
                  {sceneMeta.ambientCaption}
                </div>
              )}
            </div>

            {/* Live Speaking Waveform Indicator */}
            {voiceState.isSpeaking && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 12px',
                  borderRadius: 999,
                  background: 'rgba(22, 163, 74, 0.28)',
                  border: '1px solid #4ade80',
                  color: '#bbf7d0',
                  fontSize: 12,
                  fontWeight: 800,
                }}
              >
                <span className="voice-wave-bars">
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <span>正在與你對話中…</span>
              </div>
            )}
          </div>
        </div>

        {/* Speech Dialogue Box & Choices */}
        <div style={{ padding: '16px 20px 18px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div
            onClick={() => setTypedLength(fullSpeechText.length)}
            style={{
              background: 'rgba(30, 41, 59, 0.84)',
              borderLeft: `4px solid ${npc.accentColor}`,
              borderRadius: '6px 14px 14px 6px',
              padding: '14px 16px',
              fontSize: 15,
              lineHeight: 1.75,
              color: '#f8fafc',
              minHeight: 82,
              cursor: 'pointer',
            }}
            title="點擊立即顯示全文"
          >
            「{fullSpeechText.slice(0, typedLength)}
            {typedLength < fullSpeechText.length ? '▌' : '」'}
          </div>

          {/* Clue Unlocked Banner */}
          {newlyUnlockedClueId && CLUE_MAP[newlyUnlockedClueId] && (
            <div
              style={{
                background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.22), rgba(234, 88, 12, 0.16))',
                border: '1.5px solid #f59e0b',
                borderRadius: 12,
                padding: 12,
                display: 'flex',
                gap: 10,
                alignItems: 'flex-start',
              }}
            >
              <Sparkles size={18} color="#fbbf24" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: 12, lineHeight: 1.55 }}>
                <div style={{ fontWeight: 900, color: '#fde68a', marginBottom: 2 }}>
                  ✨ 已自動記下新線索至《探險手札》：{CLUE_MAP[newlyUnlockedClueId].title}
                </div>
                <div style={{ color: '#fef3c7' }}>{CLUE_MAP[newlyUnlockedClueId].content}</div>
                {CLUE_MAP[newlyUnlockedClueId].recommendedTool && (
                  <div
                    style={{
                      marginTop: 6,
                      display: 'inline-block',
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: 'rgba(0,0,0,0.35)',
                      color: '#fff',
                      fontWeight: 700,
                    }}
                  >
                    建議裝備：{TOOL_MAP[CLUE_MAP[newlyUnlockedClueId].recommendedTool!].icon}{' '}
                    {TOOL_MAP[CLUE_MAP[newlyUnlockedClueId].recommendedTool!].name}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Dialogue Questions */}
          <div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 800,
                color: '#94a3b8',
                marginBottom: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <MessageCircle size={14} /> 選擇你想問對方的問題：
              </span>
              {relatedFort && (
                <span style={{ color: '#fbbf24', fontSize: 11 }}>
                  🏰 相關軍事古蹟：{relatedFort.name}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {npc.dialogues.map((d) => {
                const clueObtained = d.unlockClueId ? unlockedClueIds.includes(d.unlockClueId) : false;
                const isSelected = selectedDialogueId === d.id;
                return (
                  <button
                    key={d.id}
                    onClick={() => handleAsk(d.id, d.unlockClueId)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '11px 14px',
                      borderRadius: 12,
                      background: isSelected ? 'rgba(59, 130, 246, 0.24)' : 'rgba(30, 41, 59, 0.72)',
                      border: `1.5px solid ${isSelected ? '#60a5fa' : 'rgba(148,163,184,0.26)'}`,
                      textAlign: 'left',
                      fontSize: 14,
                      fontWeight: 700,
                      color: '#f8fafc',
                    }}
                  >
                    <span>「{d.prompt}」</span>
                    {d.unlockClueId && (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          padding: '3px 9px',
                          borderRadius: 999,
                          whiteSpace: 'nowrap',
                          background: clueObtained ? 'rgba(22, 163, 74, 0.22)' : 'rgba(245, 158, 11, 0.22)',
                          color: clueObtained ? '#86efac' : '#fde68a',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        {clueObtained ? <CheckCircle2 size={12} /> : <BookOpen size={12} />}
                        {clueObtained ? '已抄錄' : '關鍵線索'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '12px 20px',
            borderTop: '1px solid rgba(148,163,184,0.2)',
            display: 'flex',
            justifyContent: 'flex-end',
            background: 'rgba(9, 14, 22, 0.88)',
          }}
        >
          <button
            onClick={handleClose}
            style={{
              padding: '9px 22px',
              borderRadius: 999,
              background: '#1a73e8',
              color: '#fff',
              fontSize: 13,
              fontWeight: 800,
            }}
          >
            道謝並繼續旅程
          </button>
        </div>
      </div>
    </div>
  );
};
