
import React from 'react';
import { HistoryItem, Prediction } from '../types';
import { TrendingUp, TrendingDown, Target, Sparkles, Trophy } from 'lucide-react';

interface HistoryTableProps {
  history: HistoryItem[];
  predictions: Prediction[];
}

const HistoryTable: React.FC<HistoryTableProps> = ({ history, predictions }) => {
  const getOutcome = (item: HistoryItem) => {
    const p = predictions.find(pred => pred.targetIssue === item.issue);
    if (!p) return { status: 'PENDING', label: '-' };
    
    if (p.primaryNumber === item.number) return { status: 'JACKPOT', label: 'JACKPOT' };
    if (p.secondaryNumber === item.number) return { status: 'ULTRA_WIN', label: 'HIT!' };
    if (p.predictedSize === item.size) return { status: 'WIN', label: 'WIN' };
    
    return { status: 'LOSS', label: 'LOSS' };
  };

  return (
    <div className="w-full overflow-hidden rounded-[2rem] glass border border-slate-700/50 shadow-2xl">
      <div className="bg-slate-900/60 p-6 border-b border-slate-700/50 flex items-center justify-between">
         <h3 className="font-black text-sm text-white uppercase italic tracking-widest flex items-center gap-3">
           <div className="p-1.5 bg-emerald-500/10 rounded-lg"><Target className="w-4 h-4 text-emerald-400" /></div>
           Server Logs
         </h3>
         <span className="text-[9px] text-slate-500 font-black uppercase tracking-[0.2em]">Live Integrity</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="text-[9px] uppercase text-slate-500 bg-slate-900/30 font-black">
            <tr>
              <th className="px-8 py-5">Period</th>
              <th className="px-8 py-5 text-center">Outcome</th>
              <th className="px-8 py-5 text-center">Spectral</th>
              <th className="px-8 py-5 text-right">Fusion</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {history.map((item, i) => {
              const { status, label } = getOutcome(item);
              return (
                <tr key={i} className="hover:bg-white/5 transition-colors group">
                  <td className="px-8 py-6 font-mono text-sm text-emerald-500 font-bold">#{item.issue}</td>
                  <td className="px-8 py-6 text-center">
                    <span className={`inline-block w-10 h-10 rounded-xl leading-[2.5rem] text-xl font-black text-white shadow-xl transform group-hover:scale-110 transition-transform ${item.color.includes('Green') ? 'bg-emerald-500' : 'bg-rose-500'}`}>
                      {item.number}
                    </span>
                  </td>
                  <td className="px-8 py-6 text-center text-[10px] font-black uppercase tracking-widest opacity-60 group-hover:opacity-100 transition-opacity">
                    {item.size}
                  </td>
                  <td className="px-8 py-6 text-right">
                    <span className={`text-[10px] font-black tracking-widest italic ${
                      status === 'JACKPOT' ? 'text-yellow-400 animate-pulse' :
                      status === 'ULTRA_WIN' ? 'text-sky-400' :
                      status === 'WIN' ? 'text-emerald-400' : 'text-rose-600 opacity-60'
                    }`}>
                      {label}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default HistoryTable;
