import {AlertTriangle} from 'lucide-react';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {CalendarGrid} from './components/CalendarGrid';
import {DetailModal} from './components/DetailModal';
import {FilterBar} from './components/FilterBar';
import {Header, type ActiveTab} from './components/Header';
import {PythonCodePanel} from './components/PythonCodePanel';
import {ScheduleTable} from './components/ScheduleTable';
import {UpcomingTimeline} from './components/UpcomingTimeline';
import {WithinTenView} from './components/WithinTenView';
import type {CalendarResponse, SubscriptionItem, SubscriptionSource} from './types/subscription';

function getTodayKstParts() {
  const now = new Date();
  const kst = new Date(now.toLocaleString('en-US', {timeZone: 'Asia/Seoul'}));
  const year = kst.getFullYear();
  const month = kst.getMonth() + 1;
  const day = kst.getDate();
  const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return {year, month, iso};
}

export default function App() {
  const today = useMemo(() => getTodayKstParts(), []);
  const [year, setYear] = useState(today.year);
  const [month, setMonth] = useState(today.month);
  const [activeTab, setActiveTab] = useState<ActiveTab>('within10');

  const [data, setData] = useState<CalendarResponse | null>(null);
  const [within10RawItems, setWithin10RawItems] = useState<SubscriptionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [sourceFilter, setSourceFilter] = useState<'ALL' | SubscriptionSource>('ALL');
  const [regionFilter, setRegionFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedDate, setSelectedDate] = useState<string>(today.iso);
  const [selectedItem, setSelectedItem] = useState<SubscriptionItem | null>(null);

  const fetchCalendar = useCallback(async (targetYear: number, targetMonth: number, refresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        year: String(targetYear),
        month: String(targetMonth),
      });
      if (refresh) params.set('refresh', '1');
      const res = await fetch(`/api/calendar?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || '청약 일정을 불러오지 못했습니다.');
      }
      setData(json as CalendarResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : '네트워크 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchWithin10Window = useCallback(
    async (refresh = false) => {
      const [y, m, d] = today.iso.split('-').map(Number);
      const endDate = new Date(Date.UTC(y, m - 1, d + 10));
      const endYear = endDate.getUTCFullYear();
      const endMonth = endDate.getUTCMonth() + 1;

      const targets: Array<{y: number; m: number}> = [{y: today.year, m: today.month}];
      if (endYear !== today.year || endMonth !== today.month) {
        targets.push({y: endYear, m: endMonth});
      }

      try {
        const responses = await Promise.all(
          targets.map(async (t) => {
            const params = new URLSearchParams({year: String(t.y), month: String(t.m)});
            if (refresh) params.set('refresh', '1');
            const res = await fetch(`/api/calendar?${params.toString()}`);
            if (!res.ok) return [];
            const json = (await res.json()) as CalendarResponse;
            return json.items || [];
          }),
        );
        setWithin10RawItems(responses.flat());
      } catch {
        // Fallback handled via primary calendar fetch
      }
    },
    [today],
  );

  useEffect(() => {
    fetchCalendar(year, month, false);
    const targetPrefix = `${year}-${String(month).padStart(2, '0')}`;
    if (!selectedDate.startsWith(targetPrefix)) {
      setSelectedDate(`${targetPrefix}-01`);
    }
  }, [year, month, fetchCalendar]);

  useEffect(() => {
    fetchWithin10Window(false);
  }, [fetchWithin10Window]);

  const handleMonthStep = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth() + 1);
  };

  const handleResetTodayMonth = () => {
    setYear(today.year);
    setMonth(today.month);
    setSelectedDate(today.iso);
  };

  const {availableRegions, availableCategories} = useMemo(() => {
    const items = data?.items ?? [];
    const categories = new Set<string>();
    for (const item of items) {
      if (item.category) categories.add(item.category);
    }
    return {
      availableRegions: ['서울', '경기'],
      availableCategories: Array.from(categories).sort((a, b) => a.localeCompare(b, 'ko')),
    };
  }, [data]);

  const filteredItems = useMemo(() => {
    const items = data?.items ?? [];
    const kw = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (sourceFilter !== 'ALL' && item.source !== sourceFilter) return false;
      if (regionFilter !== 'ALL' && !item.region.includes(regionFilter)) return false;
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (kw) {
        const hay = `${item.title} ${item.region} ${item.category} ${item.menuGroup}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [data, sourceFilter, regionFilter, categoryFilter, searchQuery]);

  const filteredWithin10Items = useMemo(() => {
    const base = within10RawItems.length > 0 ? within10RawItems : (data?.items ?? []);
    const kw = searchQuery.trim().toLowerCase();
    return base.filter((item) => {
      if (sourceFilter !== 'ALL' && item.source !== sourceFilter) return false;
      if (regionFilter !== 'ALL' && !item.region.includes(regionFilter)) return false;
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (kw) {
        const hay = `${item.title} ${item.region} ${item.category} ${item.menuGroup}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [within10RawItems, data, sourceFilter, regionFilter, categoryFilter, searchQuery]);

  const stats = useMemo(() => {
    let ah = 0;
    let lh = 0;
    let todayCnt = 0;
    let todayAh = 0;
    let todayLh = 0;
    for (const item of filteredItems) {
      if (item.source === '청약홈') ah++;
      else lh++;
      const isRolling =
        item.title.includes('수시모집') ||
        item.category.includes('수시모집') ||
        item.menuGroup.includes('수시모집');
      if (item.date === today.iso && !isRolling) {
        todayCnt++;
        if (item.source === '청약홈') todayAh++;
        else todayLh++;
      }
    }
    return {total: filteredItems.length, ah, lh, todayCnt, todayAh, todayLh};
  }, [filteredItems, today.iso]);

  const handleExportCsv = () => {
    if (filteredItems.length === 0) return;
    const headers = ['일정일', '출처', '지역', '공급유형', '상태', '공고/단지명', '접수/발표 기간', '원문 링크'];
    const escapeCsv = (val: string) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = filteredItems.map((item) =>
      [
        item.date,
        item.source,
        item.region,
        item.category,
        item.status,
        item.title,
        item.period,
        item.url,
      ]
        .map(escapeCsv)
        .join(','),
    );
    const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `청약통합일정_${year}_${String(month).padStart(2, '0')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#f6f8fb] text-slate-900">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onRefresh={() => {
          fetchCalendar(year, month, true);
          fetchWithin10Window(true);
        }}
        isLoading={loading}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 pt-0 pb-6 space-y-4">
        {activeTab !== 'python' && (
          <FilterBar
            year={year}
            month={month}
            onMonthStep={handleMonthStep}
            onResetTodayMonth={handleResetTodayMonth}
            sourceFilter={sourceFilter}
            onSourceFilterChange={setSourceFilter}
            regionFilter={regionFilter}
            onRegionFilterChange={setRegionFilter}
            categoryFilter={categoryFilter}
            onCategoryFilterChange={setCategoryFilter}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            availableRegions={availableRegions}
            availableCategories={availableCategories}
            onExportCsv={handleExportCsv}
            totalCount={stats.total}
            ahCount={stats.ah}
            lhCount={stats.lh}
            todayCount={stats.todayCnt}
            todayAhCount={stats.todayAh}
            todayLhCount={stats.todayLh}
            todayIso={today.iso}
            fetchedAt={data?.fetchedAt}
          />
        )}

        {data?.sourceErrors && data.sourceErrors.length > 0 && activeTab !== 'python' && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/90 bg-amber-50/90 px-4 py-3 text-xs text-amber-900">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              {data.sourceErrors.map((err) => (
                <div key={err.source}>
                  <span className="font-semibold">{err.source}</span>: {err.message}
                </div>
              ))}
            </div>
          </div>
        )}

        {error && activeTab !== 'python' ? (
          <div className="border border-red-200 bg-white rounded-xl p-8 text-center space-y-3 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <p className="text-sm font-semibold text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => fetchCalendar(year, month, true)}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              다시 시도
            </button>
          </div>
        ) : loading && !data && activeTab !== 'python' ? (
          <div className="border border-slate-200/90 bg-white rounded-xl p-6 space-y-4 animate-pulse shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <div className="h-5 w-48 rounded bg-slate-200" />
            <div className="grid grid-cols-2 sm:grid-cols-7 gap-2.5">
              {Array.from({length: 14}).map((_, idx) => (
                <div key={idx} className="h-24 rounded-lg bg-slate-100" />
              ))}
            </div>
          </div>
        ) : activeTab === 'within10' ? (
          <WithinTenView
            items={filteredWithin10Items}
            todayIso={today.iso}
            onSelectItem={setSelectedItem}
          />
        ) : activeTab === 'upcoming' ? (
          <UpcomingTimeline items={filteredItems} todayIso={today.iso} onSelectItem={setSelectedItem} />
        ) : activeTab === 'calendar' ? (
          <CalendarGrid
            year={year}
            month={month}
            items={filteredItems}
            holidays={data?.holidays ?? {}}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onSelectItem={setSelectedItem}
            todayIso={today.iso}
          />
        ) : activeTab === 'table' ? (
          <ScheduleTable items={filteredItems} onSelectItem={setSelectedItem} />
        ) : (
          <PythonCodePanel />
        )}
      </main>

      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 text-xs text-slate-500">
          <span>수집 기준: 청약홈(공급유형: 아파트 · 서울/경기) 및 LH 청약플러스(공급유형: 임대주택/분양주택 · 구분: 접수 · 서울/경기)</span>
          <span>Python · Streamlit 로컬 프로젝트 포함 (/python_streamlit)</span>
        </div>
      </footer>

      <DetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
    </div>
  );
}
