import React, { useEffect, useState } from 'react';
import {
  Cloud,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Cpu,
  HardDrive,
  MapPin,
  Monitor,
  Moon,
  RefreshCw,
  Sun,
} from 'lucide-react';
import { SystemTelemetry } from '@shared/types';
import { WeatherData } from '../hooks/useWeather';

interface TopStatusBarProps {
  telemetry: SystemTelemetry;
  weather: WeatherData & { refresh: () => void };
}

function WeatherIcon({ code, isDay }: { code: number; isDay: boolean }) {
  if (code === 0) {
    return isDay ? (
      <Sun className="h-4 w-4 text-amber-300" />
    ) : (
      <Moon className="h-4 w-4 text-indigo-300" />
    );
  }
  if (code >= 95) return <CloudLightning className="h-4 w-4 text-amber-400" />;
  if (code >= 71 && code <= 86) return <CloudSnow className="h-4 w-4 text-sky-200" />;
  if (code >= 51 && code <= 82) return <CloudRain className="h-4 w-4 text-cyan-300" />;
  return <Cloud className="h-4 w-4 text-slate-300" />;
}

export const TopStatusBar: React.FC<TopStatusBarProps> = ({ telemetry, weather }) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timeString = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const secondsString = now.toLocaleTimeString([], { second: '2-digit' });
  const dateString = now.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="px-6 pt-4 pb-2 flex flex-wrap items-center justify-between gap-3 shrink-0 z-20">
      {/* Live Clock & Date + Local Weather */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="glass-pill rounded-2xl px-4 py-2 flex items-center gap-3">
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold tracking-tight text-white font-mono">
              {timeString}
            </span>
            <span className="text-[11px] font-mono text-cyan-300/80">
              :{secondsString.slice(-2)}
            </span>
          </div>
          <div className="h-5 w-px bg-white/10" />
          <span className="text-xs font-medium text-slate-300">{dateString}</span>
        </div>

        <button
          type="button"
          data-nav-item
          onClick={weather.refresh}
          title="Click to refresh local weather"
          className="glass-pill rounded-2xl px-4 py-2 flex items-center gap-2.5 hover:border-cyan-400/40 transition group"
        >
          <WeatherIcon code={weather.weatherCode} isDay={weather.isDay} />
          <div className="flex items-baseline gap-1.5">
            <span className="text-sm font-semibold text-white">
              {weather.loading ? '--' : `${weather.temperature}°${weather.unit}`}
            </span>
            <span className="text-xs text-slate-300">{weather.condition}</span>
          </div>
          <div className="hidden md:flex items-center gap-1 text-[11px] text-slate-400 pl-1 border-l border-white/10">
            <MapPin className="h-3 w-3 text-cyan-400" />
            <span>{weather.city}</span>
          </div>
          <RefreshCw
            className={`h-3 w-3 text-slate-400 group-hover:text-cyan-300 transition ${
              weather.loading ? 'animate-spin' : ''
            }`}
          />
        </button>
      </div>

      {/* Real-time System Telemetry */}
      <div className="flex items-center gap-2.5">
        <div className="glass-pill rounded-2xl px-3.5 py-2 flex items-center gap-2.5">
          <Cpu className="h-4 w-4 text-cyan-400" />
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] uppercase tracking-wider text-slate-400">CPU</span>
              <span className="text-xs font-mono font-bold text-white">
                {telemetry.cpuUsage.toFixed(0)}%
              </span>
            </div>
            <div className="w-16 h-1 rounded-full bg-white/10 overflow-hidden mt-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all duration-500"
                style={{ width: `${Math.min(100, telemetry.cpuUsage)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="glass-pill rounded-2xl px-3.5 py-2 flex items-center gap-2.5">
          <HardDrive className="h-4 w-4 text-violet-400" />
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] uppercase tracking-wider text-slate-400">RAM</span>
              <span className="text-xs font-mono font-bold text-white">
                {telemetry.ramUsedGB.toFixed(1)}/{telemetry.ramTotalGB.toFixed(0)}G
              </span>
            </div>
            <div className="w-16 h-1 rounded-full bg-white/10 overflow-hidden mt-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-400 to-fuchsia-500 transition-all duration-500"
                style={{ width: `${Math.min(100, telemetry.ramPercent)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="hidden xl:flex glass-pill rounded-2xl px-3.5 py-2 items-center gap-2 max-w-[240px]">
          <Monitor className="h-4 w-4 text-emerald-400 shrink-0" />
          <span className="text-xs text-slate-200 truncate" title={telemetry.gpuName}>
            {telemetry.gpuName}
          </span>
        </div>
      </div>
    </div>
  );
};
