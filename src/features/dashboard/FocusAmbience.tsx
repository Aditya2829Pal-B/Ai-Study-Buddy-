import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Headphones, 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  CloudRain, 
  Radio, 
  Wind, 
  Waves, 
  Timer, 
  Sparkles, 
  RotateCcw,
  Sliders
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { 
  ambientEngine, 
  AMBIENT_TRACKS, 
  AmbientSoundType 
} from './ambientAudioEngine';

interface Preset {
  id: string;
  name: string;
  tracks: { type: AmbientSoundType; volume: number }[];
}

const PRESETS: Preset[] = [
  {
    id: 'lofi-rain',
    name: 'Lo-Fi in Rain',
    tracks: [
      { type: 'lofi', volume: 0.65 },
      { type: 'rain', volume: 0.5 },
    ],
  },
  {
    id: 'deep-work',
    name: 'Deep White Focus',
    tracks: [
      { type: 'whiteNoise', volume: 0.6 },
      { type: 'rain', volume: 0.35 },
    ],
  },
  {
    id: 'coastal-calm',
    name: 'Coastal Retreat',
    tracks: [
      { type: 'waves', volume: 0.7 },
      { type: 'lofi', volume: 0.4 },
    ],
  },
  {
    id: 'gentle-rain',
    name: 'Pure Rainfall',
    tracks: [
      { type: 'rain', volume: 0.8 },
    ],
  },
];

