import React, { useState } from 'react';
import { generateLoveLetter } from '../services/geminiService';
import { LoveLetterParams } from '../types';
import { Heart, Sparkles, Copy, RefreshCw, ArrowLeft } from 'lucide-react';

interface Props {
  onBack: () => void;
}

const LoveLetterGenerator: React.FC<Props> = ({ onBack }) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [formData, setFormData] = useState<LoveLetterParams>({
    partnerName: '',
    yourName: '',
    occasion: 'Just Because',
    tone: 'romantic'
  });

  const handleGenerate = async () => {
    if (!formData.partnerName || !formData.yourName) return;
    setLoading(true);
    const letter = await generateLoveLetter(formData);
    setResult(letter);
    setLoading(false);
    setStep(2);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(result);
    // Could add toast here, simple alert for now
    alert("Copied to heart (and clipboard)!");
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 relative z-20 bg-black/40 backdrop-blur-sm animate-fade-in">
      
      <div className="w-full max-w-md bg-white/10 backdrop-blur-xl border border-white/20 shadow-2xl rounded-3xl p-8 relative overflow-hidden">
        
        {/* Decorative elements */}
        <div className="absolute -top-10 -left-10 w-32 h-32 bg-pink-500/30 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-red-500/30 rounded-full blur-3xl pointer-events-none"></div>

        <button 
          onClick={step === 1 ? onBack : () => setStep(1)} 
          className="absolute top-6 left-6 text-white/60 hover:text-white transition-colors"
        >
          <ArrowLeft size={24} />
        </button>

        <div className="text-center mb-8 mt-4">
           <Heart className="w-12 h-12 text-pink-500 mx-auto mb-2 fill-pink-500 animate-bounce" />
           <h2 className="text-3xl font-script text-white">
             {step === 1 ? "Compose Your Love" : "For You"}
           </h2>
        </div>

        {step === 1 ? (
          <div className="space-y-6">
            <div className="space-y-4">
               <div>
                 <label className="block text-white/70 text-sm mb-1 font-serif">To (Their Name)</label>
                 <input 
                   type="text" 
                   value={formData.partnerName}
                   onChange={(e) => setFormData({...formData, partnerName: e.target.value})}
                   className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:border-pink-500/50 transition-colors"
                   placeholder="e.g. Juliet"
                 />
               </div>
               
               <div>
                 <label className="block text-white/70 text-sm mb-1 font-serif">From (Your Name)</label>
                 <input 
                   type="text" 
                   value={formData.yourName}
                   onChange={(e) => setFormData({...formData, yourName: e.target.value})}
                   className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:border-pink-500/50 transition-colors"
                   placeholder="e.g. Romeo"
                 />
               </div>

               <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="block text-white/70 text-sm mb-1 font-serif">Occasion</label>
                    <select 
                      value={formData.occasion}
                      onChange={(e) => setFormData({...formData, occasion: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-pink-500/50 transition-colors [&>option]:text-black"
                    >
                      <option value="Just Because">Just Because</option>
                      <option value="Anniversary">Anniversary</option>
                      <option value="Birthday">Birthday</option>
                      <option value="Valentine's Day">Valentine's Day</option>
                      <option value="Apology">Apology</option>
                      <option value="Good Morning">Good Morning</option>
                    </select>
                 </div>
                 <div>
                    <label className="block text-white/70 text-sm mb-1 font-serif">Vibe</label>
                    <select 
                      value={formData.tone}
                      onChange={(e) => setFormData({...formData, tone: e.target.value as any})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-pink-500/50 transition-colors [&>option]:text-black"
                    >
                      <option value="romantic">Romantic</option>
                      <option value="passionate">Passionate</option>
                      <option value="poetic">Poetic</option>
                      <option value="funny">Funny</option>
                    </select>
                 </div>
               </div>
            </div>

            <button 
              onClick={handleGenerate}
              disabled={loading || !formData.partnerName || !formData.yourName}
              className="w-full group relative overflow-hidden rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 p-4 font-bold text-white shadow-lg transition-all hover:scale-[1.02] hover:shadow-pink-500/25 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
              <span className="relative flex items-center justify-center gap-2">
                {loading ? (
                   <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                   <>
                     <Sparkles size={18} /> Generate Love Letter
                   </>
                )}
              </span>
            </button>
          </div>
        ) : (
          <div className="animate-fade-in space-y-6">
            <div className="bg-white/90 backdrop-blur-sm rounded-lg p-6 shadow-inner relative transform rotate-1 transition-transform hover:rotate-0">
               <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-red-400 shadow-sm"></div>
               <p className="text-gray-800 font-script text-2xl leading-relaxed whitespace-pre-wrap">
                 "{result}"
               </p>
               <p className="text-right mt-4 text-gray-600 font-serif italic text-sm">
                 — {formData.yourName}
               </p>
            </div>

            <div className="flex gap-3">
              <button 
                onClick={copyToClipboard}
                className="flex-1 flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white py-3 rounded-xl transition-colors"
              >
                <Copy size={18} /> Copy
              </button>
              <button 
                onClick={handleGenerate}
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-pink-600 to-rose-600 text-white py-3 rounded-xl shadow-lg transition-transform hover:scale-[1.02]"
              >
                {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <RefreshCw size={18} />} Another
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LoveLetterGenerator;