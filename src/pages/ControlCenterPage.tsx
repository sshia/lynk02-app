import React, { useState } from 'react';
import { useVehicle } from '../context/VehicleContext';
import { Lynk02CarVisualizer } from '../components/Lynk02CarVisualizer';
import {
  Lock,
  Unlock,
  Power,
  Volume2,
  Lightbulb,
  Fuel,
  Gauge,
  BatteryCharging,
  Thermometer,
  ShieldCheck,
  ShieldAlert,
  Bluetooth,
  Wifi,
  SlidersHorizontal,
  Baby,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Compass,
  Car,
} from 'lucide-react';
import { DriveMode } from '../types/vehicle';

export const ControlCenterPage: React.FC<{ onNavigateTab: (tab: string) => void }> = ({
  onNavigateTab,
}) => {
  const {
    state,
    busyAction,
    toggleLock,
    toggleEngine,
    setEngineDuration,
    toggleTrunk,
    setTrunkMaxAngle,
    toggleMirrors,
    triggerFindCar,
    setWindowLevel,
    setSunroofLevel,
    setSunshadeLevel,
    toggleWindowLock,
    toggleChildLock,
    setLightsMode,
    toggleHazardLights,
    setDriveMode,
  } = useVehicle();

  const [showWindowDetail, setShowWindowDetail] = useState(true);
  const [showTrunkSetting, setShowTrunkSetting] = useState(false);

  const fuelLitersLeft = ((state.fuelPercent / 100) * state.fuelTankLiters).toFixed(1);
  const refConsumption = state.variant === '2.0TD' ? 7.4 : 6.8;
  const estRangeKm = Math.round(((Number(fuelLitersLeft) / refConsumption) * 100));

  const anyWindowOpen =
    state.windows.fl > 0 ||
    state.windows.fr > 0 ||
    state.windows.rl > 0 ||
    state.windows.rr > 0 ||
    state.sunroof > 0;

  const anyDoorOpen =
    state.doors.fl ||
    state.doors.fr ||
    state.doors.rl ||
    state.doors.rr ||
    state.trunkOpen ||
    state.hoodOpen;

  const formatSec = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-4 pb-6">
      {/* 顶部爱车身份与在线状态头栏 */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold tracking-tight text-white">{state.nickname}</h1>
            <span className="px-2 py-0.5 text-[11px] font-semibold rounded-md bg-gradient-to-r from-blue-600/90 to-indigo-600/90 text-white border border-blue-400/30 shadow-sm">
              {state.plateNumber}
            </span>
          </div>
          <div className="flex items-center gap-2.5 mt-1 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1 text-emerald-400">
              <Wifi className="w-3 h-3" />
              4G T-Box 在线
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 text-sky-400">
              <Bluetooth className="w-3 h-3" />
              蓝牙钥匙已就绪
            </span>
            <span>·</span>
            <span>{state.odometer.toLocaleString()} km</span>
          </div>
        </div>

        {/* 安全防盗状态胶囊 */}
        <div
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border text-xs font-medium ${
            state.locked && !anyDoorOpen && !anyWindowOpen
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
          }`}
        >
          {state.locked && !anyDoorOpen && !anyWindowOpen ? (
            <>
              <ShieldCheck className="w-4 h-4" />
              <span>全车已设防</span>
            </>
          ) : (
            <>
              <ShieldAlert className="w-4 h-4" />
              <span>{!state.locked ? '未上锁' : anyDoorOpen ? '门盖开启' : '车窗留缝'}</span>
            </>
          )}
        </div>
      </div>

      {/* 四宫格关键仪表微卡片：续航/油量、水温/转速、电瓶电压、车内外温度 */}
      <div className="grid grid-cols-4 gap-2">
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800/90 p-2.5">
          <div className="flex items-center gap-1 text-[11px] text-slate-400">
            <Fuel className="w-3.5 h-3.5 text-orange-400" />
            <span>95# 续航</span>
          </div>
          <div className="mt-1 text-sm font-bold text-white">{estRangeKm} km</div>
          <div className="mt-1 w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-orange-500 to-amber-400 rounded-full transition-all"
              style={{ width: `${state.fuelPercent}%` }}
            />
          </div>
          <div className="mt-0.5 text-[10px] text-slate-500">
            {state.fuelPercent}% ({fuelLitersLeft}L)
          </div>
        </div>

        <div className="rounded-2xl bg-slate-900/80 border border-slate-800/90 p-2.5">
          <div className="flex items-center gap-1 text-[11px] text-slate-400">
            <Gauge className="w-3.5 h-3.5 text-sky-400" />
            <span>{state.variant}</span>
          </div>
          <div className="mt-1 text-sm font-bold text-white">
            {state.engineRunning ? `${state.rpm}` : '熄火'}
            {state.engineRunning && <span className="text-[10px] font-normal text-slate-400"> rpm</span>}
          </div>
          <div className="mt-1 text-[10px] text-slate-400">
            水温 <span className="text-slate-200 font-medium">{state.coolantTemp}°C</span>
          </div>
        </div>

        <div className="rounded-2xl bg-slate-900/80 border border-slate-800/90 p-2.5">
          <div className="flex items-center gap-1 text-[11px] text-slate-400">
            <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
            <span>蓄电池</span>
          </div>
          <div className="mt-1 text-sm font-bold text-white">{state.batteryVoltage}V</div>
          <div className="mt-1 text-[10px] text-emerald-400">
            {state.engineRunning ? '发电充电中' : '电压健康'}
          </div>
        </div>

        <button
          onClick={() => onNavigateTab('climate')}
          className="rounded-2xl bg-slate-900/80 border border-slate-800/90 p-2.5 text-left active:scale-95 transition"
        >
          <div className="flex items-center gap-1 text-[11px] text-slate-400">
            <Thermometer className="w-3.5 h-3.5 text-rose-400" />
            <span>座舱温度</span>
          </div>
          <div className="mt-1 text-sm font-bold text-white">{state.climate.cabinTemp}°C</div>
          <div className="mt-1 text-[10px] text-slate-400">
            {state.climate.power ? (
              <span className="text-orange-400">空调 {state.climate.driverTemp}°C</span>
            ) : (
              `车外 ${state.climate.outsideTemp}°C`
            )}
          </div>
        </button>
      </div>

      {/* 领克02 交互式双视角动态车模 */}
      <Lynk02CarVisualizer />

      {/* 核心远程车控四大金刚键 */}
      <div className="grid grid-cols-2 gap-3">
        {/* 1. 全车门锁 */}
        <button
          onClick={toggleLock}
          disabled={busyAction === 'lock'}
          className={`relative flex items-center justify-between p-4 rounded-2xl border transition-all active:scale-[0.98] ${
            !state.locked
              ? 'bg-gradient-to-br from-amber-500/20 to-orange-600/15 border-orange-500/60 shadow-lg shadow-orange-500/10'
              : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="text-left">
            <div className="text-sm font-bold text-white">
              {busyAction === 'lock' ? '指令发送中...' : state.locked ? '全车已锁止' : '车门已解锁'}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {state.locked ? '点击远程解锁迎宾' : '点击落锁并折耳'}
            </div>
          </div>
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
              state.locked
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'bg-orange-500 text-white shadow-lg shadow-orange-500/30'
            }`}
          >
            {state.locked ? <Lock className="w-5 h-5" /> : <Unlock className="w-5 h-5" />}
          </div>
        </button>

        {/* 2. 远程启动发动机 */}
        <button
          onClick={() => toggleEngine()}
          disabled={busyAction === 'engine'}
          className={`relative flex items-center justify-between p-4 rounded-2xl border transition-all active:scale-[0.98] ${
            state.engineRunning
              ? 'bg-gradient-to-br from-orange-500/25 to-rose-600/15 border-orange-500/70 shadow-lg shadow-orange-500/15'
              : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="text-left">
            <div className="text-sm font-bold text-white">
              {busyAction === 'engine'
                ? '点火通讯中...'
                : state.engineRunning
                  ? '发动机运行中'
                  : '远程启动热车'}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {state.engineRunning ? (
                <span className="text-orange-400 font-mono font-semibold">
                  剩余 {formatSec(state.engineRemainSec)}
                </span>
              ) : (
                `定时运行 ${state.engineDurationMin} 分钟`
              )}
            </div>
          </div>
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
              state.engineRunning
                ? 'bg-orange-500 text-white animate-pulse shadow-lg shadow-orange-500/40'
                : 'bg-slate-800 text-slate-300'
            }`}
          >
            <Power className="w-5 h-5" />
          </div>
        </button>

        {/* 3. 电动后备箱 */}
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <button
              onClick={toggleTrunk}
              disabled={busyAction === 'trunk'}
              className="flex-1 text-left active:scale-95 transition"
            >
              <div className="text-sm font-bold text-white">
                {state.trunkOpen ? '电动尾门已开' : '电动后备箱'}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {state.trunkOpen ? '点击电吸关闭' : `限高记忆 ${state.trunkMaxAngle}%`}
              </div>
            </button>
            <button
              onClick={toggleTrunk}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition ${
                state.trunkOpen
                  ? 'bg-orange-500 text-white shadow-md shadow-orange-500/30'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              <Car className="w-5 h-5" />
            </button>
          </div>
          <button
            onClick={() => setShowTrunkSetting((v) => !v)}
            className="mt-2 pt-1.5 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 hover:text-slate-200"
          >
            <span>地库防碰头开度设定</span>
            <span>{showTrunkSetting ? '收起' : `${state.trunkMaxAngle}% ▾`}</span>
          </button>
        </div>

        {/* 4. 闪灯鸣笛 / 静音闪灯寻车 */}
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3.5 flex flex-col justify-between">
          <div className="text-sm font-bold text-white flex items-center justify-between">
            <span>远程寻车</span>
            {state.flashing && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-400 animate-pulse">
                闪烁中
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1.5 mt-2">
            <button
              onClick={() => triggerFindCar(true)}
              className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-[11px] font-medium text-slate-200 flex items-center justify-center gap-1 transition"
            >
              <Volume2 className="w-3.5 h-3.5 text-orange-400" />
              <span>闪灯鸣笛</span>
            </button>
            <button
              onClick={() => triggerFindCar(false)}
              className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-[11px] font-medium text-slate-200 flex items-center justify-center gap-1 transition"
            >
              <Lightbulb className="w-3.5 h-3.5 text-amber-300" />
              <span>静音闪灯</span>
            </button>
          </div>
        </div>
      </div>

      {/* 发动机运行时长选择 + 尾门限高滑块折叠面板 */}
      <div className="rounded-2xl bg-slate-900/75 border border-slate-800/80 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-400">远程热车自动熄火时长</span>
          <div className="flex items-center gap-1.5">
            {([5, 10, 15] as const).map((min) => (
              <button
                key={min}
                onClick={() => setEngineDuration(min)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                  state.engineDurationMin === min
                    ? 'bg-orange-500 text-white'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {min}分钟
              </button>
            ))}
          </div>
        </div>

        {showTrunkSetting && (
          <div className="pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-300">电动尾门最大开启高度（防地库管线碰擦）</span>
              <span className="text-orange-400 font-semibold">{state.trunkMaxAngle}%</span>
            </div>
            <input
              type="range"
              min={55}
              max={100}
              step={5}
              value={state.trunkMaxAngle}
              onChange={(e) => setTrunkMaxAngle(Number(e.target.value))}
              className="w-full"
            />
          </div>
        )}
      </div>

      {/* 四门车窗无级微调 & 全景天窗控制舱 */}
      <div className="rounded-3xl bg-slate-900/85 border border-slate-800/90 p-4">
        <div
          onClick={() => setShowWindowDetail((v) => !v)}
          className="flex items-center justify-between cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm font-bold text-white">四窗无级留缝 &amp; 全景天窗控制</h2>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>{anyWindowOpen ? '部分开启' : '全车紧闭'}</span>
            {showWindowDetail ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </div>

        {/* 快捷四键 */}
        <div className="grid grid-cols-4 gap-2 mt-3">
          <button
            onClick={() => {
              setWindowLevel('all', 0);
              setSunroofLevel(0);
            }}
            className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-xs font-medium text-white transition"
          >
            一键全关
          </button>
          <button
            onClick={() => setWindowLevel('all', 15)}
            className="py-2 rounded-xl bg-sky-500/15 border border-sky-500/30 active:scale-95 text-xs font-medium text-sky-300 transition"
          >
            透气留缝
          </button>
          <button
            onClick={() => setWindowLevel('all', 50)}
            className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-xs font-medium text-slate-200 transition"
          >
            半降 50%
          </button>
          <button
            onClick={() => setWindowLevel('all', 100)}
            className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-xs font-medium text-slate-200 transition"
          >
            一键全降
          </button>
        </div>

        {showWindowDetail && (
          <div className="mt-4 space-y-3.5 pt-3 border-t border-slate-800/80">
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ['fl', '左前主驾窗'],
                  ['fr', '右前副驾窗'],
                  ['rl', '左后车窗'],
                  ['rr', '右后车窗'],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="bg-slate-950/60 rounded-2xl p-2.5 border border-slate-800/70">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-300">{label}</span>
                    <span className="text-sky-400 font-mono">
                      {state.windows[key] === 0 ? '已关' : `${state.windows[key]}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    disabled={state.windowLock && (key === 'rl' || key === 'rr')}
                    value={state.windows[key]}
                    onChange={(e) => setWindowLevel(key, Number(e.target.value))}
                    className="w-full"
                  />
                </div>
              ))}
            </div>

            {/* 全景天窗与电动遮阳帘 */}
            <div className="bg-slate-950/60 rounded-2xl p-3 border border-slate-800/70 space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-200 font-medium">全景可开启天窗</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setSunroofLevel(0)}
                      className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300"
                    >
                      关闭
                    </button>
                    <button
                      onClick={() => setSunroofLevel(15)}
                      className="px-2 py-0.5 rounded bg-sky-500/20 text-[10px] text-sky-300"
                    >
                      起翘透气
                    </button>
                    <button
                      onClick={() => setSunroofLevel(100)}
                      className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300"
                    >
                      全开
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={state.sunroof}
                  onChange={(e) => setSunroofLevel(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">电动防晒遮阳帘开度</span>
                  <span className="text-orange-400 font-mono">{state.sunshade}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={10}
                  value={state.sunshade}
                  onChange={(e) => setSunshadeLevel(Number(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>

            {/* 童锁、车窗锁与后视镜折叠快捷开关 */}
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={toggleChildLock}
                className={`p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1 transition ${
                  state.childLock
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400'
                }`}
              >
                <Baby className="w-4 h-4" />
                <span>后排童锁 {state.childLock ? '开' : '关'}</span>
              </button>
              <button
                onClick={toggleWindowLock}
                className={`p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1 transition ${
                  state.windowLock
                    ? 'bg-orange-500/15 border-orange-500/40 text-orange-300'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400'
                }`}
              >
                <Lock className="w-4 h-4" />
                <span>后窗禁控 {state.windowLock ? '开' : '关'}</span>
              </button>
              <button
                onClick={toggleMirrors}
                className={`p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1 transition ${
                  state.mirrorsFolded
                    ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400'
                }`}
              >
                <Car className="w-4 h-4" />
                <span>后视镜 {state.mirrorsFolded ? '已折叠' : '已展开'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 车外灯光控制 & CMA 驾驶模式预设 */}
      <div className="grid grid-cols-1 gap-3">
        <div className="rounded-3xl bg-slate-900/85 border border-slate-800/90 p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm font-bold text-white">北极之光大灯与双闪控制</h2>
            </div>
            <button
              onClick={toggleHazardLights}
              className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 border transition ${
                state.hazardLights
                  ? 'bg-red-500/20 border-red-500 text-red-400 animate-pulse'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>双闪应急灯</span>
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {(
              [
                ['off', 'OFF 关闭'],
                ['auto', 'AUTO 自动'],
                ['parking', '示宽灯'],
                ['lowBeam', '近光常亮'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                onClick={() => setLightsMode(mode)}
                className={`py-2 rounded-xl text-xs font-medium border transition ${
                  state.lightsMode === mode
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* 领克02 四大驾驶模式预设 */}
        <div className="rounded-3xl bg-slate-900/85 border border-slate-800/90 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Compass className="w-4 h-4 text-orange-400" />
            <h2 className="text-sm font-bold text-white">领克02 驾驶模式预设</h2>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {(
              [
                ['eco', '经济 ECO', '平顺省油'],
                ['comfort', '舒适', '均衡日常'],
                ['dynamic', '运动钢炮', '激进响应'],
                ['individual', '个性化', '专属调校'],
              ] as [DriveMode, string, string][]
            ).map(([mode, title, desc]) => {
              const active = state.driveMode === mode;
              return (
                <button
                  key={mode}
                  onClick={() => setDriveMode(mode)}
                  className={`p-2.5 rounded-2xl border text-left transition active:scale-95 ${
                    active
                      ? mode === 'dynamic'
                        ? 'bg-gradient-to-br from-rose-500/25 to-orange-500/20 border-orange-500 text-white'
                        : 'bg-orange-500/15 border-orange-500/70 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400'
                  }`}
                >
                  <div className="text-xs font-bold">{title}</div>
                  <div className="text-[10px] opacity-75 mt-0.5">{desc}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
