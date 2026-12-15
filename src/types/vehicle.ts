export type CarColorKey = 'blue' | 'purple' | 'grey' | 'white' | 'black';

export type EngineVariant = '2.0TD' | '1.5TD';

export type DriveMode = 'eco' | 'comfort' | 'dynamic' | 'individual';

export type AirflowMode = 'face' | 'face_feet' | 'feet' | 'defrost_feet';

export type LightsMode = 'off' | 'auto' | 'parking' | 'lowBeam';

export interface FourCorner<T> {
  fl: T; // 左前
  fr: T; // 右前
  rl: T; // 左后
  rr: T; // 右后
}

export interface TireStatus {
  pressure: number; // bar
  temp: number; // °C
}

export interface ClimateState {
  power: boolean;
  driverTemp: number;
  passengerTemp: number;
  syncDualZone: boolean;
  fanSpeed: number; // 1 - 7
  autoMode: boolean;
  acCompressor: boolean;
  recirculation: boolean;
  airflowMode: AirflowMode;
  frontDefrostMax: boolean;
  rearDefrost: boolean;
  seatHeatDriver: 0 | 1 | 2 | 3;
  seatVentDriver: 0 | 1 | 2 | 3;
  seatHeatPassenger: 0 | 1 | 2 | 3;
  seatVentPassenger: 0 | 1 | 2 | 3;
  steeringHeat: 0 | 1 | 2 | 3;
  airPurifier: boolean;
  anionGenerator: boolean;
  cabinTemp: number;
  outsideTemp: number;
  pm25Inside: number;
}

export interface DepartureSchedule {
  id: string;
  label: string;
  time: string; // HH:mm
  days: string[]; // ['一','二','三','四','五']
  enabled: boolean;
  targetTemp: number;
  seatHeatLevel: 0 | 1 | 2 | 3;
  prestartEngine: boolean;
}

export interface CustomScene {
  id: string;
  name: string;
  description: string;
  icon: string;
  actions: {
    lockCar?: boolean;
    startEngine?: boolean;
    windowPercent?: number;
    sunroofPercent?: number;
    acPower?: boolean;
    acTemp?: number;
    seatHeatDriver?: 0 | 1 | 2 | 3;
    seatVentDriver?: 0 | 1 | 2 | 3;
    purifier?: boolean;
  };
}

export interface ParkingSpot {
  savedAt: string;
  locationName: string;
  floor: string;
  zone: string;
  spotNumber: string;
  note: string;
  lat: number | null;
  lng: number | null;
  hourlyRate: number;
  freeMinutes: number;
  photoDataUrl: string | null;
}

export interface TripRecord {
  id: string;
  date: string;
  startTime: string;
  from: string;
  to: string;
  distanceKm: number;
  durationMin: number;
  avgSpeedKmh: number;
  fuelUsedL: number;
  avgConsumption: number; // L/100km
  score: number; // 0-100
  rapidAccelCount: number;
  hardBrakeCount: number;
}

export interface MaintenanceItem {
  id: string;
  name: string;
  specNote: string;
  intervalKm: number;
  intervalMonths: number;
  lastServiceKm: number;
  lastServiceDate: string;
  estimatedCost: number;
}

export interface FuelLog {
  id: string;
  date: string;
  odometerKm: number;
  fuelGrade: '95#' | '98#';
  pricePerLiter: number;
  totalCost: number;
  liters: number;
  isFullTank: boolean;
  calculatedConsumption?: number; // L/100km
}

export type ExpenseCategory =
  | '加油'
  | '保养维修'
  | '停车高速'
  | '洗车美容'
  | '保险车船'
  | '改装配件'
  | '其他';

export interface ExpenseRecord {
  id: string;
  date: string;
  category: ExpenseCategory;
  title: string;
  amount: number;
  note?: string;
}

export interface SharedKeyRecord {
  id: string;
  recipientName: string;
  roleLabel: string;
  createdAt: string;
  expiresAt: string;
  permissions: ('unlock' | 'drive' | 'trunk_only' | 'climate')[];
  speedLimitKmh: number | null;
  shareCode: string;
  active: boolean;
}

export interface ConnectivityConfig {
  mode: 'simulation' | 'cloud_api';
  cloudBaseUrl: string;
  cloudToken: string;
  bleAutoReconnect: boolean;
  soundEnabled: boolean;
  hapticEnabled: boolean;
  proximityUnlock: boolean;
  walkAwayLock: boolean;
}

