export interface NpcVoiceProfile {
  gender: 'female' | 'male';
  pitch: number; // 0.6 - 1.4
  rate: number;  // 0.8 - 1.25
}

export const NPC_VOICE_PROFILES: Record<string, NpcVoiceProfile> = {
  npc_hq_commander: { gender: 'male', pitch: 0.92, rate: 1.02 },
  npc_zhongzheng_guide: { gender: 'female', pitch: 1.12, rate: 1.04 },
  npc_zhongshan_veteran: { gender: 'male', pitch: 0.84, rate: 0.94 },
  npc_anle_hiker: { gender: 'male', pitch: 1.02, rate: 1.06 },
  npc_renai_elder: { gender: 'male', pitch: 0.80, rate: 0.92 },
  npc_xinyi_student: { gender: 'male', pitch: 1.04, rate: 1.06 },
};

class NpcVoiceEngine {
  private voiceEnabled = true;
  private isSpeaking = false;
  private listeners = new Set<() => void>();

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  public getState() {
    return {
      voiceEnabled: this.voiceEnabled,
      isSpeaking: this.isSpeaking,
    };
  }

  public setVoiceEnabled(enabled: boolean) {
    this.voiceEnabled = enabled;
    if (!enabled) {
      this.stop();
    }
    this.notify();
  }

  public stop() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.isSpeaking = false;
    this.notify();
  }

  private pickTaiwanVoice(gender: 'female' | 'male'): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;

    // Prioritize zh-TW voices (e.g., Microsoft HsiaoChen / YunJhe / Yating / Hanhan / Google 國語)
    const twVoices = voices.filter(
      (v) => v.lang.toLowerCase().includes('zh-tw') || v.lang.toLowerCase().includes('zh_tw')
    );
    const zhVoices =
      twVoices.length > 0
        ? twVoices
        : voices.filter((v) => v.lang.toLowerCase().startsWith('zh'));

    if (zhVoices.length === 0) return null;

    if (gender === 'male') {
      const maleMatch = zhVoices.find((v) =>
        /yunjhe|yun|zhiwei|danny|male|男/i.test(v.name)
      );
      if (maleMatch) return maleMatch;
    } else {
      const femaleMatch = zhVoices.find((v) =>
        /hsiaochen|hsiaoyu|yating|hanhan|xiaoxiao|female|女|google/i.test(v.name)
      );
      if (femaleMatch) return femaleMatch;
    }

    return zhVoices[0];
  }

  public speak(npcId: string, rawText: string, masterSoundEnabled: boolean) {
    this.stop();
    if (!this.voiceEnabled || !masterSoundEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    // Clean decorative symbols so speech sounds completely natural
    const text = rawText.replace(/[【】「」『』]/g, '');
    const profile = NPC_VOICE_PROFILES[npcId] || { gender: 'female', pitch: 1.0, rate: 1.0 };

    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-TW';
    utter.pitch = profile.pitch;
    utter.rate = profile.rate;
    utter.volume = 0.95;

    const voice = this.pickTaiwanVoice(profile.gender);
    if (voice) {
      utter.voice = voice;
    }

    utter.onstart = () => {
      this.isSpeaking = true;
      this.notify();
    };
    utter.onend = () => {
      this.isSpeaking = false;
      this.notify();
    };
    utter.onerror = () => {
      this.isSpeaking = false;
      this.notify();
    };

    try {
      window.speechSynthesis.speak(utter);
    } catch {
      this.isSpeaking = false;
      this.notify();
    }
  }
}

export const npcVoice = new NpcVoiceEngine();
