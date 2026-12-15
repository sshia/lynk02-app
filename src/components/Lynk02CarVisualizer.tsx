import React, { useState } from 'react';
import { useVehicle } from '../context/VehicleContext';
import { CAR_COLOR_THEMES, CarColorKey } from '../types/vehicle';
import { Eye, Sparkles, Palette } from 'lucide-react';

export const Lynk02CarVisualizer: React.FC = () => {
  const {
    state,
    toggleDoor,
    toggleHood,
    toggleTrunk,
    setSunroofLevel,
    updateProfile,
  } = useVehicle();

  const [viewMode, setViewMode] = useState<'top' | 'side'>('top');
  const [showColorPicker, setShowColorPicker] = useState(false);

  const theme = CAR_COLOR_THEMES[state.color];
  const lightsOn =
    state.flashing ||
    state.hazardLights ||
    state.lightsMode === 'lowBeam' ||
    state.lightsMode === 'parking' ||
    state.engineRunning;

  const isBlinking = state.flashing || state.hazardLights;
  const isCooling = state.climate.power && state.climate.driverTemp <= 23;
  const isHeating = state.climate.power && state.climate.driverTemp > 23;

  return (
    <div className="relative rounded-3xl bg-gradient-to-b from-[#101624] via-[#0B0F1A] to-[#080B12] border border-slate-800/80 p-4 overflow-hidden shadow-2xl">
      {/* 背景环境光晕 */}
      <div
        className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-72 h-40 rounded-full blur-3xl opacity-25 transition-colors duration-500"
        style={{ backgroundColor: theme.bodySecondary }}
      />
      {state.climate.power && (
        <div
          className="pointer-events-none absolute inset-0 opacity-15 blur-2xl transition-colors duration-700"
          style={{
            background: isCooling
              ? 'radial-gradient(circle at 50% 55%, #38bdf8, transparent 65%)'
              : 'radial-gradient(circle at 50% 55%, #f97316, transparent 65%)',
          }}
        />
      )}

      {/* 顶部视角切换 + 快速换装条 */}
      <div className="relative z-10 flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 bg-slate-900/90 border border-slate-800 rounded-full p-1">
          <button
            onClick={() => setViewMode('top')}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
              viewMode === 'top'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/25'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            俯视点控
          </button>
          <button
            onClick={() => setViewMode('side')}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
              viewMode === 'side'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/25'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            轿跑侧姿
          </button>
        </div>

        <div className="flex items-center gap-2">
          {state.activeSceneId && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-orange-500/15 text-orange-400 border border-orange-500/30">
              <Sparkles className="w-3 h-3" />
              场景联动中
            </span>
          )}
          <button
            onClick={() => setShowColorPicker((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs bg-slate-900/90 border border-slate-700/80 text-slate-300 active:scale-95 transition"
          >
            <Palette className="w-3.5 h-3.5 text-orange-400" />
            <span>车漆</span>
          </button>
        </div>
      </div>

      {/* 车身颜色快速切换抽屉 */}
      {showColorPicker && (
        <div className="relative z-20 mb-3 p-2.5 rounded-2xl bg-slate-900/95 border border-slate-700/70 flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-400 pl-1">{theme.name}</span>
          <div className="flex items-center gap-2">
            {(Object.keys(CAR_COLOR_THEMES) as CarColorKey[]).map((key) => {
              const t = CAR_COLOR_THEMES[key];
              const active = state.color === key;
              return (
                <button
                  key={key}
                  onClick={() => updateProfile({ color: key })}
                  title={t.name}
                  className={`w-6 h-6 rounded-full border-2 transition-transform ${
                    active ? 'scale-115 border-orange-400 ring-2 ring-orange-500/40' : 'border-slate-600'
                  }`}
                  style={{
                    background: `linear-gradient(135deg, ${t.bodySecondary} 55%, ${t.accentColor} 100%)`,
                  }}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* 主车模交互画布 */}
      {viewMode === 'top' ? (
        <div className="relative flex flex-col items-center justify-center py-1">
          <div
            className={`relative w-full max-w-[270px] h-[305px] flex items-center justify-center ${
              state.engineRunning ? 'animate-engine-breathe' : ''
            }`}
          >
            <svg viewBox="0 0 240 320" className="w-full h-full drop-shadow-[0_14px_24px_rgba(0,0,0,0.75)]">
              <defs>
                <linearGradient id="lynkBodyGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={theme.bodySecondary} />
                  <stop offset="55%" stopColor={theme.bodyPrimary} />
                  <stop offset="100%" stopColor={theme.bodySecondary} />
                </linearGradient>
                <linearGradient id="glassGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1e293b" />
                  <stop offset="100%" stopColor="#090d16" />
                </linearGradient>
                <radialGradient id="headlightBeam" cx="50%" cy="100%" r="85%">
                  <stop offset="0%" stopColor="#fff7ed" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* 大灯光束投射 */}
              {lightsOn && (
                <g className={isBlinking ? 'animate-flash-beacon' : 'opacity-80'}>
                  <polygon points="55,34 24,0 82,0" fill="url(#headlightBeam)" />
                  <polygon points="185,34 158,0 216,0" fill="url(#headlightBeam)" />
                </g>
              )}

              {/* 四条运动宽胎 235/45 R19 */}
              <rect x="44" y="64" width="14" height="38" rx="5" fill="#111827" stroke="#334155" strokeWidth="1" />
              <rect x="182" y="64" width="14" height="38" rx="5" fill="#111827" stroke="#334155" strokeWidth="1" />
              <rect x="44" y="216" width="14" height="40" rx="5" fill="#111827" stroke="#334155" strokeWidth="1" />
              <rect x="182" y="216" width="14" height="40" rx="5" fill="#111827" stroke="#334155" strokeWidth="1" />

              {/* 四门开合动态铰链件（可点击直接开关车门） */}
              {/* 左前门 */}
              <g
                onClick={() => toggleDoor('fl')}
                className="cursor-pointer transition-transform duration-500"
                style={{
                  transformOrigin: '54px 112px',
                  transform: state.doors.fl ? 'rotate(-32deg)' : 'rotate(0deg)',
                }}
              >
                <path
                  d="M54,112 L47,118 L47,165 L55,165 Z"
                  fill={state.doors.fl ? theme.accentColor : theme.bodySecondary}
                  stroke="#0f172a"
                  strokeWidth="1"
                />
              </g>

              {/* 右前门 */}
              <g
                onClick={() => toggleDoor('fr')}
                className="cursor-pointer transition-transform duration-500"
                style={{
                  transformOrigin: '186px 112px',
                  transform: state.doors.fr ? 'rotate(32deg)' : 'rotate(0deg)',
                }}
              >
                <path
                  d="M186,112 L193,118 L193,165 L185,165 Z"
                  fill={state.doors.fr ? theme.accentColor : theme.bodySecondary}
                  stroke="#0f172a"
                  strokeWidth="1"
                />
              </g>

              {/* 左后门 */}
              <g
                onClick={() => toggleDoor('rl')}
                className="cursor-pointer transition-transform duration-500"
                style={{
                  transformOrigin: '54px 168px',
                  transform: state.doors.rl ? 'rotate(-28deg)' : 'rotate(0deg)',
                }}
              >
                <path
                  d="M54,168 L47,172 L47,214 L55,214 Z"
                  fill={state.doors.rl ? theme.accentColor : theme.bodySecondary}
                  stroke="#0f172a"
                  strokeWidth="1"
                />
              </g>

              {/* 右后门 */}
              <g
                onClick={() => toggleDoor('rr')}
                className="cursor-pointer transition-transform duration-500"
                style={{
                  transformOrigin: '186px 168px',
                  transform: state.doors.rr ? 'rotate(28deg)' : 'rotate(0deg)',
                }}
              >
                <path
                  d="M186,168 L193,172 L193,214 L185,214 Z"
                  fill={state.doors.rr ? theme.accentColor : theme.bodySecondary}
                  stroke="#0f172a"
                  strokeWidth="1"
                />
              </g>

              {/* 领克02 宽体跨界车身主轮廓 */}
              <path
                d="M76,28 C98,21 142,21 164,28 C179,34 186,52 187,78 L188,238 C187,264 178,282 161,288 C138,294 102,294 79,288 C62,282 53,264 52,238 L53,78 C54,52 61,34 76,28 Z"
                fill="url(#lynkBodyGrad)"
                stroke="#1e293b"
                strokeWidth="2"
              />

              {/* 领克02 标志性前唇能量撞色饰条 */}
              <path
                d="M78,27 C102,22 138,22 162,27"
                fill="none"
                stroke={theme.accentColor}
                strokeWidth="3.5"
                strokeLinecap="round"
              />

              {/* 引擎盖肌肉筋线 + 点击开合前机盖 */}
              <g onClick={toggleHood} className="cursor-pointer">
                <path
                  d="M66,42 C96,35 144,35 174,42 L168,94 C138,88 102,88 72,94 Z"
                  fill={state.hoodOpen ? '#1e293b' : 'transparent'}
                  stroke={state.hoodOpen ? theme.accentColor : 'rgba(255,255,255,0.16)'}
                  strokeWidth="1.4"
                />
                {state.hoodOpen && (
                  <text x="120" y="72" textAnchor="middle" fill="#fb923c" fontSize="9" fontWeight="bold">
                    2.0TD 机舱已开
                  </text>
                )}
              </g>

              {/* 领克标志性“北极之光”分体式纵置双爪日间行车灯 */}
              <g className={isBlinking ? 'animate-flash-beacon' : ''}>
                <path
                  d="M63,40 L60,60 M68,42 L65,59"
                  stroke={lightsOn ? '#fef08a' : '#64748b'}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <path
                  d="M177,40 L180,60 M172,42 L175,59"
                  stroke={lightsOn ? '#fef08a' : '#64748b'}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </g>

              {/* 外后视镜（随锁车自动折叠旋转） */}
              <g
                style={{
                  transformOrigin: '54px 108px',
                  transform: state.mirrorsFolded ? 'rotate(24deg)' : 'rotate(0deg)',
                  transition: 'transform 0.4s ease',
                }}
              >
                <rect x="38" y="103" width="15" height="8" rx="4" fill={theme.roofColor} stroke={theme.accentColor} strokeWidth="1" />
              </g>
              <g
                style={{
                  transformOrigin: '186px 108px',
                  transform: state.mirrorsFolded ? 'rotate(-24deg)' : 'rotate(0deg)',
                  transition: 'transform 0.4s ease',
                }}
              >
                <rect x="187" y="103" width="15" height="8" rx="4" fill={theme.roofColor} stroke={theme.accentColor} strokeWidth="1" />
              </g>

              {/* 悬浮撞色黑顶与前后风挡座舱 */}
              <path
                d="M68,96 C100,88 140,88 172,96 L166,242 C138,248 102,248 74,242 Z"
                fill={theme.roofColor}
                stroke={theme.accentColor}
                strokeWidth="1.2"
              />

              {/* 前风挡玻璃 + 除雾指示 */}
              <path
                d="M71,97 C102,90 138,90 169,97 L161,126 C134,122 106,122 79,126 Z"
                fill="url(#glassGrad)"
                stroke={state.climate.frontDefrostMax ? '#38bdf8' : '#334155'}
                strokeWidth={state.climate.frontDefrostMax ? '2' : '1'}
              />

              {/* 全景天窗（点击直接开关透气/全开） */}
              <g
                onClick={() => setSunroofLevel(state.sunroof > 0 ? 0 : 100)}
                className="cursor-pointer"
              >
                <rect
                  x="81"
                  y="134"
                  width="78"
                  height="72"
                  rx="8"
                  fill="#0b1322"
                  stroke="#334155"
                  strokeWidth="1.5"
                />
                {/* 天窗开启露出的座舱透光区 */}
                {state.sunroof > 0 && (
                  <rect
                    x="84"
                    y="137"
                    width="72"
                    height={Math.max(10, (state.sunroof / 100) * 64)}
                    rx="5"
                    fill={isCooling ? 'rgba(56,189,248,0.35)' : isHeating ? 'rgba(249,115,22,0.35)' : 'rgba(148,163,184,0.28)'}
                    stroke={theme.accentColor}
                    strokeWidth="1"
                  />
                )}
                {/* 空调气流动态呼吸圆环 */}
                {state.climate.power && (
                  <circle
                    cx="120"
                    cy="170"
                    r="18"
                    fill="none"
                    stroke={isCooling ? '#38bdf8' : '#fb923c'}
                    strokeWidth="1.6"
                    strokeDasharray="5 4"
                    className="animate-spin"
                    style={{ animationDuration: '5s' }}
                  />
                )}
              </g>

              {/* 后风挡玻璃 + 电加热丝纹理 */}
              <path
                d="M79,216 C106,214 134,214 161,216 L165,242 C136,247 104,247 75,242 Z"
                fill="url(#glassGrad)"
                stroke={state.climate.rearDefrost ? '#fb923c' : '#334155'}
                strokeWidth={state.climate.rearDefrost ? '2' : '1'}
              />

              {/* 四扇车窗开度蓝色光条指示 */}
              {state.windows.fl > 0 && (
                <line x1="65" y1="126" x2="65" y2={126 + (state.windows.fl / 100) * 36} stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
              )}
              {state.windows.fr > 0 && (
                <line x1="175" y1="126" x2="175" y2={126 + (state.windows.fr / 100) * 36} stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
              )}
              {state.windows.rl > 0 && (
                <line x1="65" y1="174" x2="65" y2={174 + (state.windows.rl / 100) * 34} stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
              )}
              {state.windows.rr > 0 && (
                <line x1="175" y1="174" x2="175" y2={174 + (state.windows.rr / 100) * 34} stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
              )}

              {/* 电动后备箱尾门（点击直接开关） */}
              <g onClick={toggleTrunk} className="cursor-pointer">
                <path
                  d="M72,248 C104,253 136,253 168,248 L161,284 C136,290 104,290 79,284 Z"
                  fill={state.trunkOpen ? '#1e293b' : 'transparent'}
                  stroke={state.trunkOpen ? '#fb923c' : 'rgba(255,255,255,0.16)'}
                  strokeWidth="1.5"
                />
                {state.trunkOpen && (
                  <text x="120" y="271" textAnchor="middle" fill="#fb923c" fontSize="9" fontWeight="bold">
                    尾门开启 {state.trunkMaxAngle}%
                  </text>
                )}
              </g>

              {/* 领克02 标志性“能量晶体” L 型矩阵块状 LED 尾灯 */}
              <g className={isBlinking ? 'animate-flash-beacon' : ''}>
                <path
                  d="M64,274 L88,284 M70,279 L70,285 M78,281 L78,287"
                  stroke={lightsOn ? '#ef4444' : '#7f1d1d'}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <path
                  d="M176,274 L152,284 M170,279 L170,285 M162,281 L162,287"
                  stroke={lightsOn ? '#ef4444' : '#7f1d1d'}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </g>

              {/* 2.0TD 双边共两出运动排气管 + 启动尾气脉冲 */}
              <circle cx="82" cy="292" r="4" fill="#334155" stroke="#94a3b8" strokeWidth="1.2" />
              <circle cx="158" cy="292" r="4" fill="#334155" stroke="#94a3b8" strokeWidth="1.2" />
              {state.engineRunning && (
                <>
                  <circle cx="82" cy="303" r="5" fill="rgba(226,232,240,0.35)" className="animate-ping" />
                  <circle cx="158" cy="303" r="5" fill="rgba(226,232,240,0.35)" className="animate-ping" />
                </>
              )}
            </svg>

            {/* 左右浮动点击热区角标提示 */}
            <button
              onClick={() => toggleDoor('fl')}
              className={`absolute left-1 top-[36%] px-2 py-1 rounded-lg text-[10px] border transition ${
                state.doors.fl
                  ? 'bg-orange-500/20 border-orange-500 text-orange-300'
                  : 'bg-slate-900/80 border-slate-800 text-slate-400'
              }`}
            >
              主驾门 {state.doors.fl ? '开' : '闭'}
            </button>
            <button
              onClick={() => toggleDoor('fr')}
              className={`absolute right-1 top-[36%] px-2 py-1 rounded-lg text-[10px] border transition ${
                state.doors.fr
                  ? 'bg-orange-500/20 border-orange-500 text-orange-300'
                  : 'bg-slate-900/80 border-slate-800 text-slate-400'
              }`}
            >
              副驾门 {state.doors.fr ? '开' : '闭'}
            </button>
            <button
              onClick={() => setSunroofLevel(state.sunroof > 0 ? 0 : 100)}
              className={`absolute left-1 top-[56%] px-2 py-1 rounded-lg text-[10px] border transition ${
                state.sunroof > 0
                  ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                  : 'bg-slate-900/80 border-slate-800 text-slate-400'
              }`}
            >
              天窗 {state.sunroof > 0 ? `${state.sunroof}%` : '关'}
            </button>
            <button
              onClick={toggleTrunk}
              className={`absolute right-1 top-[56%] px-2 py-1 rounded-lg text-[10px] border transition ${
                state.trunkOpen
                  ? 'bg-orange-500/20 border-orange-500 text-orange-300'
                  : 'bg-slate-900/80 border-slate-800 text-slate-400'
              }`}
            >
              尾门 {state.trunkOpen ? '开启' : '锁止'}
            </button>
          </div>
          <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
            <Eye className="w-3 h-3 text-orange-400" />
            直接点击车门、前机盖、全景天窗或后备箱即可实时联动开关
          </p>
        </div>
      ) : (
        /* 领克02 跨界轿跑 SUV 侧视姿态图 */
        <div className="py-4 flex flex-col items-center">
          <svg viewBox="0 0 360 155" className="w-full max-w-[340px] h-[155px] drop-shadow-[0_12px_18px_rgba(0,0,0,0.8)]">
            <defs>
              <linearGradient id="sideBodyGrad" x1="0" y1="0" x2="1" y2="0.4">
                <stop offset="0%" stopColor={theme.bodySecondary} />
                <stop offset="55%" stopColor={theme.bodyPrimary} />
                <stop offset="100%" stopColor={theme.bodySecondary} />
              </linearGradient>
            </defs>

            {/* 地面投影 */}
            <ellipse cx="182" cy="136" rx="145" ry="9" fill="rgba(0,0,0,0.65)" />

            {/* 前大灯扇形光束 */}
            {lightsOn && (
              <polygon
                points="38,76 0,58 0,104"
                fill="rgba(254,240,138,0.24)"
                className={isBlinking ? 'animate-flash-beacon' : ''}
              />
            )}

            {/* 悬浮黑顶轿跑溜背弧线 + 撞色车顶饰条 */}
            <path
              d="M108,62 C136,34 220,32 276,54 L298,66 L102,66 Z"
              fill={theme.roofColor}
            />
            <path
              d="M112,59 C142,35 218,34 274,54"
              fill="none"
              stroke={theme.accentColor}
              strokeWidth="2.8"
              strokeLinecap="round"
            />

            {/* 侧窗玻璃（反映当前车窗升降开度！） */}
            <path
              d="M120,63 C144,43 212,42 258,61 L254,66 L118,66 Z"
              fill="#0b1322"
            />
            {state.windows.fl < 95 && (
              <path
                d={`M122,${63 + (state.windows.fl / 100) * 16} C146,${45 + (state.windows.fl / 100) * 16} 210,${44 + (state.windows.rl / 100) * 16} 255,63 L254,66 L118,66 Z`}
                fill="rgba(56, 189, 248, 0.22)"
                stroke="rgba(148,163,184,0.4)"
                strokeWidth="0.8"
              />
            )}

            {/* 领克02 跨界低趴主车身 */}
            <path
              d="M32,88 C34,72 56,64 104,63 L296,63 C318,65 328,75 330,92 L326,110 C320,115 304,117 292,116 L72,116 C50,116 34,110 32,88 Z"
              fill="url(#sideBodyGrad)"
              stroke="#1e293b"
              strokeWidth="1.5"
            />

            {/* 跨界黑色防擦轮眉 + 侧裙能量橙饰条 */}
            <line
              x1="112"
              y1="111"
              x2="242"
              y2="111"
              stroke={theme.accentColor}
              strokeWidth="3"
              strokeLinecap="round"
            />

            {/* 北极之光凸起式分体前日行灯 + 能量晶体尾灯 */}
            <path
              d="M52,65 L68,61"
              stroke={lightsOn ? '#fef08a' : '#94a3b8'}
              strokeWidth="3.5"
              strokeLinecap="round"
              className={isBlinking ? 'animate-flash-beacon' : ''}
            />
            <path
              d="M316,69 L327,76"
              stroke={lightsOn ? '#ef4444' : '#7f1d1d'}
              strokeWidth="4.5"
              strokeLinecap="round"
              className={isBlinking ? 'animate-flash-beacon' : ''}
            />

            {/* 前后 19寸双五辐运动轮毂 + 撞色卡钳 */}
            {[86, 272].map((cx) => (
              <g key={cx}>
                <circle cx={cx} cy="112" r="24" fill="#090d16" />
                <circle cx={cx} cy="112" r="20" fill="#111827" stroke="#334155" strokeWidth="2" />
                <circle cx={cx} cy="112" r="13" fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="6 4" />
                {/* 运动撞色刹车卡钳 */}
                <path
                  d={`M${cx - 9},104 A10,10 0 0,1 ${cx - 4},100`}
                  stroke={theme.accentColor}
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <circle cx={cx} cy="112" r="4" fill={theme.accentColor} />
              </g>
            ))}
          </svg>
          <div className="mt-1 flex items-center gap-3 text-[11px] text-slate-400">
            <span>CMA 架构跨界轿跑 SUV</span>
            <span>·</span>
            <span className="text-orange-400 font-medium">Drive-E {state.variant} (190Ps / 300N·m)</span>
          </div>
        </div>
      )}
    </div>
  );
};
