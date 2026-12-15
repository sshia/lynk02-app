import React, { useState } from 'react';
import { useVehicle } from '../context/VehicleContext';
import { CAR_COLOR_THEMES, CarColorKey } from '../types/vehicle';
import { feedback } from '../utils/soundAndHaptics';
import {
  Activity,
  Bluetooth,
  KeyRound,
  Settings,
  CheckCircle2,
  Gauge,
  Plus,
  Trash2,
  Download,
  RotateCcw,
  Terminal,
  Cpu,
  Flame,
} from 'lucide-react';

const ECU_MODULES = [
  { code: 'ECM', name: 'Drive-E 发动机电控模块', status: '无故障码 (0 DTC)' },
  { code: 'TCM', name: '自动变速箱控制单元', status: '油压与换挡逻辑正常' },
  { code: 'ESP', name: '博世 9.3 车身稳定系统', status: '制动液位与ABS正常' },
  { code: 'BCM', name: 'CMA 车身中央控制器', status: '灯光/门锁/车窗通讯正常' },
  { code: 'TPMS', name: '四轮直接式胎压监测', status: '四轮胎压均衡正常' },
  { code: 'SRS', name: '安全气囊与预紧安全带', status: '回路自检通过' },
];

export const HealthObdSettingsPage: React.FC = () => {
  const {
    state,
    notify,
    addSharedKey,
    toggleSharedKey,
    deleteSharedKey,
    updateProfile,
    updateConnectivity,
    resetAllData,
    importStateJson,
  } = useVehicle();

  const [section, setSection] = useState<'health' | 'obd' | 'keys' | 'settings'>('health');

  // ECU 扫描状态
  const [scanning, setScanning] = useState(false);
  const [scanIndex, setScanIndex] = useState<number>(6);

  // 2.0TD 动态轰油门演示状态 & BLE OBD 连接状态
  const [simRpm, setSimRpm] = useState<number>(0);
  const [simBoost, setSimBoost] = useState<number>(-0.6);
  const [bleDeviceName, setBleDeviceName] = useState<string | null>(null);

  // 分享钥匙表单
  const [showKeyForm, setShowKeyForm] = useState(false);
  const [recipient, setRecipient] = useState('朋友借车 / 洗车店');
  const [expireChoice, setExpireChoice] = useState('2小时有效');
  const [trunkOnly, setTrunkOnly] = useState(false);
  const [speedLimit, setSpeedLimit] = useState<number | null>(80);

  // 档案编辑状态
  const [plate, setPlate] = useState(state.plateNumber);
  const [nick, setNick] = useState(state.nickname);
  const [vinInput, setVinInput] = useState(state.vin);
  const [odoInput, setOdoInput] = useState(String(state.odometer));
  const [fuelInput, setFuelInput] = useState(String(state.fuelPercent));
  const [insDate, setInsDate] = useState(state.insuranceExpiry);
  const [inspDate, setInspDate] = useState(state.inspectionExpiry);
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);

  const runFullScan = () => {
    if (scanning) return;
    setScanning(true);
    setScanIndex(0);
    feedback.playTap();
    let idx = 0;
    const timer = setInterval(() => {
      idx += 1;
      feedback.vibrate(15);
      setScanIndex(idx);
      if (idx >= ECU_MODULES.length) {
        clearInterval(timer);
        setScanning(false);
        notify('全车 6 大电控系统体检满分 (100分)', '未检测到历史或当前 OBD 故障码');
      }
    }, 360);
  };

  // 模拟踩油门拉高 2.0TD 转速与涡轮正压
  const triggerRevBurst = () => {
    feedback.playEngineStart(true);
    setSimRpm(5450);
    setSimBoost(1.35);
    setTimeout(() => {
      setSimRpm(3200);
      setSimBoost(0.65);
    }, 500);
    setTimeout(() => {
      setSimRpm(state.engineRunning ? state.rpm : 820);
      setSimBoost(-0.58);
    }, 1150);
  };

  // 真实调用安卓 Web Bluetooth 扫描 ELM327 BLE OBD 盒子
  const connectBluetoothObd = async () => {
    const nav = navigator as Navigator & {
      bluetooth?: {
        requestDevice: (opts: unknown) => Promise<{ name?: string }>;
      };
    };
    if (!nav.bluetooth) {
      notify(
        '当前运行容器暂未开启蓝牙直连权限',
        '可先使用下方 2.0TD 动态涡轮仪表体验模式',
        'warning'
      );
      return;
    }
    try {
      const device = await nav.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: [
          '0000fff0-0000-1000-8000-00805f9b34fb',
          '0000ffe0-0000-1000-8000-00805f9b34fb',
        ],
      });
      setBleDeviceName(device.name || 'ELM327-OBDII');
      notify('蓝牙 OBD 设备已配对连接', `设备名：${device.name || 'ELM327-OBDII'}`);
    } catch {
      notify('已取消蓝牙 OBD 搜索', '插上 ELM327 蓝牙4.0检测仪即可配对读取', 'info');
    }
  };

  const handleCreateKey = () => {
    if (!recipient.trim()) return;
    addSharedKey({
      recipientName: recipient.trim(),
      roleLabel: trunkOnly ? '仅限开启后备箱授权' : '限时借车数字钥匙',
      expiresAt: expireChoice,
      permissions: trunkOnly ? ['trunk_only'] : ['unlock', 'drive', 'climate'],
      speedLimitKmh: trunkOnly ? null : speedLimit,
    });
    setShowKeyForm(false);
  };

  const handleSaveProfile = () => {
    updateProfile({
      nickname: nick.trim() || '我的领克02',
      plateNumber: plate.trim() || '浙A·02LYK',
      vin: vinInput.trim(),
      odometer: Math.max(0, Number(odoInput) || state.odometer),
      fuelPercent: Math.max(0, Math.min(100, Number(fuelInput) || state.fuelPercent)),
      insuranceExpiry: insDate,
      inspectionExpiry: inspDate,
    });
  };

  const handleExportBackup = () => {
    const dataStr = JSON.stringify(state, null, 2);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(dataStr).then(() => {
        notify('全车账本与配置 JSON 已复制到剪贴板', '可粘贴保存到手机备忘录备份');
      });
    }
  };

  const displayRpm = simRpm > 0 ? simRpm : state.engineRunning ? state.rpm : 0;
  const displayBoost = simRpm > 0 ? simBoost : state.engineRunning ? state.turboBoostBar : 0;

  return (
    <div className="space-y-4 pb-6">
      <div className="pt-1">
        <h1 className="text-lg font-bold text-white">车况体检 · OBD仪表 · 钥匙与设置</h1>
        <p className="text-xs text-slate-400 mt-0.5">
          四轮胎压监控 · 蓝牙 OBD 涡轮仪表 · 数字钥匙分享 · 实车个性化档案
        </p>
      </div>

      {/* 四分区顶栏 */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-slate-900 border border-slate-800">
        {(
          [
            ['health', '胎压体检', Activity],
            ['obd', 'OBD仪表', Gauge],
            ['keys', '数字钥匙', KeyRound],
            ['settings', '爱车设置', Settings],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setSection(id)}
            className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition ${
              section === id ? 'bg-orange-500 text-white shadow' : 'text-slate-400'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* 分区 1：四轮胎压与全车 ECU 深度扫描 */}
      {section === 'health' && (
        <div className="space-y-4">
          {/* 四轮 TPMS 胎压胎温透视卡片 */}
          <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-white">TPMS 四轮胎压与胎温实时监测</h2>
              <span className="text-[11px] text-emerald-400">标准冷胎压 2.3~2.5 bar</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ['fl', '左前轮 (FL)'],
                  ['fr', '右前轮 (FR)'],
                  ['rl', '左后轮 (RL)'],
                  ['rr', '右后轮 (RR)'],
                ] as const
              ).map(([corner, label]) => {
                const t = state.tires[corner];
                return (
                  <div
                    key={corner}
                    className="p-3 rounded-2xl bg-slate-950/75 border border-emerald-500/25 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-xs text-slate-400">{label}</div>
                      <div className="text-lg font-black text-white mt-0.5">
                        {t.pressure.toFixed(2)}{' '}
                        <span className="text-xs font-normal text-slate-400">bar</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/15 text-emerald-400">
                        正常
                      </span>
                      <div className="text-xs text-slate-400 mt-1">{t.temp}°C</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 机油寿命、防冻液、玻璃水、电瓶健康度 */}
            <div className="grid grid-cols-4 gap-2 mt-3 pt-3 border-t border-slate-800/80 text-center">
              <div className="p-2 rounded-xl bg-slate-950/60">
                <div className="text-[10px] text-slate-400">0W-20机油寿命</div>
                <div className="text-sm font-bold text-emerald-400 mt-0.5">
                  {state.oilLifePercent}%
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/60">
                <div className="text-[10px] text-slate-400">发动机水温</div>
                <div className="text-sm font-bold text-white mt-0.5">{state.coolantTemp}°C</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/60">
                <div className="text-[10px] text-slate-400">电瓶健康度</div>
                <div className="text-sm font-bold text-emerald-400 mt-0.5">94%</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/60">
                <div className="text-[10px] text-slate-400">玻璃水余量</div>
                <div className="text-sm font-bold text-sky-400 mt-0.5">
                  {state.washerFluidPercent}%
                </div>
              </div>
            </div>
          </div>

          {/* 一键全车 6 大 ECU 电控扫描 */}
          <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-orange-400" />
                <h2 className="text-sm font-bold text-white">CMA 架构全车电控故障码体检</h2>
              </div>
              <button
                onClick={runFullScan}
                disabled={scanning}
                className="px-3.5 py-1.5 rounded-xl bg-orange-500 text-white text-xs font-bold active:scale-95 transition"
              >
                {scanning ? '正在扫描总线...' : '一键深度体检'}
              </button>
            </div>

            <div className="space-y-2">
              {ECU_MODULES.map((mod, idx) => {
                const done = idx < scanIndex;
                return (
                  <div
                    key={mod.code}
                    className="p-2.5 rounded-2xl bg-slate-950/65 border border-slate-800/80 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 text-[11px] font-mono font-bold text-orange-300">
                        {mod.code}
                      </span>
                      <span className="text-xs text-slate-200">{mod.name}</span>
                    </div>
                    {done ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {mod.status}
                      </span>
                    ) : (
                      <span className="text-[11px] text-amber-300 animate-pulse">检测中...</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 分区 2：Drive-E 2.0TD 涡轮性能仪表 & 蓝牙 OBD-II 直连 */}
      {section === 'obd' && (
        <div className="space-y-4">
          <div className="rounded-3xl bg-gradient-to-b from-[#15121E] via-[#0B0F1A] to-[#080B12] border border-orange-500/30 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-white">
                  Drive-E {state.variant} 涡轮增压运动仪表
                </h2>
                <p className="text-[11px] text-slate-400">
                  {bleDeviceName
                    ? `已连接蓝牙 OBD：${bleDeviceName}`
                    : '支持连接车内 ELM327 蓝牙4.0 OBD 检测仪'}
                </p>
              </div>
              <button
                onClick={connectBluetoothObd}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-300 text-xs font-semibold active:scale-95 transition"
              >
                <Bluetooth className="w-3.5 h-3.5" />
                <span>{bleDeviceName ? '重新配对' : '连接蓝牙OBD'}</span>
              </button>
            </div>

            {/* 双圆环运动仪表：转速表 RPM + 涡轮增压值 BAR */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col items-center">
                <span className="text-[11px] text-slate-400">发动机转速 RPM</span>
                <div className="text-3xl font-black text-orange-400 font-mono my-2">
                  {displayRpm}
                </div>
                <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 via-orange-500 to-rose-500 transition-all duration-300"
                    style={{ width: `${Math.min(100, (displayRpm / 6500) * 100)}%` }}
                  />
                </div>
                <span className="text-[10px] text-slate-500 mt-1">红线转速 6,500 rpm</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col items-center">
                <span className="text-[11px] text-slate-400">TURBO 涡轮增压压力</span>
                <div className="text-3xl font-black text-sky-400 font-mono my-2">
                  {displayBoost > 0 ? `+${displayBoost.toFixed(2)}` : displayBoost.toFixed(2)}
                </div>
                <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-500 to-purple-500 transition-all duration-300"
                    style={{ width: `${Math.min(100, ((displayBoost + 0.8) / 2.2) * 100)}%` }}
                  />
                </div>
                <span className="text-[10px] text-slate-500 mt-1">单位：Bar (峰值 +1.35)</span>
              </div>
            </div>

            {/* 模拟轰油门声浪与满压按钮 */}
            <button
              onClick={triggerRevBurst}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-orange-600 to-rose-600 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-orange-600/25 active:scale-95 transition"
            >
              <Flame className="w-4 h-4" />
              <span>点击拉高转速 · 体验 2.0TD 涡轮满压声浪 (300N·m)</span>
            </button>
          </div>

          {/* 指令通信黑匣子日志 */}
          <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-4 space-y-2.5">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white">车控指令执行黑匣子日志</h2>
            </div>
            <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
              {state.logs.slice(0, 15).map((log) => (
                <div
                  key={log.id}
                  className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/70 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-200">{log.action}</span>
                    <span className="text-[10px] font-mono text-slate-500">{log.time}</span>
                  </div>
                  {log.detail && <div className="text-[11px] text-slate-400 mt-0.5">{log.detail}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 分区 3：蓝牙数字钥匙与临时借车权限分享 */}
      {section === 'keys' && (
        <div className="space-y-4">
          <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-4 space-y-3">
            <h2 className="text-sm font-bold text-white">本机蓝牙感控数字钥匙</h2>

            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950/65 border border-slate-800">
              <div>
                <div className="text-xs font-bold text-white">靠近爱车 1.5米 自动解锁迎宾</div>
                <div className="text-[11px] text-slate-400">联动北极之光日行灯呼吸灯语</div>
              </div>
              <button
                onClick={() =>
                  updateConnectivity({ proximityUnlock: !state.connectivity.proximityUnlock })
                }
                className={`w-11 h-6 rounded-full p-0.5 transition ${
                  state.connectivity.proximityUnlock ? 'bg-orange-500' : 'bg-slate-700'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    state.connectivity.proximityUnlock ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950/65 border border-slate-800">
              <div>
                <div className="text-xs font-bold text-white">离车 3米 自动落锁并折叠后视镜</div>
                <div className="text-[11px] text-slate-400">锁车成功自动短鸣提示音</div>
              </div>
              <button
                onClick={() =>
                  updateConnectivity({ walkAwayLock: !state.connectivity.walkAwayLock })
                }
                className={`w-11 h-6 rounded-full p-0.5 transition ${
                  state.connectivity.walkAwayLock ? 'bg-orange-500' : 'bg-slate-700'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    state.connectivity.walkAwayLock ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* 分享临时数字钥匙给家人/快递放后备箱 */}
          <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">家人副钥与临时借车授权管理</h2>
              <button
                onClick={() => setShowKeyForm((v) => !v)}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-orange-500 text-white text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>发放新钥匙</span>
              </button>
            </div>

            {showKeyForm && (
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <div>
                  <label className="text-[11px] text-slate-400">使用人称呼</label>
                  <input
                    type="text"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    className="mt-1 w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {['2小时有效', '24小时有效', '长期有效'].map((opt) => (
                    <button
                      key={opt}
                      onClick={() => setExpireChoice(opt)}
                      className={`py-1.5 rounded-lg text-xs border ${
                        expireChoice === opt
                          ? 'bg-orange-500 border-orange-400 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={trunkOnly}
                    onChange={(e) => setTrunkOnly(e.target.checked)}
                  />
                  <span>快递投递模式（仅允许开启一次后备箱，禁止点火行车）</span>
                </label>
                {!trunkOnly && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">借车最高限速保护</span>
                    <div className="flex gap-1.5">
                      {[null, 80, 100].map((spd) => (
                        <button
                          key={String(spd)}
                          onClick={() => setSpeedLimit(spd)}
                          className={`px-2 py-1 rounded-lg border ${
                            speedLimit === spd
                              ? 'bg-sky-500 border-sky-400 text-white'
                              : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          {spd ? `${spd}km/h` : '不限速'}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <button
                  onClick={handleCreateKey}
                  className="w-full py-2 rounded-xl bg-orange-500 text-white text-xs font-bold"
                >
                  生成授权数字钥匙
                </button>
              </div>
            )}

            <div className="space-y-2.5">
              {state.sharedKeys.map((k) => (
                <div
                  key={k.id}
                  className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800 flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">{k.recipientName}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-orange-300">
                        {k.shareCode}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      {k.roleLabel} · {k.expiresAt}
                      {k.speedLimitKmh ? ` · 限速 ${k.speedLimitKmh}km/h` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleSharedKey(k.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                        k.active
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      {k.active ? '生效中' : '已冻结'}
                    </button>
                    <button
                      onClick={() => deleteSharedKey(k.id)}
                      className="p-1 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 分区 4：我的领克02 实车档案修改、连接通道配置与备份恢复 */}
      {section === 'settings' && (
        <div className="space-y-4">
          <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-4 space-y-3">
            <h2 className="text-sm font-bold text-white">我的领克02 实车档案定制</h2>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-400">爱车昵称</label>
                <input
                  type="text"
                  value={nick}
                  onChange={(e) => setNick(e.target.value)}
                  className="mt-1 w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">真实车牌号</label>
                <input
                  type="text"
                  value={plate}
                  onChange={(e) => setPlate(e.target.value)}
                  className="mt-1 w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-400">当前总里程校准 (km)</label>
                <input
                  type="number"
                  value={odoInput}
                  onChange={(e) => setOdoInput(e.target.value)}
                  className="mt-1 w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">当前剩余油量 (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={fuelInput}
                  onChange={(e) => setFuelInput(e.target.value)}
                  className="mt-1 w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-400">车险到期日</label>
                <input
                  type="date"
                  value={insDate}
                  onChange={(e) => setInsDate(e.target.value)}
                  className="mt-1 w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">年检到期日</label>
                <input
                  type="date"
                  value={inspDate}
                  onChange={(e) => setInspDate(e.target.value)}
                  className="mt-1 w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] text-slate-400">车架号 VIN (选填)</label>
              <input
                type="text"
                value={vinInput}
                onChange={(e) => setVinInput(e.target.value)}
                className="mt-1 w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
              />
            </div>

            {/* 动力规格与车身颜色 */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              {(['2.0TD', '1.5TD'] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => updateProfile({ variant: v })}
                  className={`py-2 rounded-xl text-xs font-bold border ${
                    state.variant === v
                      ? 'bg-orange-500 border-orange-400 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Drive-E {v} 发动机
                </button>
              ))}
            </div>

            <div>
              <label className="text-[11px] text-slate-400 block mb-1.5">车身外观喷漆主题</label>
              <div className="grid grid-cols-5 gap-1.5">
                {(Object.keys(CAR_COLOR_THEMES) as CarColorKey[]).map((key) => {
                  const t = CAR_COLOR_THEMES[key];
                  return (
                    <button
                      key={key}
                      onClick={() => updateProfile({ color: key })}
                      className={`py-1.5 px-1 rounded-xl border text-[10px] font-medium ${
                        state.color === key
                          ? 'border-orange-400 bg-orange-500/15 text-white'
                          : 'border-slate-800 bg-slate-950 text-slate-400'
                      }`}
                    >
                      {t.name.split(' · ')[0]}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={handleSaveProfile}
              className="w-full py-2.5 rounded-xl bg-orange-500 text-white text-xs font-bold active:scale-95 transition"
            >
              保存实车档案修改
            </button>
          </div>

          {/* 音效震动与自定义网关预留接口 */}
          <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-4 space-y-3">
            <h2 className="text-sm font-bold text-white">交互反馈与自定义远程控车网关接口</h2>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() =>
                  updateConnectivity({ soundEnabled: !state.connectivity.soundEnabled })
                }
                className={`py-2.5 rounded-xl border text-xs font-semibold ${
                  state.connectivity.soundEnabled
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                    : 'bg-slate-950 border-slate-800 text-slate-500'
                }`}
              >
                车载音效：{state.connectivity.soundEnabled ? '已开启' : '静音'}
              </button>
              <button
                onClick={() =>
                  updateConnectivity({ hapticEnabled: !state.connectivity.hapticEnabled })
                }
                className={`py-2.5 rounded-xl border text-xs font-semibold ${
                  state.connectivity.hapticEnabled
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                    : 'bg-slate-950 border-slate-800 text-slate-500'
                }`}
              >
                触感震动：{state.connectivity.hapticEnabled ? '已开启' : '关闭'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => updateConnectivity({ mode: 'simulation' })}
                className={`py-2 rounded-xl border text-xs font-semibold ${
                  state.connectivity.mode === 'simulation'
                    ? 'bg-orange-500 border-orange-400 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                高仿真车辆引擎模式
              </button>
              <button
                onClick={() => updateConnectivity({ mode: 'cloud_api' })}
                className={`py-2 rounded-xl border text-xs font-semibold ${
                  state.connectivity.mode === 'cloud_api'
                    ? 'bg-sky-500 border-sky-400 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                自定义云端网关 API
              </button>
            </div>

            {state.connectivity.mode === 'cloud_api' && (
              <div className="space-y-2 p-3 rounded-2xl bg-slate-950 border border-slate-800">
                <div>
                  <label className="text-[11px] text-slate-400">
                    网关 Base URL (如 HomeAssistant / 自建转发服务)
                  </label>
                  <input
                    type="text"
                    value={state.connectivity.cloudBaseUrl}
                    onChange={(e) => updateConnectivity({ cloudBaseUrl: e.target.value })}
                    className="mt-1 w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400">授权 Bearer Token</label>
                  <input
                    type="password"
                    value={state.connectivity.cloudToken}
                    onChange={(e) => updateConnectivity({ cloudToken: e.target.value })}
                    placeholder="选填接口鉴权 Token"
                    className="mt-1 w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 账本备份与重置 */}
          <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-4 space-y-2.5">
            <h2 className="text-sm font-bold text-white">本地数据备份与恢复</h2>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={handleExportBackup}
                className="py-2 rounded-xl bg-slate-800 text-xs text-slate-200 flex items-center justify-center gap-1"
              >
                <Download className="w-3.5 h-3.5 text-sky-400" />
                <span>复制备份</span>
              </button>
              <button
                onClick={() => setShowImport((v) => !v)}
                className="py-2 rounded-xl bg-slate-800 text-xs text-slate-200"
              >
                粘贴恢复
              </button>
              <button
                onClick={resetAllData}
                className="py-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 flex items-center justify-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>重置演示</span>
              </button>
            </div>

            {showImport && (
              <div className="space-y-2 pt-2">
                <textarea
                  rows={3}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="在此粘贴之前复制的 JSON 备份内容..."
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
                />
                <button
                  onClick={() => {
                    if (importStateJson(importText)) setShowImport(false);
                  }}
                  className="w-full py-2 rounded-xl bg-sky-500 text-white text-xs font-bold"
                >
                  确认恢复数据
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
