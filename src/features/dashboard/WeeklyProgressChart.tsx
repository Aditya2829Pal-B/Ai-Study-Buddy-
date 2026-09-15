import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { BarChart as BarChartIcon } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useGoalStore } from '../../stores/useGoalStore';
import { cn } from '../../lib/utils';

export function WeeklyProgressChart() {
  const { weeklyHistory, dailyGoalMinutes } = useGoalStore();

  const chartData = useMemo(() => {
    const data = [];
    const today = new Date();
    
    // Generate last 7 days including today
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const dateString = d.toDateString(); // "Mon Sep 14 2026"
      
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' }); // "Mon"
      
      data.push({
        name: dayName,
        minutes: weeklyHistory[dateString] || 0,
        fullDate: dateString,
      });
    }
    return data;
  }, [weeklyHistory]);

  const maxMinutes = Math.max(...chartData.map(d => d.minutes), dailyGoalMinutes);
  // Add 10% padding to the top of the chart so the highest bar isn't cut off
  const yAxisDomain = [0, Math.ceil(maxMinutes * 1.1)];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/5 border border-white/10 rounded-2xl p-6 shadow-lg mb-8"
    >
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-indigo-500/20 border border-indigo-500/30">
          <BarChartIcon className="w-5 h-5 text-indigo-400" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-white tracking-tight">Weekly Study Trends</h3>
          <p className="text-sm font-medium text-slate-400">Total minutes studied over the last 7 days.</p>
        </div>
      </div>

      <div className="h-[250px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <XAxis 
              dataKey="name" 
              stroke="#94a3b8" 
              fontSize={12} 
              tickLine={false} 
              axisLine={false}
              dy={10}
            />
            <YAxis 
              stroke="#94a3b8" 
              fontSize={12} 
              tickLine={false} 
              axisLine={false} 
              domain={yAxisDomain}
              tickFormatter={(value) => `${value}m`}
            />
            <Tooltip 
              cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
              contentStyle={{ 
                backgroundColor: 'rgba(15, 23, 42, 0.9)', 
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '12px',
                color: '#fff',
                fontWeight: '600'
              }}
              formatter={(value: number) => [`${value} mins`, 'Studied']}
              labelStyle={{ color: '#94a3b8', marginBottom: '4px' }}
            />
            <Bar dataKey="minutes" radius={[6, 6, 6, 6]} barSize={40}>
              {chartData.map((entry, index) => {
                const isMetGoal = entry.minutes >= dailyGoalMinutes;
                return (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={isMetGoal ? '#10b981' : '#6366f1'} 
                    className="transition-all duration-300"
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      
      <div className="mt-6 flex flex-wrap gap-4 items-center justify-center text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#10b981]" />
          <span className="text-slate-300">Goal Met</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#6366f1]" />
          <span className="text-slate-300">Goal Not Met</span>
        </div>
      </div>
    </motion.div>
  );
}
