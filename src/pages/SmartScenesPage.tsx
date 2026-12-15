import React, { useEffect, useState } from 'react';
import { useVehicle } from '../context/VehicleContext';
import { feedback } from '../utils/soundAndHaptics';
import {
  Snowflake,
  Flame,
  CloudRain,
  Droplets,
  Moon,
  Shield,
  Plus,
  Play,
  Square,
  Sparkles,
  Trash2,
  Volume2,
  Bell,
  CheckCircle2,
} from 'lucide-react';

const PRESET_SCENES = [
  {
    id: 'rapid_cool',
    title: '极速降温',
    subtitle: '夏日暴晒救星',
    steps: '四窗留缝12%排热 · 天窗起翘 · 16.5°C强冷7档 · 双座通风3档',
    icon: Snowflake,
    gradient: 'from-sky-500/25 to-cyan-600/10 border-sky-500/50',
    iconColor: 'text-sky-400',
  },
  {
    id: 'warm_cabin',
    title: '温暖座舱',
    subtitle: '寒冬上车即暖',
    steps: '热车15min · 26°C暖风吹脚 · 座椅与方向盘3档加热 · 后镜除霜',
    icon: Flame,
    gradient: 'from-orange-500/25 to-amber-600/10 border-orange-500/50',
    iconColor: 'text-orange-400',
  },
  {
    id: 'defog_snow',
    title: '雨雪强力除雾',
    subtitle: '秒清前后视野',
    steps: '前风挡MAX除雾 · 后挡与后视镜加热 · A/C外循环抽湿',
    icon: CloudRain,
    gradient: 'from-indigo-500/25 to-blue-600/10 border-indigo-400/50',
    iconColor: 'text-indigo-300',
  },
  {
    id: 'car_wash',
    title: '洗车保护模式',
    subtitle: '防进水防误触',
    steps: '四窗与天窗紧闭 · 自动折叠后视镜 · 强制内循环 · 全车闭锁',
    icon: Droplets,
    gradient: 'from-teal-500/25 to-emerald-600/10 border-teal-400/50',
    iconColor: 'text-teal-300',
  },
  {
    id: 'nap_mode',
    title: '舒享小憩模式',
    subtitle: '车内午休头等舱',
    steps: '防打扰落锁 · 前窗5%微缝新风 · 遮阳帘关闭 · 23.5°C柔风助眠',
    icon: Moon,
    gradient: 'from-purple-500/25 to-fuchsia-600/10 border-purple-400/50',
    iconColor: 'text-purple-300',
  },
  {
    id: 'sentinel_guard',
    title: '电子围栏哨兵',
    subtitle: '异常移车越界告警',
    steps: '四窗升起设防 · 驻车震动监控 · 电子围栏半径越界提醒',
    icon: Shield,
    gradient: 'from-emerald-500/25 to-green-600/10 border-emerald-400/50',
    iconColor: 'text-emerald-400',
  },
];

