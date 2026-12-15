import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  VehicleState,
  CarColorKey,
  EngineVariant,
  DriveMode,
  ClimateState,
  DepartureSchedule,
  CustomScene,
  ParkingSpot,
  TripRecord,
  FuelLog,
  ExpenseRecord,
  SharedKeyRecord,
  ConnectivityConfig,
  FourCorner,
} from '../types/vehicle';
import { DEFAULT_VEHICLE_STATE } from '../data/defaultVehicleData';
import { feedback } from '../utils/soundAndHaptics';

const STORAGE_KEY = 'lynk02_smart_control_state_v1';

interface ToastMessage {
  id: string;
  title: string;
  subtitle?: string;
  type: 'success' | 'info' | 'warning';
}

interface VehicleContextValue {
  state: VehicleState;
  toast: ToastMessage | null;
  busyAction: string | null;
  notify: (title: string, subtitle?: string, type?: 'success' | 'info' | 'warning') => void;
  toggleLock: () => void;
  toggleEngine: (durationMin?: 5 | 10 | 15) => void;
  setEngineDuration: (min: 5 | 10 | 15) => void;
  toggleTrunk: () => void;
  setTrunkMaxAngle: (angle: number) => void;
  toggleDoor: (corner: keyof FourCorner<boolean>) => void;
  toggleHood: () => void;
  toggleMirrors: () => void;
  triggerFindCar: (withHorn: boolean) => void;
  setWindowLevel: (corner: keyof FourCorner<number> | 'all', percent: number) => void;
  setSunroofLevel: (percent: number) => void;
  setSunshadeLevel: (percent: number) => void;
  toggleWindowLock: () => void;
  toggleChildLock: () => void;
  setLightsMode: (mode: VehicleState['lightsMode']) => void;
  toggleHazardLights: () => void;
  setDriveMode: (mode: DriveMode) => void;
  updateClimate: (patch: Partial<ClimateState>) => void;
  adjustTemp: (zone: 'driver' | 'passenger', delta: number) => void;
  cycleSeatTemp: (
    target: 'heatDriver' | 'ventDriver' | 'heatPassenger' | 'ventPassenger' | 'steering'
  ) => void;
  activatePresetScene: (sceneId: string) => void;
  activateCustomScene: (scene: CustomScene) => void;
  addCustomScene: (scene: Omit<CustomScene, 'id'>) => void;
  deleteCustomScene: (id: string) => void;
  toggleSchedule: (id: string) => void;
  addSchedule: (schedule: Omit<DepartureSchedule, 'id'>) => void;
  deleteSchedule: (id: string) => void;
  saveParkingSpot: (spot: ParkingSpot) => void;
  addTripRecord: (trip: Omit<TripRecord, 'id'>) => void;
  completeMaintenance: (id: string) => void;
  addFuelLog: (log: Omit<FuelLog, 'id' | 'calculatedConsumption'>) => void;
  addExpense: (exp: Omit<ExpenseRecord, 'id'>) => void;
  deleteExpense: (id: string) => void;
  addSharedKey: (key: Omit<SharedKeyRecord, 'id' | 'createdAt' | 'shareCode' | 'active'>) => void;
  toggleSharedKey: (id: string) => void;
  deleteSharedKey: (id: string) => void;
  updateProfile: (patch: {
    nickname?: string;
    plateNumber?: string;
    vin?: string;
    variant?: EngineVariant;
    color?: CarColorKey;
    odometer?: number;
    insuranceExpiry?: string;
    inspectionExpiry?: string;
    fuelPercent?: number;
    geofenceRadiusKm?: number;
    sentinelMode?: boolean;
  }) => void;
  updateConnectivity: (patch: Partial<ConnectivityConfig>) => void;
  resetAllData: () => void;
  importStateJson: (jsonText: string) => boolean;
}

const VehicleContext = createContext<VehicleContextValue | null>(null);