export interface CommandLog {
  id: string;
  time: string;
  action: string;
  channel: '本地仿真引擎' | '自定义云端网关' | '蓝牙OBD/钥匙';
  status: '成功' | '告警' | '执行中';
  detail?: string;
}

export interface VehicleState {
  // 车辆档案
  nickname: string;
  plateNumber: string;
  vin: string;
  variant: EngineVariant;
  color: CarColorKey;
  odometer: number;
  insuranceExpiry: string;
  inspectionExpiry: string;

  // 动力与燃油
  fuelPercent: number;
  fuelTankLiters: number;
  engineRunning: boolean;
  engineRemainSec: number;
  engineDurationMin: 5 | 10 | 15;
  rpm: number;
  turboBoostBar: number;
  coolantTemp: number;
  batteryVoltage: number;
  oilLifePercent: number;
  washerFluidPercent: number;
  driveMode: DriveMode;

  // 门锁与车窗天窗
  locked: boolean;
  mirrorsFolded: boolean;
  doors: FourCorner<boolean>;
  hoodOpen: boolean;
  trunkOpen: boolean;
  trunkMaxAngle: number;
  windows: FourCorner<number>;
  windowLock: boolean;
  childLock: boolean;
  sunroof: number;
  sunshade: number;

  // 灯光与寻车
  lightsMode: LightsMode;
  hazardLights: boolean;
  flashing: boolean;
  honking: boolean;
  welcomeLight: boolean;

  // 空调座舱
  climate: ClimateState;
  schedules: DepartureSchedule[];

  // 胎压与安全守护
  tires: FourCorner<TireStatus>;
  activeSceneId: string | null;
  washMode: boolean;
  sentinelMode: boolean;
  geofenceRadiusKm: number;
  distanceFromHomeKm: number;
  customScenes: CustomScene[];

  // 车主实用工具数据
  parkingSpot: ParkingSpot;
  trips: TripRecord[];
  maintenance: MaintenanceItem[];
  fuelLogs: FuelLog[];
  expenses: ExpenseRecord[];
  sharedKeys: SharedKeyRecord[];
  connectivity: ConnectivityConfig;
  logs: CommandLog[];
}

export const CAR_COLOR_THEMES: Record<
  CarColorKey,
  {
    name: string;
    subtitle: string;
    bodyPrimary: string;
    bodySecondary: string;
    roofColor: string;
    accentColor: string;
    badgeBg: string;
  }
> = {
  blue: {
    name: '耀蓝 · 能量撞色',
    subtitle: '领克02 经典主打蓝橙撞色',
    bodyPrimary: '#1e40af',
    bodySecondary: '#3b82f6',
    roofColor: '#0f172a',
    accentColor: '#f97316',
    badgeBg: 'from-blue-600 to-orange-500',
  },
  purple: {
    name: '能量紫 · 都市暗夜',
    subtitle: '新款领克02 灵魂潮酷紫',
    bodyPrimary: '#6b21a8',
    bodySecondary: '#a855f7',
    roofColor: '#090d16',
    accentColor: '#c084fc',
    badgeBg: 'from-purple-600 to-fuchsia-500',
  },
  grey: {
    name: '暗夜灰 · 橙锋版',
    subtitle: 'CMA 运动跨界灰橙撞色',
    bodyPrimary: '#334155',
    bodySecondary: '#64748b',
    roofColor: '#0f172a',
    accentColor: '#fb923c',
    badgeBg: 'from-slate-600 to-orange-500',
  },
  white: {
    name: '珍珠白 · 悬浮黑顶',
    subtitle: '经典黑白对立美学配色',
    bodyPrimary: '#cbd5e1',
    bodySecondary: '#f8fafc',
    roofColor: '#0f172a',
    accentColor: '#38bdf8',
    badgeBg: 'from-slate-200 to-slate-500',
  },
  black: {
    name: '曜石黑 · 黑武士',
    subtitle: '全黑运动套件暗金卡钳',
    bodyPrimary: '#0f172a',
    bodySecondary: '#1e293b',
    roofColor: '#020617',
    accentColor: '#f59e0b',
    badgeBg: 'from-zinc-800 to-amber-600',
  },
};