export const SmartScenesPage: React.FC = () => {
  const {
    state,
    notify,
    activatePresetScene,
    activateCustomScene,
    addCustomScene,
    deleteCustomScene,
    updateProfile,
  } = useVehicle();

  // 小憩助眠白噪音与午休闹钟真实计时器
  const [ambientType, setAmbientType] = useState<'none' | 'rain' | 'waves' | 'forest'>('none');
  const [napMinutes, setNapMinutes] = useState<number>(30);
  const [napRemainSec, setNapRemainSec] = useState<number>(0);

  // 自定义场景表单状态
  const [showBuilder, setShowBuilder] = useState(false);
  const [csName, setCsName] = useState('夜跑兜风透气');
  const [csLock, setCsLock] = useState(false);
  const [csEngine, setCsEngine] = useState(true);
  const [csWin, setCsWin] = useState(25);
  const [csSunroof, setCsSunroof] = useState(50);
  const [csTemp, setCsTemp] = useState(22.0);
  const [csSeatHeat, setCsSeatHeat] = useState<0 | 1 | 2 | 3>(0);
  const [csPurifier, setCsPurifier] = useState(true);

  useEffect(() => {
    return () => {
      feedback.stopAmbientSound();
    };
  }, []);

  useEffect(() => {
    if (napRemainSec <= 0) return;
    const t = setInterval(() => {
      setNapRemainSec((prev) => {
        if (prev <= 1) {
          feedback.stopAmbientSound();
          setAmbientType('none');
          feedback.playLockChirp(false);
          feedback.vibrate([200, 100, 200, 100, 300]);
          notify('小憩午休时间到！', '已为你停止白噪音，精神饱满出发吧', 'info');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [napRemainSec, notify]);

  const toggleAmbient = (type: 'rain' | 'waves' | 'forest') => {
    if (ambientType === type) {
      feedback.stopAmbientSound();
      setAmbientType('none');
    } else {
      feedback.startAmbientSound(type);
      setAmbientType(type);
    }
  };

  const startNapTimer = () => {
    if (napRemainSec > 0) {
      setNapRemainSec(0);
      feedback.stopAmbientSound();
      setAmbientType('none');
      notify('小憩闹钟已取消');
    } else {
      if (state.activeSceneId !== 'nap_mode') {
        activatePresetScene('nap_mode');
      }
      setNapRemainSec(napMinutes * 60);
      if (ambientType === 'none') {
        feedback.startAmbientSound('rain');
        setAmbientType('rain');
      }
      notify(`小憩午休倒计时已开启 (${napMinutes}分钟)`, '已自动播放轻柔雨声助眠');
    }
  };

  const handleSaveCustomScene = () => {
    if (!csName.trim()) return;
    const parts: string[] = [];
    if (csEngine) parts.push('启动热车');
    parts.push(csWin > 0 ? `四窗${csWin}%` : '关窗');
    if (csSunroof > 0) parts.push(`天窗${csSunroof}%`);
    parts.push(`空调${csTemp}°C`);
    if (csSeatHeat > 0) parts.push(`主驾加热${csSeatHeat}档`);
    if (csPurifier) parts.push('CN95净化');

    addCustomScene({
      name: csName.trim(),
      description: parts.join(' + '),
      icon: 'Sparkles',
      actions: {
        lockCar: csLock,
        startEngine: csEngine,
        windowPercent: csWin,
        sunroofPercent: csSunroof,
        acPower: true,
        acTemp: csTemp,
        seatHeatDriver: csSeatHeat,
        purifier: csPurifier,
      },
    });
    setShowBuilder(false);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="pt-1 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-white">一键智能场景中心</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            一键联动门锁、发动机、车窗、天窗与空调座椅的多维指令
          </p>
        </div>
        {state.activeSceneId && (
          <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-orange-500/20 text-orange-300 border border-orange-500/40">
            运行中
          </span>
        )}
      </div>

      {/* 6大官方预设智能场景网格 */}
      <div className="grid grid-cols-2 gap-3">
        {PRESET_SCENES.map((scene) => {
          const Icon = scene.icon;
          const active = state.activeSceneId === scene.id;
          return (
            <button
              key={scene.id}
              onClick={() => activatePresetScene(scene.id)}
              className={`relative p-3.5 rounded-3xl border text-left transition-all active:scale-[0.98] flex flex-col justify-between ${
                active
                  ? `bg-gradient-to-br ${scene.gradient} shadow-lg`
                  : 'bg-slate-900/85 border-slate-800/90 hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center bg-slate-950/70 border border-slate-800 ${scene.iconColor}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  {active ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-500 text-white">
                      <CheckCircle2 className="w-3 h-3" />
                      已激活
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-500">一键执行</span>
                  )}
                </div>

                <div className="mt-2.5 text-sm font-bold text-white">{scene.title}</div>
                <div className="text-[11px] text-orange-300/90 font-medium">{scene.subtitle}</div>
              </div>

              <p className="mt-2 text-[10px] leading-relaxed text-slate-400 line-clamp-2">
                {scene.steps}
              </p>
            </button>
          );
        })}
      </div>

      {/* 车内午休小憩舱：真实离线助眠白噪音 + 午休唤醒倒计时 */}
      <div className="rounded-3xl bg-gradient-to-br from-[#131126] via-[#0E1322] to-[#090D16] border border-purple-500/30 p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Moon className="w-4 h-4 text-purple-400" />
            <h2 className="text-sm font-bold text-white">领克车内午休助眠舱（真实可用）</h2>
          </div>
          {napRemainSec > 0 && (
            <span className="font-mono text-sm font-bold text-purple-300 bg-purple-500/20 px-2.5 py-0.5 rounded-lg border border-purple-400/30">
              {formatTimer(napRemainSec)}
            </span>
          )}
        </div>

        {/* 3种离线合成白噪音切换 */}
        <div>
          <div className="text-xs text-slate-400 mb-2 flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5 text-purple-400" />
            <span>座舱环境助眠白噪音（无需联网，离线实时合成）</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ['rain', '淅沥夜雨'],
                ['waves', '海岸潮汐'],
                ['forest', '山谷微风'],
              ] as const
            ).map(([type, label]) => (
              <button
                key={type}
                onClick={() => toggleAmbient(type)}
                className={`py-2.5 rounded-2xl border text-xs font-medium flex items-center justify-center gap-1.5 transition active:scale-95 ${
                  ambientType === type
                    ? 'bg-purple-500/25 border-purple-400 text-purple-200 shadow-md shadow-purple-500/15'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400'
                }`}
              >
                {ambientType === type ? (
                  <Square className="w-3 h-3 fill-current" />
                ) : (
                  <Play className="w-3 h-3" />
                )}
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 午休倒计时闹钟 */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
          <div className="flex items-center gap-1.5">
            {[15, 30, 45, 60].map((m) => (
              <button
                key={m}
                onClick={() => setNapMinutes(m)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-medium transition ${
                  napMinutes === m
                    ? 'bg-purple-500 text-white'
                    : 'bg-slate-900 text-slate-400 border border-slate-800'
                }`}
              >
                {m}分
              </button>
            ))}
          </div>

          <button
            onClick={startNapTimer}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition active:scale-95 ${
              napRemainSec > 0
                ? 'bg-rose-500/20 border border-rose-500 text-rose-300'
                : 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-md'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>{napRemainSec > 0 ? '结束小憩' : '开启午休闹钟'}</span>
          </button>
        </div>
      </div>

      {/* 驻车电子围栏半径调节 */}
      <div className="rounded-3xl bg-slate-900/85 border border-slate-800/90 p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-400" />
            <span className="text-sm font-bold text-white">电子围栏防盗告警半径</span>
          </div>
          <span className="text-xs font-bold text-emerald-400">{state.geofenceRadiusKm.toFixed(1)} km</span>
        </div>
        <input
          type="range"
          min={0.5}
          max={10}
          step={0.5}
          value={state.geofenceRadiusKm}
          onChange={(e) => updateProfile({ geofenceRadiusKm: Number(e.target.value) })}
          className="w-full"
        />
        <div className="flex justify-between text-[11px] text-slate-500 mt-1">
          <span>当前爱车距中心 {state.distanceFromHomeKm} km（安全范围内）</span>
          <span>支持洗车/代驾越界提醒</span>
        </div>
      </div>

      {/* 自定义专属场景工坊 */}
      <div className="rounded-3xl bg-slate-900/85 border border-slate-800/90 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-orange-400" />
            <h2 className="text-sm font-bold text-white">我的自定义组合场景</h2>
          </div>
          <button
            onClick={() => setShowBuilder((v) => !v)}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-orange-500 text-white text-xs font-semibold active:scale-95 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>新建场景</span>
          </button>
        </div>

        {showBuilder && (
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
            <div>
              <label className="text-[11px] text-slate-400">场景名称</label>
              <input
                type="text"
                value={csName}
                onChange={(e) => setCsName(e.target.value)}
                placeholder="例如：接家人下班 / 露营透气"
                className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setCsEngine((v) => !v)}
                className={`py-2 rounded-xl text-xs border ${
                  csEngine
                    ? 'bg-orange-500/20 border-orange-500 text-orange-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                {csEngine ? '✓ 启动发动机' : '不启动发动机'}
              </button>
              <button
                onClick={() => setCsLock((v) => !v)}
                className={`py-2 rounded-xl text-xs border ${
                  csLock
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                {csLock ? '✓ 保持锁车' : '自动解锁'}
              </button>
              <button
                onClick={() => setCsPurifier((v) => !v)}
                className={`py-2 rounded-xl text-xs border ${
                  csPurifier
                    ? 'bg-sky-500/20 border-sky-500 text-sky-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                {csPurifier ? '✓ CN95净化' : '不开启净化'}
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">四窗开启比例</span>
                <span className="text-sky-400">{csWin}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={csWin}
                onChange={(e) => setCsWin(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">全景天窗开度</span>
                <span className="text-sky-400">{csSunroof}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={csSunroof}
                onChange={(e) => setCsSunroof(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">空调温度</span>
                  <span className="text-orange-400">{csTemp}°C</span>
                </div>
                <input
                  type="range"
                  min={16.5}
                  max={29}
                  step={0.5}
                  value={csTemp}
                  onChange={(e) => setCsTemp(Number(e.target.value))}
                  className="w-full"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">主驾座椅加热</span>
                  <span className="text-orange-400">{csSeatHeat}档</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={3}
                  step={1}
                  value={csSeatHeat}
                  onChange={(e) => setCsSeatHeat(Number(e.target.value) as 0 | 1 | 2 | 3)}
                  className="w-full"
                />
              </div>
            </div>

            <button
              onClick={handleSaveCustomScene}
              className="w-full py-2.5 rounded-xl bg-orange-500 text-white text-xs font-bold"
            >
              保存我的专属场景
            </button>
          </div>
        )}

        <div className="space-y-2">
          {state.customScenes.map((cs) => {
            const active = state.activeSceneId === cs.id;
            return (
              <div
                key={cs.id}
                className={`p-3.5 rounded-2xl border flex items-center justify-between ${
                  active
                    ? 'bg-orange-500/15 border-orange-500/60'
                    : 'bg-slate-950/60 border-slate-800/80'
                }`}
              >
                <div className="pr-2">
                  <div className="text-sm font-bold text-white">{cs.name}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{cs.description}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => activateCustomScene(cs)}
                    className="px-3 py-1.5 rounded-xl bg-orange-500 text-white text-xs font-bold active:scale-95 transition"
                  >
                    执行
                  </button>
                  <button
                    onClick={() => deleteCustomScene(cs.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
