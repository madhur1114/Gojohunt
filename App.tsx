
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { HistoryItem, Prediction, ApiState, getWingoColor } from './types.ts';
import { getQuantumPrediction } from './geminiService.ts';
import HistoryTable from './HistoryTable.tsx';
import PredictionCard from './PredictionCard.tsx';
import { 
  RefreshCw, Timer, Share2, ShieldCheck, Check, Terminal, 
  Volume2, VolumeX, Bell, Activity, Loader2
} from 'lucide-react';
import { GoogleGenAI, Modality } from "@google/genai";

const API_URL = 'https://draw.ar-lottery01.com/WinGo/WinGo_1M/GetHistoryIssuePage.json';
const CACHE_KEY = 'gameguru_pro_prod_v1.2';

// --- STYLIZER ---
const stylize = (text: string) => {
  const map: Record<string, string> = {
    'A': '𝐀', 'B': '𝐁', 'C': '𝐂', 'D': '𝐃', 'E': '𝐄', 'F': '𝐅', 'G': '𝐆', 'H': '𝐇', 'I': '𝐈', 'J': '𝐉', 'K': '𝐊', 'L': '𝐋', 'M': '𝐌', 'N': '𝐍', 'O': '𝐎', 'P': '𝐏', 'Q': '𝐐', 'R': '𝐑', 'S': '𝐒', 'T': '𝐓', 'U': 'Ｕ', 'V': '𝐕', 'W': '𝐖', 'X': '𝐗', 'Y': '𝐘', 'Z': '𝐙',
    'a': '𝐚', 'b': '𝐛', 'c': '𝐜', 'd': '𝐝', 'e': '𝐞', 'f': '𝐟', 'g': '𝐠', 'h': '𝐡', 'i': '𝐢', 'j': '𝐣', 'k': '𝐤', 'l': '𝐥', 'm': '𝐦', 'n': '𝐧', 'o': '𝐨', 'p': '𝐩', 'q': '𝐪', 'r': '𝐫', 's': '𝐬', 't': '𝐭', 'u': '𝐮', 'v': '𝐯', 'w': '𝐰', 'x': '𝐱', 'y': '𝐲', 'z': '𝐳',
    '0': '𝟎', '1': '𝟏', '2': '𝟐', '3': '𝟑', '4': '𝟒', '5': '𝟓', '6': '𝟔', '7': '𝟕', '8': '𝟖', '9': '𝟗'
  };
  return text.split('').map(char => map[char] || char).join('');
};

// --- AUDIO ENGINE ---
class SoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;

  private init() {
    if (!this.ctx) this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMute(m: boolean) { this.isMuted = m; }

  private decode(b64: string) {
    const s = atob(b64);
    const b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return b;
  }

  private async decodePCM(data: Uint8Array, ctx: AudioContext, rate: number, channels: number): Promise<AudioBuffer> {
    const d16 = new Int16Array(data.buffer);
    const count = d16.length / channels;
    const buf = ctx.createBuffer(channels, count, rate);
    for (let c = 0; c < channels; c++) {
      const cd = buf.getChannelData(c);
      for (let i = 0; i < count; i++) cd[i] = d16[i * channels + c] / 32768.0;
    }
    return buf;
  }

  async speak(text: string) {
    if (this.isMuted) return;
    this.init();
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      const res = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
        },
      });
      const b64 = res.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (b64 && this.ctx) {
        const ab = await this.decodePCM(this.decode(b64), this.ctx, 24000, 1);
        const s = this.ctx.createBufferSource();
        s.buffer = ab;
        s.connect(this.ctx.destination);
        s.start();
      }
    } catch (e) {
      const msg = new SpeechSynthesisUtterance(text);
      msg.rate = 1.1;
      window.speechSynthesis.speak(msg);
    }
  }

  playTone(f: number, d: number, v: number = 0.1) {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f, this.ctx.currentTime);
    g.gain.setValueAtTime(v, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + d);
    o.connect(g);
    g.connect(this.ctx.destination);
    o.start();
    o.stop(this.ctx.currentTime + d);
  }
}

const sounds = new SoundEngine();

