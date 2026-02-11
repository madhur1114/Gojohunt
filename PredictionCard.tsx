
import React, { useState, useEffect } from 'react';
import { Prediction } from '../types';
import { Cpu, Layers, Search, Target, Sparkles, ShieldCheck, Zap, Activity } from 'lucide-react';

const Loader2 = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
);

interface PredictionCardProps {
  prediction: Prediction | null;
  isAnalyzing: boolean;
  nextIssue: string;
}

const PredictionCard: React.FC<PredictionCardProps> = ({ prediction, isAnalyzing, nextIssue }) => {
  const [step, setStep] = useState(0);
  const messages = ["DECRYPTING SERVER HASH...", "SCANNING TREND VECTORS...", "STABILIZING FUSION CORE...", "FINALIZING LOGIC..."];

  useEffect(() => {
    if (isAnalyzing) {
      const i = setInterval(() => setStep(s => (s + 1) % messages.length), 700);
      return () => clearInterval(i);
    }
  }, [isAnalyzing]);

  if (isAnalyzing) {
    return (
      <div className="w-full glass rounded-[2.5rem] p-12 border-2 border-emerald-500/40 relative overflow-hidden shadow-2xl animate-fade-in">
        <div className="absolute inset-x-0 top-0 h-[2px] bg-emerald-500 animate-scanner"></div>
        <div className="flex flex-col items-center justify-center space-y-6 relative z-10">
          <div className="relative">
            <div className="w-20 h-20 border-4 border-emerald-500/10 border-t-emerald-500 rounded-full animate-spin"></div>
            <Cpu className="w-10 h-10 text-emerald-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
          </div>
          <div className="text-center">
             <p className="text-xs font-mono font-black text-emerald-500/70 tracking-widest">{messages[step]}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!prediction) {
    return (
      <div className="w-full glass rounded-[2.5rem] p-16 border border-slate-700/50 flex flex-col items-center justify-center space-y-4 opacity-50 animate-fade-in">
        <Loader2 className="w-10 h-10 text-slate-500 animate-spin" />
        <p className="font-orbitron font-black text-slate-400 uppercase tracking-widest text-xs italic">Syncing Period #{nextIssue}</p>
      </div>
    );
  }

  const isBig = prediction.predictedSize === 'Big';

  return (
    <div className="w-full glass rounded-[3rem] p-8 md:p-10 border-2 border-emerald-500/30 space-y-8 relative overflow-hidden shadow-2xl animate-fade-in">
      <div className={`absolute top-0 right-0 w-64 h-64 blur-[100px] opacity-10 ${isBig ? 'bg-blue-600' : 'bg-amber-600'}`}></div>

      <div className="flex justify-between items-center border-b border-white/5 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
             <Target className="w-4 h-4 text-emerald-500" />
             <span className="text-[10px] font-orbitron font-black text-emerald-500 uppercase tracking-widest">Next Target</span>
          </div>
          <div className="text-6xl font-orbitron font-black text-white italic tracking-tighter">#{prediction.targetIssue}</div>
        </div>
        <div className="flex flex-col items-end gap-2">
           <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="text-[10px] font-mono font-black text-emerald-400">SAFE: {Math.round(prediction.confidence * 100)}%</span>
           </div>
           <div className="w-32 h-2 bg-slate-900 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500" style={{ width: `${prediction.confidence * 100}%` }}></div>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-slate-950/80 p-10 rounded-3xl border border-white/5 text-center shadow-xl group hover:border-emerald-500/30 transition-all">
          <span className="text-[10px] font-orbitron font-black text-slate-500 uppercase tracking-widest mb-4 block">Fusion Size</span>
          <div className={`text-7xl font-orbitron font-black italic tracking-tighter ${isBig ? 'text-blue-500' : 'text-amber-500'}`}>
            {prediction.predictedSize.toUpperCase()}
          </div>
        </div>
        <div className="bg-emerald-500/5 p-10 rounded-3xl border-2 border-emerald-500/20 text-center shadow-xl group hover:bg-emerald-500/10 transition-all">
          <span className="text-[10px] font-orbitron font-black text-emerald-500 uppercase tracking-widest mb-4 block">Target Digits</span>
          <div className="flex items-center justify-center gap-8">
            <span className="text-8xl font-black-ops text-white animate-pro">{prediction.primaryNumber}</span>
            <span className="text-4xl font-black-ops text-slate-700 italic">{prediction.secondaryNumber}</span>
          </div>
        </div>
      </div>

      <div className="bg-emerald-950/20 p-6 rounded-2xl border border-emerald-500/10 shadow-inner relative">
         <div className="absolute -top-3 left-6 bg-[#010413] px-3 py-1 border border-emerald-500/30 rounded-lg flex items-center gap-2">
           <Search className="w-3 h-3 text-emerald-500" />
           <span className="text-[9px] font-black text-emerald-500 tracking-widest uppercase">System Logic</span>
         </div>
         <p className="text-sm font-mono text-slate-300 italic pt-2 leading-relaxed">"{prediction.analysis}"</p>
      </div>
    </div>
  );
};

export default PredictionCard;