export const VehicleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<VehicleState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ...DEFAULT_VEHICLE_STATE,
          ...parsed,
          climate: { ...DEFAULT_VEHICLE_STATE.climate, ...(parsed.climate || {}) },
          connectivity: { ...DEFAULT_VEHICLE_STATE.connectivity, ...(parsed.connectivity || {}) },
          parkingSpot: { ...DEFAULT_VEHICLE_STATE.parkingSpot, ...(parsed.parkingSpot || {}) },
          flashing: false,
          honking: false,
        };
      }
    } catch {
      // fallback to default
    }
    return DEFAULT_VEHICLE_STATE;
  });

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // 同步音效与震动配置
  useEffect(() => {
    feedback.soundEnabled = state.connectivity.soundEnabled;
    feedback.hapticEnabled = state.connectivity.hapticEnabled;
  }, [state.connectivity.soundEnabled, state.connectivity.hapticEnabled]);

  // 持久化存储到手机本地
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage quota exceeded (e.g. huge photo), ignore gracefully
    }
  }, [state]);

  const notify = useCallback(
    (title: string, subtitle?: string, type: 'success' | 'info' | 'warning' = 'success') => {
      const id = `${Date.now()}-${Math.random()}`;
      setToast({ id, title, subtitle, type });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const appendLog = useCallback(
    (
      prev: VehicleState,
      action: string,
      detail?: string,
      status: '成功' | '告警' | '执行中' = '成功'
    ) => {
      const now = new Date();
      const timeStr = now.toTimeString().slice(0, 8);
      const channel: VehicleState['logs'][number]['channel'] =
        prev.connectivity.mode === 'cloud_api' ? '自定义云端网关' : '本地仿真引擎';
      const nextLog: VehicleState['logs'][number] = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        time: timeStr,
        action,
        channel,
        status,
        detail,
      };
      return [nextLog, ...prev.logs].slice(0, 40);
    },
    []
  );

  // 如果用户开启了自定义云端网关模式，同步发送 Webhook/REST 请求（失败不阻塞本地体验并记录状态）
  const dispatchCloudCommand = useCallback(
    async (command: string, payload: Record<string, unknown>) => {
      if (state.connectivity.mode !== 'cloud_api' || !state.connectivity.cloudBaseUrl) return;
      try {
        await fetch(`${state.connectivity.cloudBaseUrl.replace(/\/$/, '')}/command`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(state.connectivity.cloudToken
              ? { Authorization: `Bearer ${state.connectivity.cloudToken}` }
              : {}),
          },
          body: JSON.stringify({
            vin: state.vin,
            command,
            payload,
            timestamp: Date.now(),
          }),
        });
      } catch {
        // 自定义网关未连通时保留仿真反馈并在日志可见
      }
    },
    [state.connectivity, state.vin]
  );

  // 实时物理状态仿真时钟（每秒更新发动机倒计时、水温爬升、发电机电压、座舱温度与 PM2.5 净化）
  useEffect(() => {
    const timer = setInterval(() => {
      setState((prev) => {
        let changed = false;
        const next = { ...prev, climate: { ...prev.climate } };

        if (prev.engineRunning) {
          changed = true;
          if (prev.engineRemainSec <= 1) {
            next.engineRunning = false;
            next.engineRemainSec = 0;
            next.rpm = 0;
            next.turboBoostBar = 0;
            next.batteryVoltage = 12.6;
          } else {
            next.engineRemainSec = prev.engineRemainSec - 1;
            // 怠速微幅波动 790 ~ 835 rpm，冷车高怠速 1150 rpm
            const targetIdle = prev.coolantTemp < 55 ? 1120 : 810;
            next.rpm = Math.round(targetIdle + (Math.random() * 26 - 13));
            next.turboBoostBar = Number((-0.6 + Math.random() * 0.05).toFixed(2));
            next.batteryVoltage = 14.2;
            if (prev.coolantTemp < 90) {
              next.coolantTemp = Number(Math.min(90, prev.coolantTemp + 0.45).toFixed(1));
            }
          }
        } else if (prev.coolantTemp > 32) {
          // 熄火后缓慢自然冷却
          next.coolantTemp = Number(Math.max(32, prev.coolantTemp - 0.05).toFixed(1));
          changed = true;
        }

        // 空调开启时，车内温度动态逼近设定温度
        if (prev.climate.power) {
          const target = prev.climate.frontDefrostMax
            ? 25
            : (prev.climate.driverTemp + prev.climate.passengerTemp) / 2;
          const diff = target - prev.climate.cabinTemp;
          if (Math.abs(diff) > 0.1) {
            const step = Math.sign(diff) * (0.08 + prev.climate.fanSpeed * 0.02);
            next.climate.cabinTemp = Number((prev.climate.cabinTemp + step).toFixed(1));
            changed = true;
          }
        }

        // CN95 座舱净化开启时，PM2.5 动态下降到 5~8 优等水平
        if (prev.climate.airPurifier && prev.climate.pm25Inside > 6) {
          next.climate.pm25Inside = Math.max(5, prev.climate.pm25Inside - 2);
          changed = true;
        }

        return changed ? next : prev;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const withBusy = useCallback((key: string, ms: number, fn: () => void) => {
    setBusyAction(key);
    setTimeout(() => {
      fn();
      setBusyAction(null);
    }, ms);
  }, []);

  const toggleLock = useCallback(() => {
    const nextLocked = !state.locked;
    // 检查是否有车门或后备箱未关严
    const anyDoorOpen =
      state.doors.fl || state.doors.fr || state.doors.rl || state.doors.rr || state.hoodOpen;
    if (nextLocked && anyDoorOpen) {
      feedback.vibrate([50, 40, 50]);
      notify('存在未关严的车门/机舱盖', '已为你自动关门并执行全车上锁', 'warning');
    }
    withBusy('lock', 260, () => {
      feedback.playLockChirp(nextLocked);
      dispatchCloudCommand(nextLocked ? 'LOCK' : 'UNLOCK', {});
      setState((prev) => ({
        ...prev,
        locked: nextLocked,
        mirrorsFolded: nextLocked ? true : false,
        doors: nextLocked ? { fl: false, fr: false, rl: false, rr: false } : prev.doors,
        hoodOpen: nextLocked ? false : prev.hoodOpen,
        trunkOpen: nextLocked ? false : prev.trunkOpen,
        logs: appendLog(
          prev,
          nextLocked ? '远程全车落锁' : '远程全车解锁',
          nextLocked ? '外后视镜已自动折叠 · 防盗设防激活' : '迎宾呼吸灯已点亮 · 外后视镜展开'
        ),
      }));
      notify(
        nextLocked ? '领克02 已全车上锁' : '领克02 已解锁',
        nextLocked ? '后视镜已折叠 · 北极之光伴你回家已就绪' : '北极之光迎宾灯语已唤醒'
      );
    });
  }, [state.locked, state.doors, state.hoodOpen, withBusy, notify, appendLog, dispatchCloudCommand]);

  const toggleEngine = useCallback(
    (durationMin?: 5 | 10 | 15) => {
      const starting = !state.engineRunning;
      const mins = durationMin || state.engineDurationMin;
      withBusy('engine', 420, () => {
        feedback.playEngineStart(starting);
        dispatchCloudCommand(starting ? 'ENGINE_START' : 'ENGINE_STOP', { durationMin: mins });
        setState((prev) => ({
          ...prev,
          locked: starting ? true : prev.locked, // 远程启动发动机自动保持落锁防盗
          engineRunning: starting,
          engineDurationMin: mins,
          engineRemainSec: starting ? mins * 60 : 0,
          rpm: starting ? 1150 : 0,
          batteryVoltage: starting ? 14.2 : 12.6,
          climate: starting ? { ...prev.climate, power: true } : prev.climate,
          logs: appendLog(
            prev,
            starting ? `远程启动 Drive-E ${prev.variant} 发动机` : '远程熄火关闭发动机',
            starting ? `定时运行 ${mins} 分钟 · 全车保持落锁防盗` : '发动机已安全停机'
          ),
        }));
        notify(
          starting ? `发动机已远程启动 (${mins}分钟)` : '发动机已远程熄火',
          starting ? '车门保持防盗锁止，空调已同步唤醒' : '动力系统已关闭'
        );
      });
    },
    [state.engineRunning, state.engineDurationMin, withBusy, notify, appendLog, dispatchCloudCommand]
  );

  const setEngineDuration = useCallback((min: 5 | 10 | 15) => {
    feedback.playTap();
    setState((prev) => ({
      ...prev,
      engineDurationMin: min,
      engineRemainSec: prev.engineRunning ? min * 60 : prev.engineRemainSec,
    }));
  }, []);

  const toggleTrunk = useCallback(() => {
    const opening = !state.trunkOpen;
    withBusy('trunk', 320, () => {
      feedback.playTap();
      dispatchCloudCommand(opening ? 'TRUNK_OPEN' : 'TRUNK_CLOSE', {
        maxAngle: state.trunkMaxAngle,
      });
      setState((prev) => ({
        ...prev,
        trunkOpen: opening,
        logs: appendLog(
          prev,
          opening ? '开启电动后备箱' : '关闭电动后备箱',
          opening ? `限高记忆开启角度 ${prev.trunkMaxAngle}%` : '尾门电吸锁止完成'
        ),
      }));
      notify(
        opening ? `后备箱已开启 (限高 ${state.trunkMaxAngle}%)` : '后备箱已锁止关闭',
        opening ? '请注意后方障碍物与地库限高' : undefined
      );
    });
  }, [state.trunkOpen, state.trunkMaxAngle, withBusy, notify, appendLog, dispatchCloudCommand]);

  const setTrunkMaxAngle = useCallback((angle: number) => {
    setState((prev) => ({ ...prev, trunkMaxAngle: angle }));
  }, []);

  const toggleDoor = useCallback(
    (corner: keyof FourCorner<boolean>) => {
      feedback.playTap();
      const names = { fl: '左前主驾门', fr: '右前副驾门', rl: '左后车门', rr: '右后车门' };
      setState((prev) => {
        const nextOpen = !prev.doors[corner];
        return {
          ...prev,
          locked: nextOpen ? false : prev.locked,
          doors: { ...prev.doors, [corner]: nextOpen },
          logs: appendLog(prev, `${names[corner]}${nextOpen ? '开启' : '关闭'}`),
        };
      });
    },
    [appendLog]
  );

  const toggleHood = useCallback(() => {
    feedback.playTap();
    setState((prev) => ({
      ...prev,
      hoodOpen: !prev.hoodOpen,
      logs: appendLog(prev, !prev.hoodOpen ? '前机舱盖解锁弹起' : '前机舱盖扣合'),
    }));
  }, [appendLog]);

  const toggleMirrors = useCallback(() => {
    feedback.playTap();
    setState((prev) => ({
      ...prev,
      mirrorsFolded: !prev.mirrorsFolded,
    }));
  }, []);

  const triggerFindCar = useCallback(
    (withHorn: boolean) => {
      feedback.playHornAndFlash(withHorn);
      dispatchCloudCommand('FIND_CAR', { withHorn });
      setState((prev) => ({
        ...prev,
        flashing: true,
        honking: withHorn,
        logs: appendLog(
          prev,
          withHorn ? '远程闪灯 + 鸣笛寻车' : '远程静音闪灯寻车',
          '北极之光日行灯与能量晶体尾灯高频闪烁中'
        ),
      }));
      notify(
        withHorn ? '正在闪灯并鸣笛寻车...' : '正在静音闪灯寻车...',
        '领克02 双闪灯已高亮闪烁 5 秒',
        'info'
      );
      setTimeout(() => {
        setState((prev) => ({ ...prev, flashing: false, honking: false }));
      }, 3600);
    },
    [notify, appendLog, dispatchCloudCommand]
  );

  const setWindowLevel = useCallback(
    (corner: keyof FourCorner<number> | 'all', percent: number) => {
      const clamped = Math.max(0, Math.min(100, percent));
      feedback.vibrate(10);
      setState((prev) => {
        const nextWindows =
          corner === 'all'
            ? { fl: clamped, fr: clamped, rl: clamped, rr: clamped }
            : { ...prev.windows, [corner]: clamped };
        return {
          ...prev,
          washMode: clamped > 0 ? false : prev.washMode,
          windows: nextWindows,
          logs:
            corner === 'all'
              ? appendLog(
                  prev,
                  clamped === 0
                    ? '一键升起全车四窗'
                    : clamped <= 20
                      ? `全车车窗透气留缝 (${clamped}%)`
                      : `调节全车车窗至 ${clamped}%`
                )
              : prev.logs,
        };
      });
    },
    [appendLog]
  );

  const setSunroofLevel = useCallback(
    (percent: number) => {
      const clamped = Math.max(0, Math.min(100, percent));
      feedback.vibrate(10);
      setState((prev) => ({
        ...prev,
        sunroof: clamped,
        sunshade: clamped > prev.sunshade ? clamped : prev.sunshade,
        logs:
          clamped === 0 || clamped === 15 || clamped === 100
            ? appendLog(
                prev,
                clamped === 0
                  ? '关闭全景天窗'
                  : clamped === 15
                    ? '全景天窗起翘透气 (15%)'
                    : '全景天窗完全开启'
              )
            : prev.logs,
      }));
    },
    [appendLog]
  );

  const setSunshadeLevel = useCallback((percent: number) => {
    const clamped = Math.max(0, Math.min(100, percent));
    setState((prev) => ({
      ...prev,
      sunshade: clamped,
      sunroof: clamped < prev.sunroof ? clamped : prev.sunroof,
    }));
  }, []);

  const toggleWindowLock = useCallback(() => {
    feedback.playTap();
    setState((prev) => ({ ...prev, windowLock: !prev.windowLock }));
  }, []);

  const toggleChildLock = useCallback(() => {
    feedback.playTap();
    setState((prev) => ({
      ...prev,
      childLock: !prev.childLock,
      logs: appendLog(prev, !prev.childLock ? '开启后排电子儿童安全锁' : '关闭后排电子儿童安全锁'),
    }));
    notify(!state.childLock ? '后排电子童锁已开启' : '后排电子童锁已解除');
  }, [state.childLock, appendLog, notify]);

  const setLightsMode = useCallback((mode: VehicleState['lightsMode']) => {
    feedback.playTap();
    setState((prev) => ({ ...prev, lightsMode: mode }));
  }, []);

  const toggleHazardLights = useCallback(() => {
    feedback.playTap();
    setState((prev) => ({ ...prev, hazardLights: !prev.hazardLights }));
  }, []);

  const setDriveMode = useCallback(
    (mode: DriveMode) => {
      feedback.playTap();
      const labels: Record<DriveMode, string> = {
        eco: 'ECO 经济节能模式',
        comfort: 'COMFORT 舒适日常模式',
        dynamic: 'DYNAMIC 运动钢炮模式',
        individual: 'INDIVIDUAL 个性化模式',
      };
      setState((prev) => ({
        ...prev,
        driveMode: mode,
        logs: appendLog(prev, `切换驾驶模式预设：${labels[mode]}`),
      }));
      notify(`已预设 ${labels[mode]}`, '下次点火行车时自动同步至领克车机');
    },
    [appendLog, notify]
  );

  const updateClimate = useCallback(
    (patch: Partial<ClimateState>) => {
      feedback.playTap();
      dispatchCloudCommand('CLIMATE_UPDATE', patch as Record<string, unknown>);
      setState((prev) => {
        const merged = { ...prev.climate, ...patch };
        if (merged.syncDualZone && patch.driverTemp !== undefined) {
          merged.passengerTemp = patch.driverTemp;
        }
        return {
          ...prev,
          climate: merged,
          logs:
            patch.power !== undefined
              ? appendLog(
                  prev,
                  patch.power ? `开启双温区空调 (${merged.driverTemp}°C)` : '关闭空调系统'
                )
              : prev.logs,
        };
      });
    },
    [appendLog, dispatchCloudCommand]
  );

  const adjustTemp = useCallback((zone: 'driver' | 'passenger', delta: number) => {
    feedback.playTap();
    setState((prev) => {
      const current = zone === 'driver' ? prev.climate.driverTemp : prev.climate.passengerTemp;
      const nextVal = Math.max(16.0, Math.min(32.0, Number((current + delta).toFixed(1))));
      const nextClimate = { ...prev.climate, power: true };
      if (zone === 'driver') {
        nextClimate.driverTemp = nextVal;
        if (prev.climate.syncDualZone) {
          nextClimate.passengerTemp = nextVal;
        }
      } else {
        nextClimate.passengerTemp = nextVal;
        if (prev.climate.syncDualZone) {
          nextClimate.syncDualZone = false;
        }
      }
      return { ...prev, climate: nextClimate };
    });
  }, []);

  const cycleSeatTemp = useCallback(
    (target: 'heatDriver' | 'ventDriver' | 'heatPassenger' | 'ventPassenger' | 'steering') => {
      feedback.playTap();
      setState((prev) => {
        const c = { ...prev.climate, power: true };
        const nextLevel = (val: 0 | 1 | 2 | 3): 0 | 1 | 2 | 3 => ((val + 1) % 4) as 0 | 1 | 2 | 3;
        if (target === 'heatDriver') {
          c.seatHeatDriver = nextLevel(c.seatHeatDriver);
          if (c.seatHeatDriver > 0) c.seatVentDriver = 0; // 加热与通风互斥保护
        } else if (target === 'ventDriver') {
          c.seatVentDriver = nextLevel(c.seatVentDriver);
          if (c.seatVentDriver > 0) c.seatHeatDriver = 0;
        } else if (target === 'heatPassenger') {
          c.seatHeatPassenger = nextLevel(c.seatHeatPassenger);
          if (c.seatHeatPassenger > 0) c.seatVentPassenger = 0;
        } else if (target === 'ventPassenger') {
          c.seatVentPassenger = nextLevel(c.seatVentPassenger);
          if (c.seatVentPassenger > 0) c.seatHeatPassenger = 0;
        } else if (target === 'steering') {
          c.steeringHeat = nextLevel(c.steeringHeat);
        }
        return { ...prev, climate: c };
      });
    },
    []
  );

  // 6大官方预设智能场景
  const activatePresetScene = useCallback(
    (sceneId: string) => {
      feedback.vibrate([25, 40, 35]);
      dispatchCloudCommand('ACTIVATE_SCENE', { sceneId });

      setState((prev) => {
        // 再次点击同一激活场景则退出场景
        if (prev.activeSceneId === sceneId) {
          return {
            ...prev,
            activeSceneId: null,
            washMode: false,
            logs: appendLog(prev, '退出智能场景模式'),
          };
        }

        const next: VehicleState = {
          ...prev,
          activeSceneId: sceneId,
          climate: { ...prev.climate },
        };

        if (sceneId === 'rapid_cool') {
          next.engineRunning = true;
          next.engineRemainSec = 10 * 60;
          next.locked = true;
          next.windows = { fl: 12, fr: 12, rl: 12, rr: 12 };
          next.sunroof = 15;
          next.sunshade = 0;
          next.climate = {
            ...next.climate,
            power: true,
            driverTemp: 16.5,
            passengerTemp: 16.5,
            syncDualZone: true,
            fanSpeed: 7,
            acCompressor: true,
            recirculation: false,
            seatVentDriver: 3,
            seatVentPassenger: 3,
            seatHeatDriver: 0,
            seatHeatPassenger: 0,
            airPurifier: true,
          };
          next.logs = appendLog(
            prev,
            '激活场景：极速降温',
            '四窗留缝排热 + 天窗起翘 + 强冷16.5°C 7档风 + 主副驾通风3档'
          );
        } else if (sceneId === 'warm_cabin') {
          next.engineRunning = true;
          next.engineRemainSec = 15 * 60;
          next.locked = true;
          next.windows = { fl: 0, fr: 0, rl: 0, rr: 0 };
          next.sunroof = 0;
          next.climate = {
            ...next.climate,
            power: true,
            driverTemp: 26.0,
            passengerTemp: 26.0,
            syncDualZone: true,
            fanSpeed: 5,
            airflowMode: 'feet',
            seatHeatDriver: 3,
            seatHeatPassenger: 2,
            seatVentDriver: 0,
            seatVentPassenger: 0,
            steeringHeat: 3,
            rearDefrost: true,
          };
          next.logs = appendLog(
            prev,
            '激活场景：冬日温暖座舱',
            '热车15分钟 + 暖风26°C吹脚 + 座椅与方向盘3档加热 + 后视镜除霜'
          );
        } else if (sceneId === 'defog_snow') {
          next.engineRunning = true;
          next.engineRemainSec = 10 * 60;
          next.windows = { fl: 0, fr: 0, rl: 0, rr: 0 };
          next.climate = {
            ...next.climate,
            power: true,
            driverTemp: 24.5,
            passengerTemp: 24.5,
            fanSpeed: 6,
            acCompressor: true,
            recirculation: false,
            airflowMode: 'defrost_feet',
            frontDefrostMax: true,
            rearDefrost: true,
            steeringHeat: 2,
          };
          next.logs = appendLog(
            prev,
            '激活场景：雨雪强力除雾',
            '前后风挡+外后视镜电加热除霜 + A/C外循环抽湿'
          );
        } else if (sceneId === 'car_wash') {
          next.washMode = true;
          next.locked = true;
          next.mirrorsFolded = true;
          next.doors = { fl: false, fr: false, rl: false, rr: false };
          next.trunkOpen = false;
          next.hoodOpen = false;
          next.windows = { fl: 0, fr: 0, rl: 0, rr: 0 };
          next.sunroof = 0;
          next.sunshade = 0;
          next.climate = {
            ...next.climate,
            recirculation: true,
          };
          next.logs = appendLog(
            prev,
            '激活场景：洗车模式',
            '四窗与天窗紧闭 + 折叠后视镜 + 空调强制内循环 + 防误触锁止'
          );
        } else if (sceneId === 'nap_mode') {
          next.locked = true;
          next.windows = { fl: 5, fr: 5, rl: 0, rr: 0 };
          next.sunroof = 0;
          next.sunshade = 0;
          next.lightsMode = 'off';
          next.climate = {
            ...next.climate,
            power: true,
            driverTemp: 23.5,
            passengerTemp: 23.5,
            fanSpeed: 2,
            recirculation: false,
            airPurifier: true,
          };
          next.logs = appendLog(
            prev,
            '激活场景：舒享小憩模式',
            '车门防打扰落锁 + 前窗5%微风换气 + 遮阳帘全关 + 23.5°C柔风'
          );
        } else if (sceneId === 'sentinel_guard') {
          next.sentinelMode = true;
          next.locked = true;
          next.mirrorsFolded = true;
          next.windows = { fl: 0, fr: 0, rl: 0, rr: 0 };
          next.sunroof = 0;
          next.logs = appendLog(
            prev,
            '激活场景：驻车哨兵 & 电子围栏守护',
            `四窗闭锁 + 震动异常监测开启 + ${prev.geofenceRadiusKm}km 越界提醒`
          );
        }

        return next;
      });

      const names: Record<string, string> = {
        rapid_cool: '极速降温模式已启动',
        warm_cabin: '冬日温暖座舱已启动',
        defog_snow: '雨雪强力除雾已启动',
        car_wash: '洗车保护模式已就绪',
        nap_mode: '舒享小憩模式已开启',
        sentinel_guard: '驻车守护哨兵已设防',
      };
      notify(
        state.activeSceneId === sceneId ? '已退出当前智能场景' : names[sceneId] || '场景已激活',
        '全车关联硬件已完成协同联动'
      );
    },
    [state.activeSceneId, appendLog, notify, dispatchCloudCommand]
  );

  const activateCustomScene = useCallback(
    (scene: CustomScene) => {
      feedback.vibrate([25, 35, 25]);
      setState((prev) => {
        const a = scene.actions;
        const win = a.windowPercent ?? 0;
        return {
          ...prev,
          activeSceneId: scene.id,
          locked: a.lockCar ?? prev.locked,
          engineRunning: a.startEngine ?? prev.engineRunning,
          engineRemainSec: a.startEngine ? 10 * 60 : prev.engineRemainSec,
          windows:
            a.windowPercent !== undefined
              ? { fl: win, fr: win, rl: win, rr: win }
              : prev.windows,
          sunroof: a.sunroofPercent ?? prev.sunroof,
          climate: {
            ...prev.climate,
            power: a.acPower ?? prev.climate.power,
            driverTemp: a.acTemp ?? prev.climate.driverTemp,
            passengerTemp: a.acTemp ?? prev.climate.passengerTemp,
            seatHeatDriver: a.seatHeatDriver ?? prev.climate.seatHeatDriver,
            seatVentDriver: a.seatVentDriver ?? prev.climate.seatVentDriver,
            airPurifier: a.purifier ?? prev.climate.airPurifier,
          },
          logs: appendLog(prev, `执行自定义场景：${scene.name}`, scene.description),
        };
      });
      notify(`已执行「${scene.name}」`, scene.description);
    },
    [appendLog, notify]
  );

  const addCustomScene = useCallback(
    (scene: Omit<CustomScene, 'id'>) => {
      feedback.playTap();
      setState((prev) => ({
        ...prev,
        customScenes: [...prev.customScenes, { ...scene, id: `cs-${Date.now()}` }],
      }));
      notify('自定义专属场景已创建', `现在可一键触发「${scene.name}」`);
    },
    [notify]
  );

  const deleteCustomScene = useCallback((id: string) => {
    feedback.playTap();
    setState((prev) => ({
      ...prev,
      customScenes: prev.customScenes.filter((s) => s.id !== id),
    }));
  }, []);

  const toggleSchedule = useCallback((id: string) => {
    feedback.playTap();
    setState((prev) => ({
      ...prev,
      schedules: prev.schedules.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
    }));
  }, []);

  const addSchedule = useCallback(
    (schedule: Omit<DepartureSchedule, 'id'>) => {
      feedback.playTap();
      setState((prev) => ({
        ...prev,
        schedules: [...prev.schedules, { ...schedule, id: `sch-${Date.now()}` }],
      }));
      notify('已添加预约出行备车计划', `${schedule.time} 将自动为你热车调温`);
    },
    [notify]
  );

  const deleteSchedule = useCallback((id: string) => {
    feedback.playTap();
    setState((prev) => ({
      ...prev,
      schedules: prev.schedules.filter((s) => s.id !== id),
    }));
  }, []);

  const saveParkingSpot = useCallback(
    (spot: ParkingSpot) => {
      feedback.playTap();
      setState((prev) => ({
        ...prev,
        parkingSpot: spot,
        logs: appendLog(
          prev,
          `记录停车位置：${spot.locationName}`,
          `${spot.floor}层 ${spot.zone} ${spot.spotNumber}`
        ),
      }));
      notify('停车位置已保存至手机本地', `${spot.locationName} · ${spot.floor} ${spot.spotNumber}`);
    },
    [appendLog, notify]
  );

  const addTripRecord = useCallback(
    (trip: Omit<TripRecord, 'id'>) => {
      feedback.playTap();
      setState((prev) => ({
        ...prev,
        odometer: Math.round(prev.odometer + trip.distanceKm),
        trips: [{ ...trip, id: `trip-${Date.now()}` }, ...prev.trips],
      }));
      notify('新行程记录已归档', `${trip.from} → ${trip.to} (${trip.distanceKm} km)`);
    },
    [notify]
  );

  const completeMaintenance = useCallback(
    (id: string) => {
      feedback.playTap();
      const today = new Date().toISOString().slice(0, 10);
      setState((prev) => {
        const target = prev.maintenance.find((m) => m.id === id);
        return {
          ...prev,
          oilLifePercent: id === 'm-oil' ? 100 : prev.oilLifePercent,
          maintenance: prev.maintenance.map((m) =>
            m.id === id ? { ...m, lastServiceKm: prev.odometer, lastServiceDate: today } : m
          ),
          expenses: target
            ? [
                {
                  id: `exp-${Date.now()}`,
                  date: today,
                  category: '保养维修',
                  title: `完成保养：${target.name}`,
                  amount: target.estimatedCost,
                  note: `保养时总里程 ${prev.odometer} km`,
                },
                ...prev.expenses,
              ]
            : prev.expenses,
          logs: appendLog(prev, `重置保养项目：${target?.name || ''}`, `当前里程 ${prev.odometer} km`),
        };
      });
      notify('保养记录已更新并同步至账本', '下次保养里程倒计时已自动重新计算');
    },
    [appendLog, notify]
  );

  const addFuelLog = useCallback(
    (log: Omit<FuelLog, 'id' | 'calculatedConsumption'>) => {
      feedback.playTap();
      setState((prev) => {
        let calculatedConsumption: number | undefined = undefined;
        const latestPrev = prev.fuelLogs[0];
        if (latestPrev && log.odometerKm > latestPrev.odometerKm) {
          const dist = log.odometerKm - latestPrev.odometerKm;
          if (dist > 10) {
            calculatedConsumption = Number(((log.liters / dist) * 100).toFixed(2));
          }
        }
        const newLog: FuelLog = {
          ...log,
          id: `fuel-${Date.now()}`,
          calculatedConsumption,
        };
        const newExpense: ExpenseRecord = {
          id: `exp-${Date.now()}`,
          date: log.date,
          category: '加油',
          title: `${log.fuelGrade} 汽油加油 (${log.liters.toFixed(1)}L)`,
          amount: log.totalCost,
          note: `单价 ${log.pricePerLiter}元/L · 里程 ${log.odometerKm}km`,
        };
        return {
          ...prev,
          odometer: Math.max(prev.odometer, log.odometerKm),
          fuelPercent: log.isFullTank
            ? 100
            : Math.min(100, Math.round(prev.fuelPercent + (log.liters / prev.fuelTankLiters) * 100)),
          fuelLogs: [newLog, ...prev.fuelLogs],
          expenses: [newExpense, ...prev.expenses],
        };
      });
      notify('加油记录已保存并同步至养车账本', '已自动为你测算区间百公里真实油耗');
    },
    [notify]
  );

  const addExpense = useCallback(
    (exp: Omit<ExpenseRecord, 'id'>) => {
      feedback.playTap();
      setState((prev) => ({
        ...prev,
        expenses: [{ ...exp, id: `exp-${Date.now()}` }, ...prev.expenses],
      }));
      notify('养车账单已记入', `${exp.category} · ¥${exp.amount}`);
    },
    [notify]
  );

  const deleteExpense = useCallback((id: string) => {
    feedback.playTap();
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
  }, []);

  const addSharedKey = useCallback(
    (key: Omit<SharedKeyRecord, 'id' | 'createdAt' | 'shareCode' | 'active'>) => {
      feedback.playTap();
      const randomCode = `LYNK-02-${Math.floor(1000 + Math.random() * 9000)}`;
      setState((prev) => ({
        ...prev,
        sharedKeys: [
          {
            ...key,
            id: `key-${Date.now()}`,
            createdAt: new Date().toISOString().slice(0, 10),
            shareCode: randomCode,
            active: true,
          },
          ...prev.sharedKeys,
        ],
        logs: appendLog(prev, `发放数字钥匙权限给：${key.recipientName}`, `授权码 ${randomCode}`),
      }));
      notify('数字蓝牙钥匙授权已生成', `授权码：${randomCode}`);
    },
    [appendLog, notify]
  );

  const toggleSharedKey = useCallback((id: string) => {
    feedback.playTap();
    setState((prev) => ({
      ...prev,
      sharedKeys: prev.sharedKeys.map((k) => (k.id === id ? { ...k, active: !k.active } : k)),
    }));
  }, []);

  const deleteSharedKey = useCallback((id: string) => {
    feedback.playTap();
    setState((prev) => ({
      ...prev,
      sharedKeys: prev.sharedKeys.filter((k) => k.id !== id),
    }));
  }, []);

  const updateProfile = useCallback(
    (patch: Parameters<VehicleContextValue['updateProfile']>[0]) => {
      feedback.playTap();
      setState((prev) => ({ ...prev, ...patch }));
      notify('爱车档案设置已保存');
    },
    [notify]
  );

  const updateConnectivity = useCallback(
    (patch: Partial<ConnectivityConfig>) => {
      feedback.playTap();
      setState((prev) => ({
        ...prev,
        connectivity: { ...prev.connectivity, ...patch },
      }));
    },
    []
  );

  const resetAllData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(DEFAULT_VEHICLE_STATE);
    notify('已恢复领克02初始默认数据', undefined, 'info');
  }, [notify]);

  const importStateJson = useCallback(
    (jsonText: string) => {
      try {
        const parsed = JSON.parse(jsonText);
        if (parsed && typeof parsed === 'object' && parsed.plateNumber) {
          setState({ ...DEFAULT_VEHICLE_STATE, ...parsed });
          notify('备份数据导入成功');
          return true;
        }
      } catch {
        // invalid json
      }
      notify('导入失败：备份格式不正确', undefined, 'warning');
      return false;
    },
    [notify]
  );

  return (
    <VehicleContext.Provider
      value={{
        state,
        toast,
        busyAction,
        notify,
        toggleLock,
        toggleEngine,
        setEngineDuration,
        toggleTrunk,
        setTrunkMaxAngle,
        toggleDoor,
        toggleHood,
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
        updateClimate,
        adjustTemp,
        cycleSeatTemp,
        activatePresetScene,
        activateCustomScene,
        addCustomScene,
        deleteCustomScene,
        toggleSchedule,
        addSchedule,
        deleteSchedule,
        saveParkingSpot,
        addTripRecord,
        completeMaintenance,
        addFuelLog,
        addExpense,
        deleteExpense,
        addSharedKey,
        toggleSharedKey,
        deleteSharedKey,
        updateProfile,
        updateConnectivity,
        resetAllData,
        importStateJson,
      }}
    >
      {children}
    </VehicleContext.Provider>
  );
};

export const useVehicle = (): VehicleContextValue => {
  const ctx = useContext(VehicleContext);
  if (!ctx) throw new Error('useVehicle must be used inside VehicleProvider');
  return ctx;
};