export function FocusAmbience() {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [masterVolume, setMasterVolume] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [activeTracks, setActiveTracks] = useState<Record<AmbientSoundType, boolean>>({
    rain: false,
    lofi: false,
    whiteNoise: false,
    waves: false,
  });
  const [trackVolumes, setTrackVolumes] = useState<Record<AmbientSoundType, number>>({
    rain: 0.6,
    lofi: 0.5,
    whiteNoise: 0.4,
    waves: 0.5,
  });

  // Timer feature: minutes remaining, null if off
  const [timerMinutes, setTimerMinutes] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const timerRef = useRef<number | null>(null);

  // Equalizer visualizer state simulation
  const [animBars, setAnimBars] = useState<number[]>([40, 65, 30, 80, 55, 90, 45, 70, 35, 60]);

  useEffect(() => {
    let interval: number;
    if (isPlaying) {
      interval = window.setInterval(() => {
        setAnimBars(prev => prev.map(() => Math.floor(Math.random() * 70 + 25)));
      }, 150);
    } else {
      setAnimBars([15, 20, 15, 25, 20, 15, 25, 20, 15, 20]);
    }
    return () => clearInterval(interval);
  }, [isPlaying]);

  // Handle countdown timer
  useEffect(() => {
    if (timerMinutes !== null && isPlaying) {
      setSecondsLeft(timerMinutes * 60);
    } else if (timerMinutes === null) {
      setSecondsLeft(0);
    }
  }, [timerMinutes]);

  useEffect(() => {
    if (secondsLeft > 0 && isPlaying) {
      timerRef.current = window.setInterval(() => {
        setSecondsLeft(prev => {
          if (prev <= 1) {
            handleStop();
            setTimerMinutes(null);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [secondsLeft, isPlaying]);

  // Master Play / Pause
  const handleTogglePlay = () => {
    if (isPlaying) {
      ambientEngine.pauseAll();
      setIsPlaying(false);
    } else {
      // Check if any track is active; if none, activate 'lofi' and 'rain' as default
      const hasActive = Object.values(activeTracks).some(Boolean);
      if (!hasActive) {
        ambientEngine.enableTrack('lofi');
        ambientEngine.enableTrack('rain');
        setActiveTracks(prev => ({ ...prev, lofi: true, rain: true }));
      }
      ambientEngine.playAllActive();
      setIsPlaying(true);
    }
  };

  const handleStop = () => {
    ambientEngine.pauseAll();
    setIsPlaying(false);
  };

  // Toggle individual track
  const handleToggleTrack = (type: AmbientSoundType) => {
    const willBeActive = !activeTracks[type];
    if (willBeActive) {
      ambientEngine.enableTrack(type);
      ambientEngine.setTrackVolume(type, trackVolumes[type]);
      if (!isPlaying) {
        ambientEngine.playAllActive();
        setIsPlaying(true);
      }
    } else {
      ambientEngine.disableTrack(type);
    }

    setActiveTracks(prev => ({
      ...prev,
      [type]: willBeActive,
    }));
  };

  // Track volume change
  const handleTrackVolumeChange = (type: AmbientSoundType, vol: number) => {
    setTrackVolumes(prev => ({ ...prev, [type]: vol }));
    ambientEngine.setTrackVolume(type, vol);
  };

  // Master volume change
  const handleMasterVolumeChange = (vol: number) => {
    setMasterVolume(vol);
    if (isMuted && vol > 0) setIsMuted(false);
    ambientEngine.setMasterVolume(vol);
  };

  const handleToggleMute = () => {
    if (isMuted) {
      ambientEngine.setMasterVolume(masterVolume);
      setIsMuted(false);
    } else {
      ambientEngine.setMasterVolume(0);
      setIsMuted(true);
    }
  };

  // Apply preset
  const handleApplyPreset = (preset: Preset) => {
    // Reset all tracks first
    const newActiveState: Record<AmbientSoundType, boolean> = {
      rain: false,
      lofi: false,
      whiteNoise: false,
      waves: false,
    };

    AMBIENT_TRACKS.forEach(t => ambientEngine.disableTrack(t.id));

    preset.tracks.forEach(t => {
      newActiveState[t.type] = true;
      ambientEngine.enableTrack(t.type);
      ambientEngine.setTrackVolume(t.type, t.volume);
      setTrackVolumes(prev => ({ ...prev, [t.type]: t.volume }));
    });

    setActiveTracks(newActiveState);
    if (!isPlaying) {
      ambientEngine.playAllActive();
      setIsPlaying(true);
    }
  };

  const handleMuteAll = () => {
    AMBIENT_TRACKS.forEach(t => ambientEngine.disableTrack(t.id));
    setActiveTracks({
      rain: false,
      lofi: false,
      whiteNoise: false,
      waves: false,
    });
    handleStop();
  };

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getTrackIcon = (iconName: string) => {
    switch (iconName) {
      case 'CloudRain':
        return <CloudRain className="w-5 h-5" />;
      case 'Radio':
        return <Radio className="w-5 h-5" />;
      case 'Wind':
        return <Wind className="w-5 h-5" />;
      case 'Waves':
        return <Waves className="w-5 h-5" />;
      default:
        return <Headphones className="w-5 h-5" />;
    }
  };

  const activeCount = Object.values(activeTracks).filter(Boolean).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/[0.02] border border-white/10 rounded-2xl p-6 sm:p-7 shadow-xl mb-8 relative overflow-hidden backdrop-blur-sm"
    >
      {/* Background Accent Glow */}
      <div 
        className={cn(
          "absolute -top-24 -right-24 w-96 h-96 rounded-full blur-3xl pointer-events-none transition-all duration-700",
          isPlaying 
            ? "bg-indigo-500/10" 
            : "bg-transparent"
        )} 
      />

      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 mb-6 pb-6 border-b border-white/5">
        <div className="flex items-center gap-4">
          <div className={cn(
            "p-3 rounded-xl border transition-all duration-300",
            isPlaying 
              ? "bg-gradient-to-br from-indigo-500 to-purple-600 border-indigo-400/50 shadow-lg shadow-indigo-500/20 text-white" 
              : "bg-slate-800/80 border-slate-700 text-slate-400"
          )}>
            <Headphones className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="text-xl font-bold text-white tracking-tight">Focus Ambience</h3>
              {isPlaying && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse mr-1.5" />
                  Playing ({activeCount})
                </span>
              )}
            </div>
            <p className="text-sm font-medium text-slate-400 mt-0.5">
              Generative soundscapes engineered for deep flow and sustained focus.
            </p>
          </div>
        </div>

        {/* Master Audio & Timer Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Real-time Spectrum Indicator */}
          <div className="flex items-end gap-1 h-7 px-2.5 py-1 bg-black/40 rounded-lg border border-white/5">
            {animBars.map((height, i) => (
              <span
                key={i}
                className={cn(
                  "w-1 rounded-full transition-all duration-150",
                  isPlaying ? "bg-indigo-400" : "bg-slate-700"
                )}
                style={{ height: `${height}%` }}
              />
            ))}
          </div>

          {/* Master Play / Pause Button */}
          <button
            onClick={handleTogglePlay}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm transition-all shadow-md active:scale-95",
              isPlaying
                ? "bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/20"
                : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-500/20"
            )}
            title={isPlaying ? "Pause Ambience" : "Play Ambience"}
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4 fill-current" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Play Flow</span>
              </>
            )}
          </button>

          {/* Master Volume */}
          <div className="flex items-center gap-2 bg-slate-900/60 border border-white/5 px-3 py-1.5 rounded-xl">
            <button
              onClick={handleToggleMute}
              className="text-slate-400 hover:text-white transition-colors"
              title={isMuted ? "Unmute Master" : "Mute Master"}
            >
              {isMuted || masterVolume === 0 ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.02"
              value={isMuted ? 0 : masterVolume}
              onChange={(e) => handleMasterVolumeChange(parseFloat(e.target.value))}
              className="w-20 accent-indigo-500 h-1.5 bg-slate-700 rounded-lg cursor-pointer"
              title={`Master Volume: ${Math.round((isMuted ? 0 : masterVolume) * 100)}%`}
            />
          </div>

          {/* Session Timer Dropdown / Pill */}
          <div className="flex items-center gap-1.5 bg-slate-900/60 border border-white/5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-300">
            <Timer className="w-3.5 h-3.5 text-indigo-400" />
            {secondsLeft > 0 ? (
              <span className="font-mono text-indigo-300 font-semibold">
                {formatTimer(secondsLeft)}
              </span>
            ) : (
              <span className="text-slate-400">Timer:</span>
            )}
            <select
              value={timerMinutes ?? ''}
              onChange={(e) => {
                const val = e.target.value ? parseInt(e.target.value, 10) : null;
                setTimerMinutes(val);
              }}
              className="bg-transparent text-slate-200 text-xs focus:outline-none cursor-pointer"
            >
              <option value="" className="bg-slate-900 text-slate-300">Off</option>
              <option value="15" className="bg-slate-900 text-slate-300">15m</option>
              <option value="25" className="bg-slate-900 text-slate-300">25m (Pomo)</option>
              <option value="45" className="bg-slate-900 text-slate-300">45m</option>
              <option value="60" className="bg-slate-900 text-slate-300">60m</option>
            </select>
          </div>
        </div>
      </div>

      {/* Preset Pills */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <span className="text-xs font-semibold text-slate-400 flex items-center gap-1 mr-1">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          Quick Mixes:
        </span>
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            onClick={() => handleApplyPreset(preset)}
            className="px-3 py-1 text-xs font-medium rounded-lg bg-white/5 hover:bg-indigo-500/20 border border-white/5 hover:border-indigo-500/30 text-slate-300 hover:text-indigo-200 transition-all active:scale-95"
          >
            {preset.name}
          </button>
        ))}
        {activeCount > 0 && (
          <button
            onClick={handleMuteAll}
            className="px-2.5 py-1 text-xs font-medium rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-300 transition-all active:scale-95 flex items-center gap-1"
            title="Silence all active sound tracks"
          >
            <RotateCcw className="w-3 h-3" />
            Silence All
          </button>
        )}
      </div>

      {/* Sound Track Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {AMBIENT_TRACKS.map((track) => {
          const isActive = activeTracks[track.id];
          const volume = trackVolumes[track.id];

          return (
            <div
              key={track.id}
              className={cn(
                "p-4 rounded-xl border transition-all duration-300 flex flex-col justify-between relative group",
                isActive
                  ? "bg-indigo-950/20 border-indigo-500/40 shadow-md shadow-indigo-950/40"
                  : "bg-slate-900/40 border-white/5 hover:border-white/10 hover:bg-slate-900/60"
              )}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={cn(
                      "p-2 rounded-lg border transition-colors",
                      isActive
                        ? "bg-indigo-500/20 border-indigo-500/30 text-indigo-400"
                        : "bg-white/5 border-white/5 text-slate-400 group-hover:text-slate-300"
                    )}
                  >
                    {getTrackIcon(track.icon)}
                  </div>

                  {/* Toggle Button */}
                  <button
                    onClick={() => handleToggleTrack(track.id)}
                    className={cn(
                      "px-3 py-1 rounded-full text-xs font-semibold border transition-all active:scale-95",
                      isActive
                        ? "bg-indigo-500 text-white border-indigo-400 shadow-sm"
                        : "bg-white/5 text-slate-400 border-white/10 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    {isActive ? 'Active' : 'Muted'}
                  </button>
                </div>

                <h4 className="font-semibold text-white text-sm tracking-tight mb-1">
                  {track.name}
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed mb-4 min-h-[32px]">
                  {track.description}
                </p>
              </div>

              {/* Volume Slider for Track */}
              <div className="pt-3 border-t border-white/5 flex items-center gap-2">
                <Volume2 className={cn("w-3.5 h-3.5", isActive ? "text-indigo-400" : "text-slate-500")} />
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.02"
                  value={volume}
                  onChange={(e) => handleTrackVolumeChange(track.id, parseFloat(e.target.value))}
                  className={cn(
                    "w-full h-1.5 rounded-lg cursor-pointer transition-opacity",
                    isActive ? "accent-indigo-500 bg-slate-700" : "accent-slate-500 bg-slate-800 opacity-60"
                  )}
                  title={`${track.name} Volume: ${Math.round(volume * 100)}%`}
                />
                <span className="text-[11px] font-mono text-slate-400 w-8 text-right">
                  {Math.round(volume * 100)}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
