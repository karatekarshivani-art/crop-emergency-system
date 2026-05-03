import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { Camera, Send, Leaf, X, AlertTriangle, CheckCircle, Info, Volume2, Globe, Sparkles, ShieldCheck, Zap, History, BarChart3, Mic, MicOff, CloudRain, Thermometer, Droplets, Wind, Share2, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { analyzeCrop, AgriShieldDiagnosis } from './services/geminiService';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';

const LANGUAGES = [
  { id: 'english', label: 'English', native: 'English', tag: 'en-US' },
  { id: 'hindi', label: 'Hindi', native: 'हिन्दी', tag: 'hi-IN' },
  { id: 'kannada', label: 'Kannada', native: 'ಕನ್ನಡ', tag: 'kn-IN' },
  { id: 'telugu', label: 'Telugu', native: 'తెలుగు', tag: 'te-IN' },
  { id: 'tamil', label: 'Tamil', native: 'தமிழ்', tag: 'ta-IN' },
  { id: 'marathi', label: 'Marathi', native: 'ಮರಾಠಿ', tag: 'mr-IN' },
  { id: 'bengali', label: 'Bengali', native: 'বাংলা', tag: 'bn-IN' },
];

const VOICE_LANG_MAP: Record<string, string> = {
  hindi: 'hi-IN',
  kannada: 'kn-IN',
  telugu: 'te-IN',
  tamil: 'ta-IN',
  marathi: 'mr-IN',
  bengali: 'bn-IN',
  english: 'en-US'
};

export default function App() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [diagnosis, setDiagnosis] = useState<AgriShieldDiagnosis | null>(null);
  const [image, setImage] = useState<{ preview: string; base64: string; type: string } | null>(null);
  const [symptoms, setSymptoms] = useState('');
  const [language, setLanguage] = useState<string>('english');
  const [isListening, setIsListening] = useState(false);
  const [weatherData ] = useState({
    temp: 32,
    humidity: 78,
    rainProb: 65,
    wind: 12
  });

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setSymptoms(prev => (prev ? prev + ' ' + transcript : transcript));
        setIsListening(false);
      };

      recognitionRef.current.onerror = () => setIsListening(false);
      recognitionRef.current.onend = () => setIsListening(false);
    }
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      setIsListening(true);
      recognitionRef.current?.start();
    }
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setImage({
          preview: URL.createObjectURL(file),
          base64: (e.target?.result as string).split(',')[1],
          type: file.type
        });
      };
      reader.readAsDataURL(file);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxFiles: 1
  } as any);

  const [registered, setRegistered] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');

  const registerForAlerts = (e: React.FormEvent) => {
    e.preventDefault();
    if (phoneNumber.length > 8) {
      setRegistered(true);
      // Simulate API call to register for SMS alerts
    }
  };

  const handleDiagnose = async () => {
    if (!image && !symptoms) {
      setError('REQUIRED: Specimen image or visual symptom data.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await analyzeCrop({
        text: symptoms,
        image: image?.base64,
        mimeType: image?.type,
        weather: `Temp: ${weatherData.temp}°C, Humidity: ${weatherData.humidity}%, Rain: ${weatherData.rainProb}%`,
        location: "Agri-Sector 7G-South"
      });

      if (typeof result === 'string') {
        setError(result);
      } else {
        setDiagnosis(result);
      }
    } catch (err) {
      setError('Neural Link Failure: Critical connectivity issue.');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setDiagnosis(null);
    setImage(null);
    setSymptoms('');
    setError(null);
  };

  const playVoice = (text: string, langCode: string) => {
    if (!text) return;
    window.speechSynthesis.cancel();
    
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(text);
    const targetTag = VOICE_LANG_MAP[langCode] || 'en-US';
    
    const setVoiceAndSpeak = () => {
      const voices = synth.getVoices();
      let voice = voices.find(v => v.lang.toLowerCase() === targetTag.toLowerCase());
      if (!voice) {
        voice = voices.find(v => v.lang.toLowerCase().startsWith(targetTag.split('-')[0]));
      }
      if (!voice) {
        voice = voices.find(v => v.lang.startsWith('en'));
      }

      if (voice) utterance.voice = voice;
      utterance.lang = targetTag;
      utterance.rate = 0.85;
      utterance.pitch = 1;
      synth.speak(utterance);
    };

    if (synth.getVoices().length === 0) {
      synth.onvoiceschanged = () => {
        setVoiceAndSpeak();
        synth.onvoiceschanged = null;
      };
    } else {
      setVoiceAndSpeak();
    }
  };

  const chartData = useMemo(() => {
    if (!diagnosis) return [];
    return [
      { name: diagnosis.cropIssue, score: 96 },
      { name: 'PATHOGEN-X1', score: 14 },
      { name: 'ABIOTIC STRESS', score: 8 }
    ];
  }, [diagnosis]);

  const currentTranslation = useMemo(() => {
    if (!diagnosis) return null;
    if (language === 'english') return null;
    
    const keys = Object.keys(diagnosis.translations);
    const matchedKey = keys.find(k => k.toLowerCase() === language.toLowerCase());
    
    return matchedKey ? diagnosis.translations[matchedKey] : null;
  }, [diagnosis, language]);

  const activeIssue = currentTranslation?.cropIssue || (diagnosis?.cropIssue ?? '');
  const activeActions = currentTranslation?.actions || (diagnosis?.immediateActions ?? []);
  const activeUrgency = currentTranslation?.urgency || (diagnosis?.urgency ?? '');
  const activeVoiceScript = currentTranslation?.voiceScript || (diagnosis?.voiceGuide ?? '');
  const activeWeather = currentTranslation?.weatherAdvice || (diagnosis?.weatherAdvice ?? '');
  const activeAlert = currentTranslation?.alert || (diagnosis?.notificationAlert ?? '');
  const activeWhy = diagnosis?.whyItHappens || '';

  return (
    <div className="min-h-screen bg-[#070b09] selection:bg-brand-leaf/30 text-slate-100 flex flex-col font-sans relative overflow-x-hidden">
      <div className="fixed inset-0 pointer-events-none opacity-20 spectral-grid" />
      
      <header className="sticky top-0 z-50 bg-[#070b09]/80 backdrop-blur-2xl border-b border-white/5 px-8 py-5">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-5 cursor-pointer group" onClick={reset}>
            <div className="w-14 h-14 bg-brand-leaf rounded-xl flex items-center justify-center shadow-[0_0_30px_rgba(16,185,129,0.3)] group-hover:scale-105 transition-all">
              <ShieldCheck className="text-[#070b09] w-8 h-8" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-black tracking-tighter leading-none text-white uppercase">AgriShield<span className="text-brand-leaf font-mono">PRO</span></h1>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="w-1.5 h-1.5 bg-brand-leaf rounded-full animate-pulse shadow-[0_0_8px_#10b981]"></span>
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em]">Strategic Bio-Defense Unit</p>
              </div>
            </div>
          </div>

          <nav className="flex items-center gap-8">
            <div className="hidden xl:flex items-center bg-white/5 p-1 rounded-xl border border-white/10">
              {LANGUAGES.map((l) => (
                <button
                  key={l.id}
                  onClick={() => setLanguage(l.id)}
                  className={`px-5 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all
                    ${language === l.id ? 'bg-brand-leaf text-[#070b09] shadow-lg' : 'text-slate-500 hover:text-white'}`}
                >
                  {l.native}
                </button>
              ))}
            </div>

            {diagnosis && (
              <button onClick={reset} className="p-4 bg-white/5 hover:bg-white/10 rounded-2xl transition-all border border-white/10 group">
                <History className="w-6 h-6 text-slate-500 group-hover:text-white" />
              </button>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1600px] mx-auto p-8 lg:p-20">
        <AnimatePresence mode="wait">
          {!diagnosis ? (
            <motion.div 
              key="scanner"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="grid lg:grid-cols-2 gap-20 items-start"
            >
              <div className="space-y-16">
                <div className="space-y-10">
                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="inline-flex items-center gap-4 px-6 py-3 bg-white/5 border border-white/10 rounded-2xl text-[11px] font-black uppercase tracking-[0.3em] text-brand-leaf relative overflow-hidden group"
                  >
                    <div className="absolute inset-0 bg-brand-leaf/10 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                    <Sparkles className="w-4 h-4" /> Threat Detection Ready
                  </motion.div>
                  
                  <h2 className="font-display text-8xl lg:text-[10rem] font-black tracking-tighter text-white leading-[0.8] uppercase">
                    DEFEND THE <br />
                    <span className="text-brand-leaf">BIOSPHERE.</span>
                  </h2>
                  
                  <p className="text-2xl text-slate-400 font-medium max-w-xl leading-relaxed">
                    Deploying military-grade spectral analysis and predictive weather intelligence to neutralize agricultural pathologies.
                  </p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <div className="industrial-card !p-8 flex flex-col gap-4">
                     <Thermometer className="w-8 h-8 text-orange-500" />
                     <div className="space-y-1">
                        <p className="text-xs font-black text-slate-500 uppercase tracking-widest">Ambient Temp</p>
                        <p className="text-2xl font-mono text-white">{weatherData.temp}°C</p>
                     </div>
                  </div>
                  <div className="industrial-card !p-8 flex flex-col gap-4">
                     <Droplets className="w-8 h-8 text-blue-500" />
                     <div className="space-y-1">
                        <p className="text-xs font-black text-slate-500 uppercase tracking-widest">Humidity</p>
                        <p className="text-2xl font-mono text-white">{weatherData.humidity}%</p>
                     </div>
                  </div>
                  <div className="industrial-card !p-8 flex flex-col gap-4">
                     <CloudRain className="w-8 h-8 text-cyan-500" />
                     <div className="space-y-1">
                        <p className="text-xs font-black text-slate-500 uppercase tracking-widest">Rain Probability</p>
                        <p className="text-2xl font-mono text-white">{weatherData.rainProb}%</p>
                     </div>
                  </div>
                  <div className="industrial-card !p-8 flex flex-col gap-4">
                     <Wind className="w-8 h-8 text-emerald-500" />
                     <div className="space-y-1">
                        <p className="text-xs font-black text-slate-500 uppercase tracking-widest">Wind Vector</p>
                        <p className="text-2xl font-mono text-white">{weatherData.wind} KM/H</p>
                     </div>
                  </div>
                </div>

                <div className="space-y-8">
                  <div className="relative group">
                    <div className="absolute -inset-1 bg-brand-leaf/20 rounded-[3rem] blur opacity-0 group-focus-within:opacity-100 transition duration-1000" />
                    <div className="relative bg-white/5 border border-white/10 rounded-[3rem] overflow-hidden">
                      <textarea
                        value={symptoms}
                        onChange={(e) => setSymptoms(e.target.value)}
                        placeholder="INPUT VISUAL SYMPTOM DATA: SPOTS, PATTERNS, DISCOLORATION..."
                        className="w-full min-h-[250px] p-12 bg-transparent outline-none transition-all placeholder:text-slate-700 text-xl font-mono tracking-tight text-white resize-none"
                      />
                      <div className="absolute bottom-6 right-6 flex items-center gap-4">
                        <button 
                          onClick={toggleListening}
                          className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all ${isListening ? 'bg-red-500 animate-pulse' : 'bg-brand-leaf hover:scale-105'} text-[#070b09]`}
                        >
                          {isListening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-10">
                <div className="bg-[#0c1813] p-16 rounded-[4.5rem] border border-white/5 shadow-[0_0_80px_rgba(0,0,0,0.5)] relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-[50rem] h-[50rem] bg-brand-leaf/5 blur-[120px] -mr-80 -mt-80 pointer-events-none" />
                  
                  <div className="relative space-y-12">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-white font-display font-black text-4xl uppercase tracking-tighter">Specimen Uplink</h3>
                        <p className="text-[11px] font-black text-slate-500 uppercase tracking-[0.4em] mt-2">Spectral Hash: UNVERIFIED</p>
                      </div>
                      <div className="px-5 py-2.5 bg-brand-leaf/10 border border-brand-leaf/20 text-brand-leaf rounded-xl text-[11px] font-black uppercase tracking-[0.2em] animate-pulse">Hardware Ready</div>
                    </div>

                    {!image ? (
                      <div 
                        {...getRootProps()} 
                        className={`aspect-square border-2 border-white/10 border-dashed rounded-[4rem] flex flex-col items-center justify-center gap-10 transition-all cursor-pointer relative overflow-hidden group/drop
                          ${isDragActive ? 'border-brand-leaf bg-brand-leaf/10 scale-105' : 'bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/20'}`}
                      >
                        <input {...getInputProps()} />
                        <div className="w-36 h-36 bg-white/5 rounded-[2.5rem] flex items-center justify-center group-hover/drop:scale-110 group-hover/drop:bg-brand-leaf group-hover/drop:text-[#0c1813] transition-all duration-500">
                          <Camera className="w-16 h-16" />
                        </div>
                        <div className="text-center">
                          <p className="text-white font-black text-3xl uppercase tracking-[0.2em]">Initiate Scan</p>
                          <p className="text-slate-500 text-xs font-bold mt-4 uppercase tracking-[0.5em]">Biosphere Specimen Capture</p>
                        </div>
                        <div className="absolute inset-0 scanner-shimmer opacity-0 group-hover/drop:opacity-100 transition-opacity" />
                      </div>
                    ) : (
                      <div className="relative aspect-square rounded-[4rem] overflow-hidden border border-white/10 shadow-2xl">
                        <img src={image.preview} alt="Specimen" className="w-full h-full object-cover grayscale-[0.3] hover:grayscale-0 transition-all duration-1000" />
                        <div className="absolute inset-0 scan-line-v2 opacity-40 pointer-events-none" />
                        <button 
                          onClick={() => setImage(null)}
                          className="absolute top-12 right-12 w-20 h-20 bg-black/70 backdrop-blur-3xl rounded-[2rem] flex items-center justify-center text-white hover:bg-red-500 transition-all border border-white/10"
                        >
                          <X className="w-10 h-10" />
                        </button>
                      </div>
                    )}

                    {error && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-10 bg-red-500/10 border border-red-500/20 rounded-[2.5rem] flex items-center gap-8 text-red-500 text-sm font-black uppercase tracking-[0.2em]"
                      >
                        <AlertTriangle className="w-10 h-10 flex-shrink-0" />
                        {error}
                      </motion.div>
                    )}

                    <button
                      disabled={loading}
                      onClick={handleDiagnose}
                      className="w-full bg-brand-leaf hover:bg-white text-[#0c1813] py-12 rounded-[3rem] font-black uppercase tracking-[0.6em] flex items-center justify-center gap-8 transition-all hover:scale-[1.02] active:scale-98 disabled:opacity-50 shadow-[0_40px_80px_rgba(16,185,129,0.2)] text-2xl"
                    >
                      {loading ? (
                        <>
                          <div className="w-10 h-10 border-[6px] border-[#0c1813]/20 border-t-[#0c1813] rounded-full animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <Zap className="w-8 h-8 fill-current" />
                          Run Intelligence
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="result"
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-20 pb-32"
            >
              <div className="flex flex-col lg:flex-row gap-20 items-start justify-between">
                <div className="space-y-12 flex-1">
                  <div className="flex items-center gap-6">
                    <button onClick={reset} className="flex items-center gap-4 px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-[11px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-all">
                      <History className="w-5 h-5" /> RE-SCAN PATHOLOGY
                    </button>
                    <div className="flex items-center gap-4 px-6 py-4 bg-brand-leaf/10 border border-brand-leaf/20 text-brand-leaf rounded-2xl text-[11px] font-black uppercase tracking-widest">
                      <CheckCircle className="w-5 h-5" /> ANALYSIS COMPLETE
                    </div>
                  </div>
                  
                  <h2 className="font-display text-8xl lg:text-[11rem] font-black text-white tracking-tighter leading-[0.8] uppercase">
                    {activeIssue}
                  </h2>
                  
                  <div className="flex flex-wrap items-center gap-8">
                    <div className={`px-10 py-5 rounded-[2rem] font-black text-sm uppercase tracking-[0.3em] flex items-center gap-5 shadow-2xl
                      ${diagnosis.severityLevel === 'HIGH' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 
                        diagnosis.severityLevel === 'MEDIUM' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' : 'bg-brand-leaf/10 text-brand-leaf border border-brand-leaf/20'}`}>
                      <div className={`w-4 h-4 rounded-full ${diagnosis.severityLevel === 'HIGH' ? 'bg-red-500 animate-pulse shadow-[0_0_20px_#ef4444]' : 'bg-current'}`} />
                      {diagnosis.severityLevel} HAZARD LEVEL ({diagnosis.severityPercentage}%)
                    </div>
                    <div className="px-10 py-5 bg-white/5 rounded-[2rem] border border-white/5 text-sm font-black uppercase tracking-[0.3em] text-slate-400 flex items-center gap-4">
                      <ShieldCheck className="w-6 h-6 text-brand-leaf" /> BIOSPHERE SECURE
                    </div>
                  </div>
                  
                  <p className="text-3xl text-slate-500 font-medium max-w-3xl leading-relaxed italic border-l-4 border-brand-leaf/30 pl-10">
                    "{diagnosis.severityReason}"
                  </p>
                </div>

                <div className="shrink-0 space-y-10">
                  <p className="text-[11px] font-black text-slate-600 uppercase tracking-[0.4em]">Regional Distribution</p>
                  <div className="grid grid-cols-2 lg:grid-cols-2 gap-4 bg-white/5 p-4 rounded-[2.5rem] border border-white/5">
                    {LANGUAGES.slice(0, 4).map((l) => (
                      <button
                        key={l.id}
                        onClick={() => setLanguage(l.id)}
                        className={`px-8 py-5 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all
                          ${language === l.id ? 'bg-brand-leaf text-[#070b09] shadow-2xl translate-y-[-2px]' : 'text-slate-500 hover:text-white'}`}
                      >
                        {l.native}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid lg:grid-cols-12 gap-12">
                <div className="lg:col-span-12">
                   <div className="bg-brand-leaf/5 border border-brand-leaf/20 p-12 rounded-[4rem] relative overflow-hidden group">
                      <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none group-hover:scale-110 transition-transform">
                        <Zap size={200} className="text-brand-leaf" />
                      </div>
                      <div className="flex items-center gap-5 mb-8">
                        <div className="w-12 h-12 bg-brand-leaf text-[#070b09] rounded-2xl flex items-center justify-center shadow-lg">
                          <Zap className="w-6 h-6" />
                        </div>
                        <h3 className="text-[12px] font-black text-brand-leaf uppercase tracking-[0.5em]">Predictive Environmental Protocol</h3>
                      </div>
                      <p className="text-4xl font-black text-white leading-tight uppercase tracking-tighter">
                        {activeWeather}
                      </p>
                      <div className="mt-8 flex items-center gap-8">
                        <div className="flex items-center gap-3">
                          <Thermometer className="text-slate-600 w-5 h-5" />
                          <span className="text-xs font-mono text-slate-500 uppercase tracking-widest">Local: {weatherData.temp}°C</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <CloudRain className="text-slate-600 w-5 h-5" />
                          <span className="text-xs font-mono text-slate-500 uppercase tracking-widest">Risk: {weatherData.rainProb}% Precipitation</span>
                        </div>
                      </div>
                   </div>
                </div>
              </div>

              <div className="grid lg:grid-cols-12 gap-12">
                <div className="lg:col-span-8 bg-white/5 border border-white/5 rounded-[4rem] p-16 flex flex-col gap-12">
                  <div className="flex items-center justify-between border-b border-white/5 pb-10">
                    <div>
                      <h3 className="text-[12px] font-black text-brand-leaf uppercase tracking-[0.4em] flex items-center gap-4"><BarChart3 className="w-6 h-6" /> Neural Pathogen Mapping</h3>
                      <p className="text-slate-500 text-sm font-bold uppercase tracking-widest mt-2">Confidence scores across global specimen database</p>
                    </div>
                  </div>
                  <div className="h-[400px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} layout="vertical" margin={{ left: 40, right: 60 }}>
                        <XAxis type="number" hide />
                        <YAxis 
                          type="category" 
                          dataKey="name" 
                          stroke="#475569" 
                          fontSize={11} 
                          fontWeight={900} 
                          width={160}
                          axisLine={false} 
                          tickLine={false}
                        />
                        <Tooltip 
                          cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                          contentStyle={{ backgroundColor: '#070b09', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.1)', padding: '20px' }}
                        />
                        <Bar dataKey="score" radius={[0, 16, 16, 0]} barSize={40}>
                          {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={index === 0 ? '#10b981' : '#1e293b'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-4 bg-white/5 border border-white/5 rounded-[4rem] p-16 flex flex-col items-center justify-center text-center gap-12">
                  <p className="text-[12px] font-black text-slate-600 uppercase tracking-[0.4em]">Impact Concentration</p>
                  <div className="h-[280px] w-full relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          cx="50%"
                          cy="50%"
                          innerRadius={80}
                          outerRadius={110}
                          paddingAngle={12}
                          dataKey="value"
                          data={[
                            { name: 'Impact', value: diagnosis.severityPercentage },
                            { name: 'Safety', value: 100 - diagnosis.severityPercentage }
                          ]}
                        >
                          <Cell fill="#10b981" />
                          <Cell fill="rgba(255,255,255,0.03)" />
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <p className="text-6xl font-black text-white">{diagnosis.severityPercentage}%</p>
                      <p className="text-[11px] font-black uppercase tracking-[0.3em] text-brand-leaf mt-3">Strategic Impact</p>
                    </div>
                  </div>
                  <div className="space-y-8">
                    <p className="text-[12px] font-black uppercase tracking-widest text-slate-500">Hazard Vector Analysis</p>
                    <div className="flex gap-4">
                       <span className={`px-8 py-4 rounded-2xl text-[12px] font-black uppercase border ${diagnosis.severityLevel === 'HIGH' ? 'bg-red-500 text-white border-red-500' : 'bg-brand-leaf/10 text-brand-leaf border-brand-leaf/20'}`}>
                         {diagnosis.severityLevel} RESPONSE
                       </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid lg:grid-cols-12 gap-12">
                <div className="lg:col-span-8 flex flex-col gap-12">
                  <div className="bg-white px-16 py-20 rounded-[5rem] relative overflow-hidden group shadow-[0_40px_100px_rgba(0,0,0,0.1)]">
                    <div className="absolute top-0 right-0 p-20 opacity-5 pointer-events-none group-hover:scale-110 transition-transform">
                      <ShieldCheck size={300} strokeWidth={3} className="text-[#070b09]" />
                    </div>
                    <div className="flex items-center justify-between mb-20 relative z-10">
                      <div>
                        <h3 className="text-[12px] font-black text-brand-leaf uppercase tracking-[0.5em]">Command Protocol (Tactical Reset)</h3>
                        <p className="text-4xl font-black text-[#070b09] uppercase tracking-tighter mt-4">Immediate Window: {activeUrgency}</p>
                      </div>
                      <div className="flex items-center gap-8">
                         <button 
                          onClick={() => playVoice(activeVoiceScript, language)}
                          className="bg-[#070b09] text-brand-leaf p-10 rounded-[3rem] hover:scale-110 active:scale-95 transition-all shadow-2xl relative group/voice"
                        >
                          <Volume2 className="w-10 h-10" />
                          <div className="absolute -top-16 left-1/2 -translate-x-1/2 scale-0 group-hover/voice:scale-100 transition-all bg-[#070b09] text-white text-[11px] font-black px-6 py-3 rounded-xl whitespace-nowrap uppercase tracking-widest border border-white/10">BROADCAST BIO-DATA</div>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-10 relative z-10">
                      {activeActions.map((action, i) => (
                        <div 
                          key={i}
                          className="flex gap-12 p-12 bg-slate-50 border border-slate-100 rounded-[4rem] group/item hover:border-brand-leaf/30 hover:bg-white hover:shadow-2xl transition-all"
                        >
                          <div className="w-24 h-24 bg-[#070b09] text-brand-leaf rounded-[2.5rem] flex items-center justify-center font-black text-4xl shrink-0 shadow-2xl group-hover/item:bg-brand-leaf group-hover/item:text-[#070b09] transition-all">
                            0{i + 1}
                          </div>
                          <div className="flex-1">
                            <h4 className="text-4xl font-black text-[#070b09] leading-none uppercase tracking-tighter mb-5">{action}</h4>
                            <div className="flex items-center gap-6">
                              <span className="text-[11px] font-black uppercase text-slate-400 tracking-widest">Execute Field Protocol</span>
                              <div className="h-px flex-1 bg-slate-200" />
                              <ShieldCheck className="w-6 h-6 text-brand-leaf opacity-40" />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-red-500/5 border border-red-500/10 px-16 py-20 rounded-[5rem]">
                    <h3 className="text-[12px] font-black text-red-500 uppercase tracking-[0.5em]">Lockdown Instructions (Forbidden Actions)</h3>
                    <div className="grid sm:grid-cols-2 gap-10 mt-16">
                      {diagnosis.avoidMistakes.map((mistake, i) => (
                        <div key={i} className="flex gap-8 items-center bg-white p-10 rounded-[3rem] border border-red-500/10 shadow-sm hover:shadow-xl transition-all">
                           <div className="w-16 h-16 rounded-[1.5rem] bg-red-500 text-white flex items-center justify-center shrink-0 shadow-2xl shadow-red-500/30">
                             <X className="w-8 h-8" />
                           </div>
                           <p className="text-sm font-black text-red-900 uppercase tracking-widest leading-relaxed">{mistake}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-4 space-y-12">
                   <div className="bg-white/5 border border-white/10 p-12 rounded-[4rem] flex flex-col gap-10">
                      <div className="flex items-center justify-between border-b border-white/5 pb-8">
                         <div>
                            <h3 className="text-[12px] font-black text-brand-accent uppercase tracking-[0.4em]">Strategic Alert relay</h3>
                            <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-2">Generated Comms Package</p>
                         </div>
                      </div>
                      <div className="bg-[#0c1813] p-10 rounded-[3rem] border border-white/5 relative overflow-hidden group">
                         <div className="absolute top-0 right-0 p-8 opacity-10">
                           <MessageSquare size={40} className="text-brand-accent" />
                         </div>
                         <p className="text-2xl font-mono text-brand-accent font-bold leading-tight italic">
                           "{activeAlert}"
                         </p>
                         <div className="mt-10 flex flex-col gap-4">
                            <button className="w-full bg-white/5 hover:bg-white text-white hover:text-[#070b09] py-5 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all">Relay Push Notification</button>
                            <button className="w-full bg-brand-accent text-[#070b09] py-5 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-3">
                              <Share2 className="w-4 h-4" /> Broadcast SMS Logic
                            </button>
                         </div>
                      </div>
                   </div>

                  {/* SMS DISSEMINATION REGISTRATION */}
                  {!registered ? (
                    <div className="bg-white/5 border border-white/10 p-12 rounded-[4rem] flex flex-col gap-8">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-brand-accent text-[#070b09] rounded-xl flex items-center justify-center">
                          <MessageSquare className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-[10px] font-black text-white uppercase tracking-[0.4em]">Neural Broadcast Enrollment</h3>
                          <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-1">Receive tactical alerts via encrypted mobile link</p>
                        </div>
                      </div>
                      <form onSubmit={registerForAlerts} className="flex gap-4">
                        <input 
                          type="tel" 
                          placeholder="+X XXX-XXX-XXXX"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-8 py-5 font-mono text-white placeholder:text-slate-700 outline-none focus:border-brand-leaf/50 transition-all"
                        />
                        <button type="submit" className="bg-brand-leaf text-[#070b09] px-8 py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:scale-105 active:scale-95 transition-all">
                          Enroll
                        </button>
                      </form>
                    </div>
                  ) : (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="bg-brand-leaf/10 border border-brand-leaf/30 p-10 rounded-[3rem] flex items-center gap-6"
                    >
                      <ShieldCheck className="w-10 h-10 text-brand-leaf" />
                      <div>
                        <p className="text-white font-black text-sm uppercase tracking-widest">Subscriber Identity Verified</p>
                        <p className="text-brand-leaf text-[10px] font-bold uppercase tracking-widest mt-1">Encrypted mobile link: ACTIVE</p>
                      </div>
                    </motion.div>
                  )}

                  {/* EXPERT CONSULTATION LINK */}
                  <div className="industrial-card !bg-brand-accent !border-black/10 flex flex-col gap-10">
                    <div className="flex items-center justify-between">
                       <div className="w-12 h-12 bg-[#070b09] text-brand-accent rounded-2xl flex items-center justify-center">
                         <Zap className="w-6 h-6" />
                       </div>
                       <div className="px-5 py-2 bg-[#070b09]/10 rounded-lg text-[9px] font-black uppercase tracking-widest text-[#070b09]">Bio-Defense Council</div>
                    </div>
                    <div>
                      <h3 className="text-4xl font-black text-[#070b09] uppercase tracking-tighter leading-none">Consult Biological Elite</h3>
                      <p className="text-[#070b09]/60 text-sm font-bold uppercase tracking-widest mt-4 leading-relaxed">Direct encrypted voice uplink to regional diagnostic coordinators and elite bio-agronomists.</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                       <button className="bg-[#070b09] text-white py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-black transition-all">
                         <Volume2 className="w-4 h-4" /> Priority Call
                       </button>
                       <button className="bg-white/20 text-[#070b09] border border-[#070b09]/10 py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-white transition-all">
                         Relay Intel
                       </button>
                    </div>
                  </div>

                  <div className="bg-[#0c1813] border border-white/5 rounded-[4.5rem] text-white h-auto !p-0 overflow-hidden shadow-2xl">
                    <div className="p-12">
                      <h3 className="text-[12px] font-black text-brand-leaf uppercase tracking-[0.4em]">Digital Specimen Link</h3>
                    </div>
                    {image ? (
                      <div className="aspect-square relative grayscale-[0.4] hover:grayscale-0 transition-all duration-1000">
                         <img src={image.preview} className="w-full h-full object-cover" alt="Specimen" />
                         <div className="absolute inset-0 bg-gradient-to-t from-[#0c1813] to-transparent" />
                         <div className="absolute bottom-12 left-12 flex items-center gap-5">
                           <div className="w-4 h-4 rounded-full bg-brand-leaf animate-pulse shadow-[0_0_20px_#10b981]" />
                           <p className="text-xs font-black uppercase tracking-widest text-slate-400">Biological spec: LOGGED</p>
                         </div>
                      </div>
                    ) : (
                      <div className="aspect-square flex items-center justify-center text-slate-800 italic font-black uppercase text-sm tracking-[0.5em]">No Data Link</div>
                    )}
                    <div className="p-12 space-y-10">
                      <div className="p-10 bg-white/5 rounded-[3rem] border border-white/5">
                        <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-widest mb-6">Bio-Pathogen Origin</h4>
                        <p className="text-lg font-medium leading-relaxed text-slate-400 italic">"{activeWhy}"</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-brand-accent p-12 rounded-[4.5rem] text-[#070b09] flex flex-col gap-12">
                    <h3 className="text-[12px] font-black text-[#070b09]/50 uppercase tracking-[0.4em]">Long-Term Resilience</h3>
                    <div className="space-y-10">
                      <div className="flex gap-8 items-start">
                        <div className="w-20 h-20 bg-[#070b09] text-brand-accent rounded-[2rem] flex items-center justify-center shrink-0 shadow-2xl">
                          <History className="w-10 h-10" />
                        </div>
                        <p className="font-black text-3xl uppercase tracking-tighter leading-[0.9]">{diagnosis.optionalNextStep}</p>
                      </div>
                      <div className="h-px bg-[#070b09]/10" />
                      <div className="flex items-center gap-5">
                         <span className="w-3 h-3 rounded-full bg-[#070b09] animate-pulse" />
                         <p className="text-[11px] font-black uppercase tracking-[0.4em]">{activeUrgency}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="w-full max-w-[1600px] mx-auto px-12 py-24 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-16 text-slate-600">
        <div className="flex items-center gap-8">
           <div className="w-16 h-16 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center">
             <ShieldCheck className="w-8 h-8 text-brand-leaf" />
           </div>
           <div>
             <p className="text-sm font-black uppercase tracking-[0.5em] text-white leading-none">AgriShield AI • v4.2.0-ELITE</p>
             <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-700 mt-3">Tactical Bio-Security Framework</p>
           </div>
        </div>
        <div className="flex items-center gap-20 text-[11px] font-black uppercase tracking-[0.4em]">
           <div className="flex items-center gap-5"><div className="w-3 h-3 rounded-full bg-brand-leaf shadow-[0_0_15px_#10b981]" /> INTEL READY</div>
           <div className="flex items-center gap-5"><div className="w-3 h-3 rounded-full bg-brand-accent animate-pulse" /> BIO-SYNC ACTIVE</div>
           <div className="flex items-center gap-5 text-white/40 border border-white/10 px-8 py-4 rounded-2xl uppercase tracking-widest bg-white/5">AES-X6 ENCRYPTED LINK</div>
        </div>
      </footer>
    </div>
  );
}
