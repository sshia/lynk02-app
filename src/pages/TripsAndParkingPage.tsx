import React, { useState, useRef } from 'react';
import { useVehicle } from '../context/VehicleContext';
import {
  MapPin,
  Navigation,
  Camera,
  Clock,
  Compass,
  Plus,
  TrendingDown,
  Award,
  LocateFixed,
  Trash2,
  Route,
} from 'lucide-react';

export const TripsAndParkingPage: React.FC = () => {
  const { state, saveParkingSpot, addTripRecord, triggerFindCar, notify } = useVehicle();
  const { parkingSpot } = state;

  const [editingSpot, setEditingSpot] = useState(false);
  const [locName, setLocName] = useState(parkingSpot.locationName);
  const [floor, setFloor] = useState(parkingSpot.floor);
  const [zone, setZone] = useState(parkingSpot.zone);
  const [spotNum, setSpotNum] = useState(parkingSpot.spotNumber);
  const [note, setNote] = useState(parkingSpot.note);
  const [hourlyRate, setHourlyRate] = useState(parkingSpot.hourlyRate);
  const [lat, setLat] = useState<number | null>(parkingSpot.lat);
  const [lng, setLng] = useState<number | null>(parkingSpot.lng);
  const [photoUrl, setPhotoUrl] = useState<string | null>(parkingSpot.photoDataUrl);
  const [locatingGps, setLocatingGps] = useState(false);

  // 新增行程表单
  const [showAddTrip, setShowAddTrip] = useState(false);
  const [tripFrom, setTripFrom] = useState('公司地库');
  const [tripTo, setTripTo] = useState('温馨的家');
  const [tripDist, setTripDist] = useState('18.5');
  const [tripMin, setTripMin] = useState('32');
  const [tripCons, setTripCons] = useState('7.4');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // 计算已停时长与预估停车费
  const parkedMs = Math.max(0, Date.now() - new Date(parkingSpot.savedAt).getTime());
  const parkedTotalMin = Math.floor(parkedMs / 60000);
  const parkedHours = Math.floor(parkedTotalMin / 60);
  const parkedMins = parkedTotalMin % 60;
  const billableMin = Math.max(0, parkedTotalMin - (parkingSpot.freeMinutes || 30));
  const estimatedFee =
    billableMin === 0 ? 0 : Math.ceil(billableMin / 60) * (parkingSpot.hourlyRate || 0);

  // 获取手机真实 GPS 经纬度
  const handleFetchRealGps = () => {
    if (!('geolocation' in navigator)) {
      notify('当前设备不支持 GPS 定位接口', undefined, 'warning');
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Number(pos.coords.latitude.toFixed(6)));
        setLng(Number(pos.coords.longitude.toFixed(6)));
        setLocatingGps(false);
        notify(
          '已获取手机真实 GPS 坐标',
          `纬度 ${pos.coords.latitude.toFixed(4)} · 经度 ${pos.coords.longitude.toFixed(4)}`
        );
      },
      () => {
        setLocatingGps(false);
        notify('定位权限未开启或室内信号弱', '你仍可直接保存楼层车位号与实拍照片', 'warning');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // 拍照并压缩存储到手机本地
  const handlePhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 640;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/jpeg', 0.72);
          setPhotoUrl(compressed);
          if (!editingSpot) {
            saveParkingSpot({
              ...parkingSpot,
              photoDataUrl: compressed,
              savedAt: new Date().toISOString(),
            });
          }
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSpot = () => {
    saveParkingSpot({
      savedAt: new Date().toISOString(),
      locationName: locName.trim() || '临时停车点',
      floor,
      zone: zone.trim(),
      spotNumber: spotNum.trim() || '未填车位号',
      note: note.trim(),
      lat,
      lng,
      hourlyRate: Number(hourlyRate) || 0,
      freeMinutes: 30,
      photoDataUrl: photoUrl,
    });
    setEditingSpot(false);
  };

  const handleOpenMapNav = () => {
    const targetLat = parkingSpot.lat ?? 30.2592;
    const targetLng = parkingSpot.lng ?? 120.2154;
    const name = encodeURIComponent(`${parkingSpot.locationName}(${parkingSpot.spotNumber})`);
    const amapUrl = `https://uri.amap.com/marker?position=${targetLng},${targetLat}&name=${name}&coordinate=wgs84&callnative=1`;
    window.open(amapUrl, '_blank');
  };

  const handleCreateTrip = () => {
    const dist = Math.max(0.5, Number(tripDist) || 10);
    const dur = Math.max(2, Number(tripMin) || 20);
    const cons = Math.max(4.0, Number(tripCons) || 7.5);
    const fuelUsed = Number(((dist * cons) / 100).toFixed(2));
    const avgSpd = Number(((dist / dur) * 60).toFixed(1));

    addTripRecord({
      date: new Date().toISOString().slice(0, 10),
      startTime: new Date().toTimeString().slice(0, 5),
      from: tripFrom.trim() || '出发地',
      to: tripTo.trim() || '目的地',
      distanceKm: dist,
      durationMin: dur,
      avgSpeedKmh: avgSpd,
      fuelUsedL: fuelUsed,
      avgConsumption: cons,
      score: cons <= 7.6 ? 95 : 88,
      rapidAccelCount: 0,
      hardBrakeCount: 0,
    });
    setShowAddTrip(false);
  };

  const avgScore = state.trips.length
    ? Math.round(state.trips.reduce((acc, t) => acc + t.score, 0) / state.trips.length)
    : 93;
  const avgFuel = state.trips.length
    ? (state.trips.reduce((acc, t) => acc + t.avgConsumption, 0) / state.trips.length).toFixed(1)
    : '7.4';

  return (
    <div className="space-y-4 pb-6">
      <div className="pt-1">
        <h1 className="text-lg font-bold text-white">GPS 停车寻车 &amp; 行程驾驶看板</h1>
        <p className="text-xs text-slate-400 mt-0.5">
          真实手机 GPS 记车位、拍照留存、实时算停车费与历史油耗轨迹
        </p>
      </div>

      {/* 100%真实可用的停车位记录器与计费卡片 */}
      <div className="rounded-3xl bg-gradient-to-br from-[#10192D] via-[#0B101D] to-[#080B12] border border-sky-500/30 p-4 space-y-3.5 shadow-xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-2xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-400">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">{parkingSpot.locationName}</div>
              <div className="text-xs text-sky-300 font-semibold mt-0.5">
                {parkingSpot.floor} 层 · {parkingSpot.zone} · 车位 {parkingSpot.spotNumber}
              </div>
            </div>
          </div>

          <button
            onClick={() => setEditingSpot((v) => !v)}
            className="px-3 py-1.5 rounded-xl bg-orange-500 text-white text-xs font-bold active:scale-95 transition"
          >
            {editingSpot ? '收起编辑' : '记当前车位'}
          </button>
        </div>

        {parkingSpot.note && (
          <div className="px-3 py-2 rounded-xl bg-slate-950/70 border border-slate-800/80 text-xs text-slate-300">
            寻车备注：{parkingSpot.note}
          </div>
        )}

        {/* 停车时长与实时停车费估算 */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-slate-950/70 border border-slate-800/80 p-2.5">
            <div className="text-[11px] text-slate-400 flex items-center gap-1">
              <Clock className="w-3 h-3 text-sky-400" />
              <span>已停时长</span>
            </div>
            <div className="text-sm font-bold text-white mt-1">
              {parkedHours}小时{parkedMins}分
            </div>
          </div>

          <div className="rounded-2xl bg-slate-950/70 border border-slate-800/80 p-2.5">
            <div className="text-[11px] text-slate-400">预估停车费</div>
            <div className="text-sm font-bold text-orange-400 mt-1">¥ {estimatedFee}</div>
            <div className="text-[10px] text-slate-500">{parkingSpot.hourlyRate}元/h</div>
          </div>

          <div className="rounded-2xl bg-slate-950/70 border border-slate-800/80 p-2.5">
            <div className="text-[11px] text-slate-400">GPS 坐标</div>
            <div className="text-[11px] font-mono text-emerald-400 mt-1 truncate">
              {parkingSpot.lat ? `${parkingSpot.lat.toFixed(3)},${parkingSpot.lng?.toFixed(3)}` : '室内标记'}
            </div>
            <div className="text-[10px] text-slate-500">已加密本地保存</div>
          </div>
        </div>

        {/* 实拍车位照片展示 */}
        {parkingSpot.photoDataUrl && (
          <div className="relative rounded-2xl overflow-hidden border border-slate-700/80">
            <img
              src={parkingSpot.photoDataUrl}
              alt="停车位实拍"
              className="w-full h-40 object-cover"
            />
            <button
              onClick={() => {
                setPhotoUrl(null);
                saveParkingSpot({ ...parkingSpot, photoDataUrl: null });
              }}
              className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 text-rose-300"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 隐藏的相机拍照输入 */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handlePhotoCapture}
          className="hidden"
        />

        {/* 记车位编辑抽屉 */}
        {editingSpot && (
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">更新停车位置档案</span>
              <button
                onClick={handleFetchRealGps}
                disabled={locatingGps}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 text-xs"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                <span>{locatingGps ? '正在读取GPS...' : '读取手机真实GPS'}</span>
              </button>
            </div>

            <div>
              <label className="text-[11px] text-slate-400">停车场名称</label>
              <input
                type="text"
                value={locName}
                onChange={(e) => setLocName(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[11px] text-slate-400">快速选楼层</label>
              <div className="grid grid-cols-6 gap-1.5 mt-1">
                {['地面', 'B1', 'B2', 'B3', 'B4', '立体库'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setFloor(f)}
                    className={`py-1.5 rounded-lg text-xs font-medium border ${
                      floor === f
                        ? 'bg-sky-500 border-sky-400 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-slate-400">分区</label>
                <input
                  type="text"
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  placeholder="如 C区"
                  className="mt-1 w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">车位号</label>
                <input
                  type="text"
                  value={spotNum}
                  onChange={(e) => setSpotNum(e.target.value)}
                  placeholder="如 C-088"
                  className="mt-1 w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">费率(元/h)</label>
                <input
                  type="number"
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(Number(e.target.value))}
                  className="mt-1 w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] text-slate-400">电梯口/参照物备注</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="例如：靠近3号直梯出口右转"
                className="mt-1 w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>

            <button
              onClick={handleSaveSpot}
              className="w-full py-2.5 rounded-xl bg-sky-500 text-white text-xs font-bold"
            >
              保存并重置停车计时器
            </button>
          </div>
        )}

        {/* 底部三大实用寻车操作按钮 */}
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="py-2.5 rounded-2xl bg-slate-900 border border-slate-700/80 text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Camera className="w-4 h-4 text-sky-400" />
            <span>拍车位照</span>
          </button>
          <button
            onClick={handleOpenMapNav}
            className="py-2.5 rounded-2xl bg-sky-500/20 border border-sky-400/40 text-xs font-semibold text-sky-300 flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Navigation className="w-4 h-4" />
            <span>步行导航</span>
          </button>
          <button
            onClick={() => triggerFindCar(true)}
            className="py-2.5 rounded-2xl bg-orange-500/20 border border-orange-500/40 text-xs font-semibold text-orange-300 flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Compass className="w-4 h-4" />
            <span>闪灯鸣笛</span>
          </button>
        </div>
      </div>

      {/* 领克 CMA 驾驶评分与近期油耗柱状图 */}
      <div className="rounded-3xl bg-slate-900/85 border border-slate-800/90 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-orange-400" />
            <h2 className="text-sm font-bold text-white">Drive-E {state.variant} 能耗与驾驶画像</h2>
          </div>
          <span className="text-xs text-emerald-400 font-semibold">综合驾驶分 {avgScore} 分</span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="p-2.5 rounded-2xl bg-slate-950/60 border border-slate-800/70">
            <div className="text-[11px] text-slate-400">近期均耗</div>
            <div className="text-base font-black text-orange-400 mt-0.5">{avgFuel} L</div>
            <div className="text-[10px] text-slate-500">每百公里 (95#)</div>
          </div>
          <div className="p-2.5 rounded-2xl bg-slate-950/60 border border-slate-800/70">
            <div className="text-[11px] text-slate-400">每公里油费</div>
            <div className="text-base font-black text-white mt-0.5">
              ¥ {((Number(avgFuel) * 7.96) / 100).toFixed(2)}
            </div>
            <div className="text-[10px] text-slate-500">按 7.96元/L 折算</div>
          </div>
          <div className="p-2.5 rounded-2xl bg-slate-950/60 border border-slate-800/70">
            <div className="text-[11px] text-slate-400">记录总行程</div>
            <div className="text-base font-black text-sky-400 mt-0.5">{state.trips.length} 段</div>
            <div className="text-[10px] text-slate-500">本地行程黑匣子</div>
          </div>
        </div>

        {/* 近期行程百公里油耗可视化图表 */}
        <div className="pt-2">
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
            <span className="flex items-center gap-1">
              <TrendingDown className="w-3.5 h-3.5 text-emerald-400" />
              最近行程百公里油耗对比 (L/100km)
            </span>
            <span>虚线：官方综合 7.4L</span>
          </div>
          <div className="relative h-28 bg-slate-950/70 rounded-2xl border border-slate-800/80 px-3 pt-4 pb-2 flex items-end justify-around">
            <div
              className="pointer-events-none absolute left-3 right-3 border-t border-dashed border-emerald-500/40"
              style={{ bottom: '58%' }}
            />
            {state.trips
              .slice(0, 6)
              .reverse()
              .map((t) => {
                const heightPct = Math.min(100, Math.max(25, (t.avgConsumption / 11) * 100));
                return (
                  <div key={t.id} className="flex flex-col items-center gap-1 w-10">
                    <span className="text-[10px] font-mono text-slate-300">
                      {t.avgConsumption.toFixed(1)}
                    </span>
                    <div className="w-5 h-14 bg-slate-900 rounded-t-lg flex items-end overflow-hidden">
                      <div
                        className={`w-full rounded-t-lg transition-all ${
                          t.avgConsumption <= 7.5
                            ? 'bg-gradient-to-t from-emerald-600 to-emerald-400'
                            : 'bg-gradient-to-t from-orange-600 to-amber-400'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-slate-500 truncate w-full text-center">
                      {t.date.slice(5)}
                    </span>
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      {/* 历史行程足迹列表 + 手动记行程 */}
      <div className="rounded-3xl bg-slate-900/85 border border-slate-800/90 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Route className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm font-bold text-white">历史行程足迹</h2>
          </div>
          <button
            onClick={() => setShowAddTrip((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/40 text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>记一段行程</span>
          </button>
        </div>

        {showAddTrip && (
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] text-slate-400">出发地</label>
                <input
                  type="text"
                  value={tripFrom}
                  onChange={(e) => setTripFrom(e.target.value)}
                  className="mt-1 w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">目的地</label>
                <input
                  type="text"
                  value={tripTo}
                  onChange={(e) => setTripTo(e.target.value)}
                  className="mt-1 w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-slate-400">里程 (km)</label>
                <input
                  type="number"
                  step="0.1"
                  value={tripDist}
                  onChange={(e) => setTripDist(e.target.value)}
                  className="mt-1 w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">耗时 (分钟)</label>
                <input
                  type="number"
                  value={tripMin}
                  onChange={(e) => setTripMin(e.target.value)}
                  className="mt-1 w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">表显油耗 (L)</label>
                <input
                  type="number"
                  step="0.1"
                  value={tripCons}
                  onChange={(e) => setTripCons(e.target.value)}
                  className="mt-1 w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
            </div>
            <button
              onClick={handleCreateTrip}
              className="w-full py-2 rounded-xl bg-sky-500 text-white text-xs font-bold"
            >
              归档行程并累加总里程
            </button>
          </div>
        )}

        <div className="space-y-2.5">
          {state.trips.map((trip) => (
            <div
              key={trip.id}
              className="p-3 rounded-2xl bg-slate-950/65 border border-slate-800/80 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">
                  {trip.date} {trip.startTime}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  驾驶评分 {trip.score}
                </span>
              </div>
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <span>{trip.from}</span>
                <span className="text-orange-400">→</span>
                <span>{trip.to}</span>
              </div>
              <div className="grid grid-cols-4 gap-1 pt-1 border-t border-slate-800/70 text-[11px]">
                <div>
                  <span className="text-slate-500">里程 </span>
                  <span className="text-slate-200 font-semibold">{trip.distanceKm}km</span>
                </div>
                <div>
                  <span className="text-slate-500">耗时 </span>
                  <span className="text-slate-200 font-semibold">{trip.durationMin}分</span>
                </div>
                <div>
                  <span className="text-slate-500">均速 </span>
                  <span className="text-slate-200 font-semibold">{trip.avgSpeedKmh}</span>
                </div>
                <div className="text-right">
                  <span className="text-orange-400 font-bold">{trip.avgConsumption}L</span>
                  <span className="text-slate-500">/百</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
