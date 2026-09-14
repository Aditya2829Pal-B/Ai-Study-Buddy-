import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Target, Clock, Edit2, Check, X } from 'lucide-react';
import { useGoalStore } from '../../stores/useGoalStore';
import { cn } from '../../lib/utils';

export function DailyGoalTracker() {
  const { dailyGoalMinutes, todayStudiedMinutes, updateGoal } = useGoalStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(dailyGoalMinutes.toString());

  const progress = Math.min((todayStudiedMinutes / (dailyGoalMinutes || 1)) * 100, 100);
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  const handleSave = () => {
    const val = parseInt(editValue, 10);
    if (!isNaN(val) && val > 0) {
      updateGoal(val);
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditValue(dailyGoalMinutes.toString());
    setIsEditing(false);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 rounded-2xl p-6 flex flex-col sm:flex-row items-center gap-6 shadow-lg h-full"
    >
      <div className="relative flex items-center justify-center w-24 h-24 shrink-0">
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="48"
            cy="48"
            r={radius}
            className="stroke-indigo-900/30"
            strokeWidth="8"
            fill="none"
          />
          <motion.circle
            cx="48"
            cy="48"
            r={radius}
            className="stroke-indigo-500"
            strokeWidth="8"
            fill="none"
            strokeLinecap="round"
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1, ease: "easeOut" }}
            style={{
              strokeDasharray: circumference,
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold text-white">{Math.round(progress)}%</span>
        </div>
      </div>

      <div className="flex-1 text-center sm:text-left">
        <div className="flex items-center justify-center sm:justify-start gap-2 mb-2">
          <div className="p-2 rounded-lg bg-indigo-500/20 border border-indigo-500/30">
            <Target className="w-4 h-4 text-indigo-400" />
          </div>
          <h3 className="text-xl font-bold text-white tracking-tight">Daily Goal</h3>
        </div>
        
        {isEditing ? (
          <div className="flex items-center justify-center sm:justify-start gap-2 mt-2">
            <input 
              type="number"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              className="w-20 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-white focus:outline-none focus:border-indigo-500"
              min="1"
            />
            <span className="text-slate-400 text-sm">mins</span>
            <button onClick={handleSave} className="p-1.5 hover:bg-emerald-500/20 hover:text-emerald-400 text-slate-400 rounded-md transition-colors">
              <Check className="w-4 h-4" />
            </button>
            <button onClick={handleCancel} className="p-1.5 hover:bg-rose-500/20 hover:text-rose-400 text-slate-400 rounded-md transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-center sm:justify-start gap-3">
            <p className="text-slate-300">
              <span className="font-semibold text-white">{todayStudiedMinutes}</span> / {dailyGoalMinutes} mins
            </p>
            <button 
              onClick={() => setIsEditing(true)}
              className="p-1.5 hover:bg-white/10 text-slate-400 hover:text-white rounded-md transition-colors"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        
        <p className="text-sm font-medium text-slate-400 mt-2">
          {progress >= 100 
            ? "Goal crushed! Incredible work today." 
            : `You need ${Math.max(0, dailyGoalMinutes - todayStudiedMinutes)} more minutes to hit your goal.`}
        </p>
      </div>

      <div className="hidden md:flex flex-col items-center justify-center p-4 bg-black/20 rounded-xl border border-white/5 min-w-[120px]">
        <Clock className="w-5 h-5 text-indigo-400 mb-2" />
        <span className="text-2xl font-bold text-white">{todayStudiedMinutes}</span>
        <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Mins Today</span>
      </div>
    </motion.div>
  );
}
