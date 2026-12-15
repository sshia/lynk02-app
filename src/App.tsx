import React, { useState } from 'react';
import { VehicleProvider, useVehicle } from './context/VehicleContext';
import { ControlCenterPage } from './pages/ControlCenterPage';
import { ClimateCabinPage } from './pages/ClimateCabinPage';
import { SmartScenesPage } from './pages/SmartScenesPage';
import { TripsAndParkingPage } from './pages/TripsAndParkingPage';
import { MaintenanceLedgerPage } from './pages/MaintenanceLedgerPage';
import { HealthObdSettingsPage } from './pages/HealthObdSettingsPage';
import {
  CarFront,
  ThermometerSnowflake,
  Sparkles,
  MapPin,
  Wrench,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Info,
} from 'lucide-react';

const NAV_TABS = [
  { id: 'control', label: '车控', icon: CarFront },
  { id: 'climate', label: '空调', icon: ThermometerSnowflake },
  { id: 'scenes', label: '场景', icon: Sparkles },
  { id: 'trips', label: '寻车行程', icon: MapPin },
  { id: 'maint', label: '养车账本', icon: Wrench },
  { id: 'health', label: '体检设置', icon: ShieldCheck },
] as const;

type TabId = (typeof NAV_TABS)[number]['id'];

const MainShell: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('control');
  const { toast, state } = useVehicle();

  return (
    <div className="min-h-screen bg-[#070A10] text-slate-100 flex flex-col items-center">
      {/* 手机屏幕最佳自适应容器（安卓手机上自动100%铺满，电脑浏览器预览呈现精致手机机身） */}
      <div className="relative w-full max-w-md min-h-screen bg-[#070A10] flex flex-col">
        {/* 顶部全局动态通知胶囊 (Toast) */}
        {toast && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-sm px-4 py-3 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-slate-700/90 shadow-2xl flex items-start gap-2.5 transition-all">
            {toast.type === 'warning' ? (
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            ) : toast.type === 'info' ? (
              <Info className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            )}
            <div className="text-left">
              <div className="text-xs font-bold text-white">{toast.title}</div>
              {toast.subtitle && (
                <div className="text-[11px] text-slate-400 mt-0.5">{toast.subtitle}</div>
              )}
            </div>
          </div>
        )}

        {/* 顶部 LYNK & CO 品牌暗夜流光状态条 */}
        <header className="pt-safe px-4 pb-2 sticky top-0 z-30 bg-[#070A10]/85 backdrop-blur-md border-b border-slate-900/90 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black tracking-[0.22em] text-white">LYNK &amp; CO</span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-orange-500 text-white">
              02
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            {state.engineRunning && (
              <span className="px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-400 border border-orange-500/40 animate-pulse">
                发动机运行中
              </span>
            )}
            {state.washMode && (
              <span className="px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/40">
                洗车保护
              </span>
            )}
            <span className="text-slate-500 font-mono">{state.variant}</span>
          </div>
        </header>

        {/* 主页面内容区 */}
        <main className="flex-1 px-4 pt-2 pb-24 overflow-x-hidden">
          {activeTab === 'control' && (
            <ControlCenterPage onNavigateTab={(t) => setActiveTab(t as TabId)} />
          )}
          {activeTab === 'climate' && <ClimateCabinPage />}
          {activeTab === 'scenes' && <SmartScenesPage />}
          {activeTab === 'trips' && <TripsAndParkingPage />}
          {activeTab === 'maint' && <MaintenanceLedgerPage />}
          {activeTab === 'health' && <HealthObdSettingsPage />}
        </main>

        {/* 底部固定 6 栏车载毛玻璃导航坞 */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-40 bg-[#0B0F19]/95 backdrop-blur-xl border-t border-slate-800/90 pb-safe">
          <div className="grid grid-cols-6 px-1.5 pt-2 pb-1">
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-col items-center justify-center py-1 rounded-xl transition-all active:scale-90 ${
                    active ? 'text-orange-400' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <div
                    className={`p-1.5 rounded-xl transition-all ${
                      active ? 'bg-orange-500/15 shadow-sm shadow-orange-500/20' : ''
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-semibold mt-0.5">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
};

export const App: React.FC = () => (
  <VehicleProvider>
    <MainShell />
  </VehicleProvider>
);

export default App;
