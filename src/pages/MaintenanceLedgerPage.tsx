import React, { useState } from 'react';
import { useVehicle } from '../context/VehicleContext';
import { ExpenseCategory } from '../types/vehicle';
import {
  Wrench,
  Fuel,
  Wallet,
  CheckCircle2,
  Plus,
  Trash2,
  CalendarClock,
  AlertCircle,
} from 'lucide-react';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  '加油',
  '保养维修',
  '停车高速',
  '洗车美容',
  '保险车船',
  '改装配件',
  '其他',
];

export const MaintenanceLedgerPage: React.FC = () => {
  const { state, completeMaintenance, addFuelLog, addExpense, deleteExpense } = useVehicle();

  const [subTab, setSubTab] = useState<'maint' | 'fuel' | 'ledger'>('maint');

  // 加油表单状态
  const [fuelCost, setFuelCost] = useState('315');
  const [fuelPrice, setFuelPrice] = useState('7.96');
  const [fuelGrade, setFuelGrade] = useState<'95#' | '98#'>('95#');
  const [fuelOdo, setFuelOdo] = useState(String(state.odometer + 420));
  const [isFullTank, setIsFullTank] = useState(true);

  // 账本新增表单状态
  const [showAddExp, setShowAddExp] = useState(false);
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('洗车美容');
  const [expTitle, setExpTitle] = useState('自助精洗打蜡');
  const [expAmount, setExpAmount] = useState('58');
  const [expNote, setExpNote] = useState('');

  const computedLiters =
    Number(fuelPrice) > 0 ? Number((Number(fuelCost) / Number(fuelPrice)).toFixed(2)) : 0;

  const handleSaveFuel = () => {
    const cost = Number(fuelCost);
    const price = Number(fuelPrice);
    const odo = Number(fuelOdo);
    if (!cost || !price || !odo) return;

    addFuelLog({
      date: new Date().toISOString().slice(0, 10),
      odometerKm: odo,
      fuelGrade,
      pricePerLiter: price,
      totalCost: cost,
      liters: computedLiters,
      isFullTank,
    });
    setFuelOdo(String(odo + 450));
  };

  const handleSaveExpense = () => {
    const amt = Number(expAmount);
    if (!expTitle.trim() || !amt) return;
    addExpense({
      date: new Date().toISOString().slice(0, 10),
      category: expCategory,
      title: expTitle.trim(),
      amount: amt,
      note: expNote.trim() || undefined,
    });
    setShowAddExp(false);
    setExpNote('');
  };

  // 统计总花费与分类占比
  const totalSpent = state.expenses.reduce((sum, e) => sum + e.amount, 0);
  const categoryTotals = EXPENSE_CATEGORIES.map((cat) => {
    const sum = state.expenses
      .filter((e) => e.category === cat)
      .reduce((acc, item) => acc + item.amount, 0);
    return { cat, sum, pct: totalSpent > 0 ? Math.round((sum / totalSpent) * 100) : 0 };
  }).filter((x) => x.sum > 0);

  // 保险与年检剩余天数
  const daysUntil = (dateStr: string) => {
    const diff = new Date(dateStr).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 3600 * 24)));
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="pt-1">
        <h1 className="text-lg font-bold text-white">领克02 养车管家与费用账本</h1>
        <p className="text-xs text-slate-400 mt-0.5">
          {state.variant} 原厂保养周期倒计时 · 95# 实测油耗计算器 · 养车花销统计
        </p>
      </div>

      {/* 顶部三合一子模块切换器 */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-900 border border-slate-800">
        <button
          onClick={() => setSubTab('maint')}
          className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            subTab === 'maint' ? 'bg-orange-500 text-white shadow' : 'text-slate-400'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          <span>保养倒计时</span>
        </button>
        <button
          onClick={() => setSubTab('fuel')}
          className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            subTab === 'fuel' ? 'bg-orange-500 text-white shadow' : 'text-slate-400'
          }`}
        >
          <Fuel className="w-3.5 h-3.5" />
          <span>加油测油耗</span>
        </button>
        <button
          onClick={() => setSubTab('ledger')}
          className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            subTab === 'ledger' ? 'bg-orange-500 text-white shadow' : 'text-slate-400'
          }`}
        >
          <Wallet className="w-3.5 h-3.5" />
          <span>养车账本</span>
        </button>
      </div>

      {/* 保险与年检提醒横幅 */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-slate-900/85 border border-slate-800 p-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-400">车险到期倒计时</div>
            <div className="text-xs text-slate-300 mt-0.5">{state.insuranceExpiry}</div>
          </div>
          <div className="text-right">
            <span className="text-base font-black text-emerald-400">
              {daysUntil(state.insuranceExpiry)}
            </span>
            <span className="text-[11px] text-slate-400"> 天</span>
          </div>
        </div>
        <div className="rounded-2xl bg-slate-900/85 border border-slate-800 p-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-400">年检到期倒计时</div>
            <div className="text-xs text-slate-300 mt-0.5">{state.inspectionExpiry}</div>
          </div>
          <div className="text-right">
            <span className="text-base font-black text-sky-400">
              {daysUntil(state.inspectionExpiry)}
            </span>
            <span className="text-[11px] text-slate-400"> 天</span>
          </div>
        </div>
      </div>

      {/* 子页 1：领克02 2.0TD 专属原厂保养倒计时 */}
      {subTab === 'maint' && (
        <div className="space-y-3">
          <div className="px-3.5 py-2.5 rounded-2xl bg-orange-500/10 border border-orange-500/25 flex items-center justify-between text-xs">
            <span className="text-orange-200 flex items-center gap-1.5">
              <CalendarClock className="w-4 h-4 text-orange-400" />
              当前总里程：<strong>{state.odometer.toLocaleString()} km</strong>
            </span>
            <span className="text-slate-400">领克官方标准：10,000km / 12个月</span>
          </div>

          {state.maintenance.map((item) => {
            const usedKm = Math.max(0, state.odometer - item.lastServiceKm);
            const remainKm = item.intervalKm - usedKm;
            const pctLeft = Math.max(0, Math.min(100, Math.round((remainKm / item.intervalKm) * 100)));
            const isUrgent = remainKm <= 1200;

            return (
              <div
                key={item.id}
                className="rounded-3xl bg-slate-900/85 border border-slate-800/90 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-white">{item.name}</h3>
                      {isUrgent && (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/40">
                          <AlertCircle className="w-3 h-3" />
                          临近保养
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">{item.specNote}</p>
                  </div>

                  <button
                    onClick={() => completeMaintenance(item.id)}
                    className="shrink-0 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-emerald-600/30 border border-slate-700 text-xs font-medium text-emerald-300 flex items-center gap-1 active:scale-95 transition"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>已保养重置</span>
                  </button>
                </div>

                <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      pctLeft <= 15
                        ? 'bg-rose-500'
                        : pctLeft <= 35
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                    }`}
                    style={{ width: `${pctLeft}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>
                    上次保养：{item.lastServiceKm.toLocaleString()} km ({item.lastServiceDate})
                  </span>
                  <span className={remainKm <= 1000 ? 'text-rose-400 font-bold' : 'text-slate-200'}>
                    {remainKm > 0 ? `剩余 ${remainKm.toLocaleString()} km` : `已超期 ${Math.abs(remainKm)} km`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 子页 2：加油记录与实测百公里油耗计算器 */}
      {subTab === 'fuel' && (
        <div className="space-y-4">
          <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-4 space-y-3">
            <h2 className="text-sm font-bold text-white">记一笔加油（自动测算真实百公里油耗）</h2>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-400">加油总金额 (元)</label>
                <input
                  type="number"
                  value={fuelCost}
                  onChange={(e) => setFuelCost(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-bold text-orange-400"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">当日单价 (元/升)</label>
                <input
                  type="number"
                  step="0.01"
                  value={fuelPrice}
                  onChange={(e) => setFuelPrice(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-bold text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-400">当前仪表总里程 (km)</label>
                <input
                  type="number"
                  value={fuelOdo}
                  onChange={(e) => setFuelOdo(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">燃油标号（领克推荐 95#）</label>
                <div className="grid grid-cols-2 gap-1.5 mt-1">
                  {(['95#', '98#'] as const).map((g) => (
                    <button
                      key={g}
                      onClick={() => setFuelGrade(g)}
                      className={`py-2 rounded-xl text-xs font-bold border ${
                        fuelGrade === g
                          ? 'bg-orange-500 border-orange-400 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {g} 汽油
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/70 border border-slate-800 text-xs">
              <span className="text-slate-300">
                自动折算加油量：<strong className="text-sky-400">{computedLiters} L</strong> / 50L油箱
              </span>
              <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFullTank}
                  onChange={(e) => setIsFullTank(e.target.checked)}
                />
                <span>本次加满跳枪</span>
              </label>
            </div>

            <button
              onClick={handleSaveFuel}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs font-bold active:scale-[0.99] transition"
            >
              保存加油记录并同步油表与账本
            </button>
          </div>

          <div className="space-y-2.5">
            {state.fuelLogs.map((log) => (
              <div
                key={log.id}
                className="p-3.5 rounded-2xl bg-slate-900/85 border border-slate-800/90 flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">¥ {log.totalCost}</span>
                    <span className="px-2 py-0.5 rounded bg-orange-500/15 text-orange-300 text-[10px] font-bold">
                      {log.fuelGrade} · {log.liters.toFixed(2)}L
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    {log.date} · 单价 {log.pricePerLiter}元/L · 里程 {log.odometerKm}km
                  </div>
                </div>
                {log.calculatedConsumption && (
                  <div className="text-right">
                    <div className="text-sm font-black text-emerald-400">
                      {log.calculatedConsumption} L
                    </div>
                    <div className="text-[10px] text-slate-500">实测百公里</div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 子页 3：养车总账本与分类占比 */}
      {subTab === 'ledger' && (
        <div className="space-y-4">
          <div className="rounded-3xl bg-gradient-to-br from-slate-900 to-[#0B0F1A] border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-400">累计记录养车总支出</div>
                <div className="text-2xl font-black text-white mt-0.5">
                  ¥ {totalSpent.toLocaleString()}
                </div>
              </div>
              <button
                onClick={() => setShowAddExp((v) => !v)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-orange-500 text-white text-xs font-bold active:scale-95 transition"
              >
                <Plus className="w-4 h-4" />
                <span>记一笔开销</span>
              </button>
            </div>

            {/* 分类占比进度条 */}
            <div className="space-y-2 pt-2 border-t border-slate-800/80">
              {categoryTotals.map((item) => (
                <div key={item.cat} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">{item.cat}</span>
                    <span className="text-slate-400">
                      ¥{item.sum} ({item.pct}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-orange-500 to-sky-400 rounded-full"
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {showAddExp && (
            <div className="p-4 rounded-3xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {EXPENSE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setExpCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg text-xs border ${
                      expCategory === cat
                        ? 'bg-orange-500 border-orange-400 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-slate-400">项目说明</label>
                  <input
                    type="text"
                    value={expTitle}
                    onChange={(e) => setExpTitle(e.target.value)}
                    className="mt-1 w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400">金额 (元)</label>
                  <input
                    type="number"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    className="mt-1 w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
              </div>
              <input
                type="text"
                value={expNote}
                onChange={(e) => setExpNote(e.target.value)}
                placeholder="可选备注（如门店名称、公里数）"
                className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              />
              <button
                onClick={handleSaveExpense}
                className="w-full py-2 rounded-xl bg-orange-500 text-white text-xs font-bold"
              >
                保存账单
              </button>
            </div>
          )}

          <div className="space-y-2">
            {state.expenses.map((exp) => (
              <div
                key={exp.id}
                className="p-3.5 rounded-2xl bg-slate-900/85 border border-slate-800/80 flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-orange-300 font-medium">
                      {exp.category}
                    </span>
                    <span className="text-xs font-bold text-white">{exp.title}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    {exp.date} {exp.note ? `· ${exp.note}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-black text-white">¥{exp.amount}</span>
                  <button
                    onClick={() => deleteExpense(exp.id)}
                    className="p-1 text-slate-500 hover:text-rose-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
