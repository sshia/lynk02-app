import React, { useState } from 'react';
import { useVehicle } from '../context/VehicleContext';
import {
  Power,
  Wind,
  Snowflake,
  Flame,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Clock,
  Plus,
  Trash2,
  Minus,
} from 'lucide-react';
import { AirflowMode } from '../types/vehicle';

export const ClimateCabinPage: React.FC = () => {
  const {
    state,
    updateClimate,
    adjustTemp,
    cycleSeatTemp,
    toggleSchedule,
    addSchedule,
    deleteSchedule,
  } = useVehicle();

  const { climate } = state;
  const [showAddSchedule, setShowAddSchedule] = useState(false);
  const [newLabel, setNewLabel] = useState('周末出游备车');
  const [newTime, setNewTime] = useState('09:00');
  const [newTemp, setNewTemp] = useState(23.5);
  const [newDays, setNewDays] = useState<string[]>(['六', '日']);

  const toggleDay = (d: string) => {
    setNewDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const handleCreateSchedule = () => {
    if (!newLabel.trim()) return;
    addSchedule({
      label: newLabel.trim(),
      time: newTime,
      days: newDays.length ? newDays : ['每天'],
      enabled: true,
      targetTemp: newTemp,
      seatHeatLevel: newTemp >= 25 ? 2 : 0,
      prestartEngine: true,
    });
    setShowAddSchedule(false);
  };

  const renderLevelDots = (level: 0 | 1 | 2 | 3, colorClass: string) => (
    <div className="flex items-center gap-1 mt-1">
      {[1, 2, 3].map((idx) => (
        <span
          key={idx}
          className={`w-2 h-2 rounded-full transition-all ${
            level >= idx ? colorClass : 'bg-slate-700'
          }`}
        />
      ))}
    </div>
  );

  return (
    <div className="space-y-4 pb-6">
      {/* 顶部标题与空调总电源 */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <h1 className="text-lg font-bold text-white">双温区智能空调与座舱</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            车内实测 <span className="text-white font-semibold">{climate.cabinTemp}°C</span> · 车外{' '}
            {climate.outsideTemp}°C · CN95 PM2.5{' '}
            <span className="text-emerald-400 font-semibold">{climate.pm25Inside} μg/m³ (优)</span>
          </p>
        </div>

        <button
          onClick={() => updateClimate({ power: !climate.power })}
          className={`w-12 h-12 rounded-2xl flex items-center justify-center border transition active:scale-95 ${
            climate.power
              ? 'bg-orange-500 border-orange-400 text-white shadow-lg shadow-orange-500/30'
              : 'bg-slate-900 border-slate-800 text-slate-400'
          }`}
        >
          <Power className="w-5 h-5" />
        </button>
      </div>

      {/* 主副驾双温区独立旋钮卡片 */}
      <div className="rounded-3xl bg-gradient-to-b from-slate-900 to-[#0B0F1A] border border-slate-800/90 p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-slate-400">独立双温区恒温控制</span>
          <button
            onClick={() =>
              updateClimate({
                syncDualZone: !climate.syncDualZone,
                passengerTemp: !climate.syncDualZone ? climate.driverTemp : climate.passengerTemp,
              })
            }
            className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
              climate.syncDualZone
                ? 'bg-orange-500/20 border-orange-500 text-orange-300'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
          >
            SYNC 双区同步
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {/* 主驾温区 */}
          <div className="rounded-2xl bg-slate-950/70 border border-slate-800/80 p-3.5 flex flex-col items-center">
            <span className="text-xs text-slate-400">主驾温区</span>
            <div
              className={`text-3xl font-black tracking-tight my-2 ${
                !climate.power
                  ? 'text-slate-600'
                  : climate.driverTemp <= 21
                    ? 'text-sky-400'
                    : climate.driverTemp >= 25
                      ? 'text-orange-400'
                      : 'text-white'
              }`}
            >
              {climate.driverTemp <= 16
                ? 'LO'
                : climate.driverTemp >= 32
                  ? 'HI'
                  : `${climate.driverTemp.toFixed(1)}°`}
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => adjustTemp('driver', -0.5)}
                className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-90 flex items-center justify-center text-sky-300"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                onClick={() => adjustTemp('driver', 0.5)}
                className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-90 flex items-center justify-center text-orange-300"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 副驾温区 */}
          <div className="rounded-2xl bg-slate-950/70 border border-slate-800/80 p-3.5 flex flex-col items-center">
            <span className="text-xs text-slate-400">副驾温区</span>
            <div
              className={`text-3xl font-black tracking-tight my-2 ${
                !climate.power
                  ? 'text-slate-600'
                  : climate.passengerTemp <= 21
                    ? 'text-sky-400'
                    : climate.passengerTemp >= 25
                      ? 'text-orange-400'
                      : 'text-white'
              }`}
            >
              {climate.passengerTemp <= 16
                ? 'LO'
                : climate.passengerTemp >= 32
                  ? 'HI'
                  : `${climate.passengerTemp.toFixed(1)}°`}
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => adjustTemp('passenger', -0.5)}
                className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-90 flex items-center justify-center text-sky-300"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                onClick={() => adjustTemp('passenger', 0.5)}
                className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-90 flex items-center justify-center text-orange-300"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 快捷温度胶囊 */}
        <div className="grid grid-cols-3 gap-2 mt-3">
          <button
            onClick={() =>
              updateClimate({
                power: true,
                driverTemp: 18.0,
                passengerTemp: 18.0,
                acCompressor: true,
                fanSpeed: 6,
              })
            }
            className="py-2 rounded-xl bg-sky-500/15 border border-sky-500/30 text-xs font-medium text-sky-300 active:scale-95 transition"
          >
            18°C 劲爽强冷
          </button>
          <button
            onClick={() =>
              updateClimate({
                power: true,
                driverTemp: 22.5,
                passengerTemp: 22.5,
                autoMode: true,
                fanSpeed: 3,
              })
            }
            className="py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 active:scale-95 transition"
          >
            22.5°C 四季恒温
          </button>
          <button
            onClick={() =>
              updateClimate({
                power: true,
                driverTemp: 26.5,
                passengerTemp: 26.5,
                fanSpeed: 5,
                airflowMode: 'feet',
              })
            }
            className="py-2 rounded-xl bg-orange-500/15 border border-orange-500/30 text-xs font-medium text-orange-300 active:scale-95 transition"
          >
            26.5°C 暖冬热风
          </button>
        </div>

        {/* 7档风量滑块 */}
        <div className="mt-4 pt-3 border-t border-slate-800/80">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Wind className="w-4 h-4 text-sky-400" />
              鼓风机风量档位
            </span>
            <span className="text-orange-400 font-bold">{climate.fanSpeed} 档 / 7</span>
          </div>
          <input
            type="range"
            min={1}
            max={7}
            step={1}
            value={climate.fanSpeed}
            onChange={(e) =>
              updateClimate({ power: true, autoMode: false, fanSpeed: Number(e.target.value) })
            }
            className="w-full"
          />
        </div>

        {/* 空调功能矩阵按钮 */}
        <div className="grid grid-cols-5 gap-2 mt-3">
          <button
            onClick={() => updateClimate({ power: true, autoMode: !climate.autoMode })}
            className={`py-2.5 rounded-xl border text-xs font-semibold transition ${
              climate.autoMode && climate.power
                ? 'bg-orange-500/20 border-orange-500 text-orange-300'
                : 'bg-slate-950/60 border-slate-800 text-slate-400'
            }`}
          >
            AUTO
          </button>
          <button
            onClick={() => updateClimate({ power: true, acCompressor: !climate.acCompressor })}
            className={`py-2.5 rounded-xl border text-xs font-semibold transition ${
              climate.acCompressor && climate.power
                ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                : 'bg-slate-950/60 border-slate-800 text-slate-400'
            }`}
          >
            A/C
          </button>
          <button
            onClick={() => updateClimate({ recirculation: !climate.recirculation })}
            className={`py-2.5 rounded-xl border text-xs font-medium flex flex-col items-center justify-center transition ${
              climate.recirculation
                ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                : 'bg-slate-950/60 border-slate-800 text-slate-400'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5 mb-0.5" />
            <span className="text-[10px]">{climate.recirculation ? '内循环' : '外循环'}</span>
          </button>
          <button
            onClick={() =>
              updateClimate({ power: true, frontDefrostMax: !climate.frontDefrostMax })
            }
            className={`py-2.5 rounded-xl border text-[11px] font-medium transition ${
              climate.frontDefrostMax
                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                : 'bg-slate-950/60 border-slate-800 text-slate-400'
            }`}
          >
            前挡MAX
          </button>
          <button
            onClick={() => updateClimate({ rearDefrost: !climate.rearDefrost })}
            className={`py-2.5 rounded-xl border text-[11px] font-medium transition ${
              climate.rearDefrost
                ? 'bg-orange-500/20 border-orange-400 text-orange-300'
                : 'bg-slate-950/60 border-slate-800 text-slate-400'
            }`}
          >
            后挡/镜热
          </button>
        </div>

        {/* 吹风风向模式 */}
        <div className="grid grid-cols-4 gap-2 mt-2.5">
          {(
            [
              ['face', '吹面'],
              ['face_feet', '吹面+吹脚'],
              ['feet', '暖足吹脚'],
              ['defrost_feet', '除雾+吹脚'],
            ] as [AirflowMode, string][]
          ).map(([mode, label]) => (
            <button
              key={mode}
              onClick={() => updateClimate({ power: true, airflowMode: mode })}
              className={`py-1.5 rounded-lg text-[11px] border transition ${
                climate.airflowMode === mode
                  ? 'bg-slate-800 border-orange-400/60 text-white'
                  : 'bg-slate-950/40 border-slate-800/80 text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 一体式运动桶椅三档加热 / 通风 / 方向盘加热 */}
      <div className="rounded-3xl bg-slate-900/85 border border-slate-800/90 p-4">
        <h2 className="text-sm font-bold text-white mb-3">领克一体式运动座椅与方向盘温控</h2>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={() => cycleSeatTemp('heatDriver')}
            className={`p-3 rounded-2xl border flex items-center justify-between transition active:scale-95 ${
              climate.seatHeatDriver > 0
                ? 'bg-orange-500/15 border-orange-500/60 text-white'
                : 'bg-slate-950/60 border-slate-800 text-slate-400'
            }`}
          >
            <div className="text-left">
              <div className="text-xs font-semibold">主驾座椅加热</div>
              {renderLevelDots(climate.seatHeatDriver, 'bg-orange-400')}
            </div>
            <Flame
              className={`w-5 h-5 ${climate.seatHeatDriver > 0 ? 'text-orange-400' : 'text-slate-600'}`}
            />
          </button>

          <button
            onClick={() => cycleSeatTemp('heatPassenger')}
            className={`p-3 rounded-2xl border flex items-center justify-between transition active:scale-95 ${
              climate.seatHeatPassenger > 0
                ? 'bg-orange-500/15 border-orange-500/60 text-white'
                : 'bg-slate-950/60 border-slate-800 text-slate-400'
            }`}
          >
            <div className="text-left">
              <div className="text-xs font-semibold">副驾座椅加热</div>
              {renderLevelDots(climate.seatHeatPassenger, 'bg-orange-400')}
            </div>
            <Flame
              className={`w-5 h-5 ${
                climate.seatHeatPassenger > 0 ? 'text-orange-400' : 'text-slate-600'
              }`}
            />
          </button>

          <button
            onClick={() => cycleSeatTemp('ventDriver')}
            className={`p-3 rounded-2xl border flex items-center justify-between transition active:scale-95 ${
              climate.seatVentDriver > 0
                ? 'bg-sky-500/15 border-sky-500/60 text-white'
                : 'bg-slate-950/60 border-slate-800 text-slate-400'
            }`}
          >
            <div className="text-left">
              <div className="text-xs font-semibold">主驾座椅通风</div>
              {renderLevelDots(climate.seatVentDriver, 'bg-sky-400')}
            </div>
            <Snowflake
              className={`w-5 h-5 ${climate.seatVentDriver > 0 ? 'text-sky-400' : 'text-slate-600'}`}
            />
          </button>

          <button
            onClick={() => cycleSeatTemp('ventPassenger')}
            className={`p-3 rounded-2xl border flex items-center justify-between transition active:scale-95 ${
              climate.seatVentPassenger > 0
                ? 'bg-sky-500/15 border-sky-500/60 text-white'
                : 'bg-slate-950/60 border-slate-800 text-slate-400'
            }`}
          >
            <div className="text-left">
              <div className="text-xs font-semibold">副驾座椅通风</div>
              {renderLevelDots(climate.seatVentPassenger, 'bg-sky-400')}
            </div>
            <Snowflake
              className={`w-5 h-5 ${
                climate.seatVentPassenger > 0 ? 'text-sky-400' : 'text-slate-600'
              }`}
            />
          </button>
        </div>

        {/* 方向盘加热 + AQS 空气净化 + 负离子 */}
        <div className="grid grid-cols-3 gap-2 mt-2.5">
          <button
            onClick={() => cycleSeatTemp('steering')}
            className={`p-2.5 rounded-2xl border flex flex-col items-center transition active:scale-95 ${
              climate.steeringHeat > 0
                ? 'bg-orange-500/15 border-orange-500/60 text-white'
                : 'bg-slate-950/60 border-slate-800 text-slate-400'
            }`}
          >
            <span className="text-xs font-semibold">方向盘加热</span>
            {renderLevelDots(climate.steeringHeat, 'bg-orange-400')}
          </button>

          <button
            onClick={() => updateClimate({ airPurifier: !climate.airPurifier })}
            className={`p-2.5 rounded-2xl border flex flex-col items-center justify-center gap-1 transition active:scale-95 ${
              climate.airPurifier
                ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                : 'bg-slate-950/60 border-slate-800 text-slate-400'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span className="text-xs font-semibold">CN95主动净化</span>
          </button>

          <button
            onClick={() => updateClimate({ anionGenerator: !climate.anionGenerator })}
            className={`p-2.5 rounded-2xl border flex flex-col items-center justify-center gap-1 transition active:scale-95 ${
              climate.anionGenerator
                ? 'bg-purple-500/15 border-purple-500/60 text-purple-300'
                : 'bg-slate-950/60 border-slate-800 text-slate-400'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span className="text-xs font-semibold">森林负离子</span>
          </button>
        </div>
      </div>

      {/* 定时预约出行备车 */}
      <div className="rounded-3xl bg-slate-900/85 border border-slate-800/90 p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-orange-400" />
            <h2 className="text-sm font-bold text-white">预约出行自动热车与备车</h2>
          </div>
          <button
            onClick={() => setShowAddSchedule((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-500/20 text-orange-300 border border-orange-500/40 text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>新增计划</span>
          </button>
        </div>

        {showAddSchedule && (
          <div className="mb-3 p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] text-slate-400">计划名称</label>
                <input
                  type="text"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  className="mt-1 w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">出发时间</label>
                <input
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="mt-1 w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                <span>预设座舱温度</span>
                <span className="text-orange-400 font-semibold">{newTemp.toFixed(1)}°C</span>
              </div>
              <input
                type="range"
                min={17}
                max={29}
                step={0.5}
                value={newTemp}
                onChange={(e) => setNewTemp(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div className="flex items-center justify-between gap-1">
              {['一', '二', '三', '四', '五', '六', '日'].map((d) => (
                <button
                  key={d}
                  onClick={() => toggleDay(d)}
                  className={`w-8 h-8 rounded-lg text-xs font-medium border ${
                    newDays.includes(d)
                      ? 'bg-orange-500 border-orange-400 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            <button
              onClick={handleCreateSchedule}
              className="w-full py-2 rounded-xl bg-orange-500 text-white text-xs font-bold"
            >
              保存预约备车计划
            </button>
          </div>
        )}

        <div className="space-y-2.5">
          {state.schedules.map((sch) => (
            <div
              key={sch.id}
              className="flex items-center justify-between p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-black text-white font-mono">{sch.time}</span>
                  <span className="text-xs font-medium text-slate-300">{sch.label}</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  周{sch.days.join('/')} · 提前热车 · 空调 {sch.targetTemp}°C
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleSchedule(sch.id)}
                  className={`w-11 h-6 rounded-full p-0.5 transition ${
                    sch.enabled ? 'bg-orange-500' : 'bg-slate-700'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      sch.enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
                <button
                  onClick={() => deleteSchedule(sch.id)}
                  className="p-1.5 text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