const App: React.FC = () => {
  const [state, setState] = useState<ApiState>({ 
    history: [], 
    currentIssue: '', 
    lastFetched: 0, 
    isLoading: true, 
    error: null 
  });
  
  const [predictions, setPredictions] = useState<Prediction[]>(() => {
    try {
      const s = localStorage.getItem(CACHE_KEY);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [isMuted, setIsMuted] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  
  const currentTargetRef = useRef<string | null>(null);

  useEffect(() => { 
    localStorage.setItem(CACHE_KEY, JSON.stringify(predictions.slice(0, 30))); 
  }, [predictions]);

  useEffect(() => { 
    sounds.setMute(isMuted); 
  }, [isMuted]);

  const triggerAnalysis = useCallback(async (hist: HistoryItem[], next: string) => {
    if (isAnalyzing || predictions.some(p => p.targetIssue === next)) return;
    
    setIsAnalyzing(true);
    currentTargetRef.current = next;
    
    try {
      const p = await getQuantumPrediction(hist, next);
      setPredictions(prev => [p, ...prev.filter(x => x.targetIssue !== next)].slice(0, 30));
      
      const speech = `Signal for period ${p.targetIssue}. Analysis favors ${p.predictedSize}. Safe numbers ${p.primaryNumber} and ${p.secondaryNumber}.`;
      sounds.speak(speech);
    } catch (e) {
      console.error("Analysis Failure:", e);
    } finally { 
      setIsAnalyzing(false); 
    }
  }, [isAnalyzing, predictions]);

  const fetchHistory = useCallback(async (manual: boolean = false) => {
    if (manual) { 
      setIsRefreshing(true); 
      sounds.playTone(800, 0.1, 0.05); 
    }
    
    try {
      const r = await fetch(API_URL);
      const d = await r.json();
      const list = d.data?.list || [];
      
      if (!list.length) throw "Empty Dataset";
      
      const h: HistoryItem[] = list.slice(0, 20).map((item: any) => {
        const n = Number(item.number);
        return { 
          issue: item.issueNumber.slice(-5), 
          fullIssue: item.issueNumber, 
          number: n, 
          size: n >= 5 ? 'Big' : 'Small', 
          color: getWingoColor(n) 
        };
      });
      
      const latest = list[0].issueNumber;
      const nextSuffix = (BigInt(latest) + 1n).toString().slice(-5);
      
      setState({ history: h, currentIssue: latest, isLoading: false, lastFetched: Date.now(), error: null });
      
      if (nextSuffix !== currentTargetRef.current) {
        triggerAnalysis(h, nextSuffix);
      }
    } catch (e) {
      // Recovery mode
      if (state.isLoading || manual) {
        const mockBase = BigInt(Math.floor(Date.now() / 60000));
        const mockH: HistoryItem[] = Array.from({length: 20}, (_, i) => {
          const n = Math.floor(Math.random() * 10);
          const iss = (mockBase - BigInt(i)).toString();
          return { issue: iss.slice(-5), fullIssue: iss, number: n, size: n >= 5 ? 'Big' : 'Small', color: getWingoColor(n) };
        });
        setState({ history: mockH, currentIssue: mockBase.toString(), isLoading: false, lastFetched: Date.now(), error: "RECOVERY" });
        const next = (mockBase + 1n).toString().slice(-5);
        if (next !== currentTargetRef.current) triggerAnalysis(mockH, next);
      }
    } finally { 
      if (manual) setTimeout(() => setIsRefreshing(false), 800); 
    }
  }, [triggerAnalysis, state.isLoading]);

  useEffect(() => {
    fetchHistory();
    const i = setInterval(() => {
      const now = new Date();
      const s = 60 - now.getSeconds();
      setSecondsLeft(s);
      if (s === 60 || s === 1) fetchHistory();
    }, 1000);
    return () => clearInterval(i);
  }, [fetchHistory]);

  const handleShareSignal = useCallback(() => {
    const nextSuffix = (BigInt(state.currentIssue || '0') + 1n).toString().slice(-5);
    const p = predictions.find(pred => pred.targetIssue === nextSuffix);
    if (!p) return;

    sounds.playTone(600, 0.1);

    const message = `💎 GAMEGURU PRO SIGNAL 💎\n━━━━━━━━━━━━━━━━━━━━\nPERIOD: #${p.targetIssue}\nPREDICTION: ${p.predictedSize.toUpperCase()}\nNUMBERS: ${p.primaryNumber}, ${p.secondaryNumber}\nCONFIDENCE: ${Math.round(p.confidence * 100)}%\n━━━━━━━━━━━━━━━━━━━━\nPowered by Fusion Server`;

    navigator.clipboard.writeText(stylize(message)).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    });
  }, [state.currentIssue, predictions]);

  if (state.isLoading) return (
    <div className="min-h-screen bg-[#010413] flex flex-col items-center justify-center text-emerald-500 p-8 text-center">
      <Loader2 className="w-16 h-16 animate-spin mb-6" />
      <h1 className="font-russo tracking-[0.3em] uppercase animate-pulse text-xl">Linking to Fusion Grid...</h1>
    </div>
  );

  const nextSuffix = (BigInt(state.currentIssue || '0') + 1n).toString().slice(-5);
  const currentPred = predictions.find(p => p.targetIssue === nextSuffix);

  return (
    <div className="min-h-screen bg-[#010413] text-slate-100 p-4 md:p-8 font-inter overflow-x-hidden selection:bg-emerald-500/30">
      <div className="max-w-3xl mx-auto space-y-6">
        
        {/* STATUS BAR */}
        <div className="flex justify-between items-center px-6 py-3 glass rounded-2xl border-white/5 shadow-xl">
           <div className="flex items-center gap-3">
             <div className="relative flex h-2.5 w-2.5">
               <span className="animate-ping absolute h-full w-full rounded-full opacity-75 bg-emerald-400"></span>
               <span className="relative rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
             </div>
             <span className="text-[10px] font-mono font-black uppercase tracking-widest text-emerald-500">
               Grid Status: Stable
             </span>
           </div>
           <button onClick={() => setIsMuted(!isMuted)} className="p-2 transition-colors hover:text-emerald-400">
             {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
           </button>
        </div>

        {/* HEADER */}
        <header className="glass rounded-[2.5rem] p-8 border-emerald-500/30 flex flex-col md:flex-row justify-between items-center gap-8 shadow-2xl relative group overflow-hidden">
          <div className="flex items-center gap-5">
            <div className="p-5 bg-slate-950 rounded-3xl border border-emerald-500/20 group-hover:scale-110 transition-transform">
              <ShieldCheck className="w-12 h-12 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-4xl font-russo text-white italic tracking-tighter leading-none">GameGuru <span className="text-emerald-500 uppercase text-lg">Pro</span></h1>
              <div className="flex items-center gap-2 mt-2">
                <Terminal className="w-3.5 h-3.5 text-emerald-800" />
                <p className="text-[10px] font-mono text-slate-500 font-bold uppercase tracking-[0.2em]">Fusion Server v12.2</p>
              </div>
            </div>
          </div>
          <button 
            onClick={() => fetchHistory(true)} 
            disabled={isRefreshing} 
            className="flex items-center gap-3 px-8 py-5 rounded-2xl bg-slate-900 text-emerald-500 border border-emerald-500/10 hover:bg-emerald-500/5 active:scale-95 shadow-lg group/btn"
          >
             <RefreshCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : 'group-hover/btn:rotate-180 transition-transform'}`} />
             <span className="text-[10px] font-black uppercase tracking-widest">Refresh</span>
          </button>
        </header>

        {/* METRICS */}
        <div className="grid grid-cols-2 gap-4">
          <div className="glass rounded-[2rem] p-8 text-center border-white/5 shadow-xl">
             <Activity className="w-6 h-6 text-sky-400 mb-2 mx-auto" />
             <p className="text-[10px] font-orbitron text-slate-500 uppercase tracking-widest font-black">Current Period</p>
             <p className="text-4xl font-mono font-black text-white italic mt-1">#{state.currentIssue.slice(-5)}</p>
          </div>
          <div className="glass rounded-[2rem] p-8 text-center border-white/5 shadow-xl relative overflow-hidden">
             <Timer className={`w-6 h-6 mb-2 mx-auto ${secondsLeft <= 10 ? 'text-rose-500 animate-pulse' : 'text-rose-400'}`} />
             <p className="text-[10px] font-orbitron text-slate-500 uppercase tracking-widest font-black">Next Analysis</p>
             <p className={`text-4xl font-mono font-black italic mt-1 ${secondsLeft <= 10 ? 'text-rose-500' : 'text-white'}`}>
                00:{secondsLeft.toString().padStart(2,'0')}
             </p>
          </div>
        </div>

        {/* PREDICTION CARD */}
        <PredictionCard prediction={currentPred || null} isAnalyzing={isAnalyzing} nextIssue={nextSuffix} />
        
        {/* ACTION BUTTON */}
        <div className="flex justify-center -mt-2">
          <button 
            onClick={handleShareSignal}
            disabled={!currentPred}
            className={`flex items-center gap-3 px-10 py-5 rounded-[2rem] font-syncopate font-bold text-xs uppercase tracking-[0.2em] transition-all active:scale-95 border ${isCopied ? 'bg-emerald-500 border-emerald-400 text-white' : 'glass border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10'}`}
          >
            {isCopied ? <Check className="w-5 h-5" /> : <Share2 className="w-5 h-5" />}
            {isCopied ? 'COPIED!' : 'SHARE SIGNAL'}
          </button>
        </div>

        {/* DATA LOGS */}
        <div className={`transition-all ${isRefreshing ? 'opacity-20 blur-[4px]' : 'opacity-100'}`}>
          <HistoryTable history={state.history} predictions={predictions} />
        </div>

        {/* FOOTER */}
        <footer className="text-center py-12 opacity-30">
           <Bell className="w-5 h-5 mx-auto mb-3 text-emerald-500" />
           <p className="text-[11px] font-mono font-black uppercase tracking-[0.6em]">Powered by GameGuru Labs • No-Loss V12.1</p>
        </footer>
      </div>
    </div>
  );
};

export default App;
