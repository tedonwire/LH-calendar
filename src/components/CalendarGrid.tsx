import {ExternalLink} from 'lucide-react';
import {useMemo} from 'react';
import type {SubscriptionItem} from '../types/subscription';
import {SourceLogo} from './SourceLogo';

interface CalendarGridProps {
  year: number;
  month: number;
  items: SubscriptionItem[];
  holidays: Record<string, string>;
  selectedDate: string;
  onSelectDate: (isoDate: string) => void;
  onSelectItem: (item: SubscriptionItem) => void;
  todayIso: string;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export function CalendarGrid({
  year,
  month,
  items,
  holidays,
  selectedDate,
  onSelectDate,
  onSelectItem,
  todayIso,
}: CalendarGridProps) {
  const {cells, byDate} = useMemo(() => {
    const firstDayOfWeek = new Date(year, month - 1, 1).getDay(); // 0=Sun
    const daysInMonth = new Date(year, month, 0).getDate();
    const gridCells: Array<{day: number | null; iso: string | null; colIdx: number}> = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      gridCells.push({day: null, iso: null, colIdx: i});
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const colIdx = (firstDayOfWeek + d - 1) % 7;
      gridCells.push({day: d, iso, colIdx});
    }
    while (gridCells.length % 7 !== 0) {
      gridCells.push({day: null, iso: null, colIdx: gridCells.length % 7});
    }

    const isDeprioritized = (item: SubscriptionItem) => {
      const isNationwide = item.region.includes('전국') || item.title.includes('전국');
      const isRolling = item.title.includes('수시모집') || item.category.includes('수시모집');
      return {isAny: isNationwide || isRolling, isNationwide, isRolling};
    };

    const map = new Map<string, SubscriptionItem[]>();
    for (const item of items) {
      const list = map.get(item.date);
      if (list) list.push(item);
      else map.set(item.date, [item]);
    }
    for (const [, list] of map) {
      list.sort((a, b) => {
        const pa = isDeprioritized(a);
        const pb = isDeprioritized(b);
        if (pa.isAny !== pb.isAny) return pa.isAny ? 1 : -1;
        if (pa.isNationwide !== pb.isNationwide) return pa.isNationwide ? 1 : -1;
        if (pa.isRolling !== pb.isRolling) return pa.isRolling ? 1 : -1;
        if (a.source !== b.source) return a.source.localeCompare(b.source, 'ko');
        return a.title.localeCompare(b.title, 'ko');
      });
    }
    return {cells: gridCells, byDate: map};
  }, [year, month, items]);

  const selectedDayItems = byDate.get(selectedDate) ?? [];
  const selectedHoliday = holidays[selectedDate];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Monthly 7-column calendar */}
      <div className="xl:col-span-8 border border-slate-200/90 bg-white rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/90">
          {WEEKDAYS.map((dayName, idx) => (
            <div
              key={dayName}
              className={`py-2.5 text-center text-xs font-semibold ${
                idx === 0 ? 'text-red-600' : idx === 6 ? 'text-blue-600' : 'text-slate-700'
              }`}
            >
              {dayName}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 divide-x divide-y divide-slate-200/80 border-t-0">
          {cells.map((cell, idx) => {
            if (!cell.day || !cell.iso) {
              return <div key={`empty-${idx}`} className="min-h-[120px] bg-slate-50/60" />;
            }

            const dayItems = byDate.get(cell.iso) ?? [];
            const holidayName = holidays[cell.iso];
            const isToday = cell.iso === todayIso;
            const isSelected = cell.iso === selectedDate;
            const isSunday = cell.colIdx === 0;
            const isSaturday = cell.colIdx === 6;

            const ahLen = dayItems.filter((x) => x.source === '청약홈').length;
            const lhLen = dayItems.length - ahLen;

            return (
              <div
                key={cell.iso}
                onClick={() => onSelectDate(cell.iso!)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectDate(cell.iso!);
                  }
                }}
                aria-label={`${cell.iso} 일정 ${dayItems.length}건`}
                className={`min-h-[128px] p-2 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 ${
                  isSelected
                    ? 'bg-blue-50/65 ring-2 ring-inset ring-blue-600/80'
                    : isToday
                      ? 'bg-slate-50/90'
                      : 'bg-white hover:bg-slate-50/80'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <div className="flex items-center gap-1 min-w-0">
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        isToday
                          ? 'inline-flex h-5 w-5 items-center justify-center rounded-md bg-blue-700 text-white'
                          : holidayName || isSunday
                            ? 'text-red-600'
                            : isSaturday
                              ? 'text-blue-600'
                              : 'text-slate-900'
                      }`}
                    >
                      {cell.day}
                    </span>
                    {holidayName && (
                      <span className="truncate text-[11px] font-medium text-red-600">
                        {holidayName}
                      </span>
                    )}
                  </div>

                  {dayItems.length > 0 && (
                    <span className="text-[11px] font-medium text-slate-500 tabular-nums shrink-0">
                      {dayItems.length}건
                    </span>
                  )}
                </div>

                {/* Source quick split line when items exist */}
                {dayItems.length > 0 && (
                  <div className="mb-1.5 flex items-center gap-1.5 text-[10px] text-slate-500 tabular-nums">
                    {ahLen > 0 && <span className="text-blue-700 font-medium">청약홈 {ahLen}</span>}
                    {ahLen > 0 && lhLen > 0 && <span aria-hidden="true">·</span>}
                    {lhLen > 0 && <span className="text-teal-700 font-medium">LH {lhLen}</span>}
                  </div>
                )}

                <div className="space-y-1">
                  {dayItems.slice(0, 3).map((item) => {
                    const isAh = item.source === '청약홈';
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectDate(cell.iso!);
                          onSelectItem(item);
                        }}
                        title={`${item.source} · ${item.region} · ${item.category} · ${item.title}`}
                        className={`flex items-center gap-1.5 w-full rounded-md px-1.5 py-1 text-left text-[11px] leading-tight transition-colors cursor-pointer ${
                          isAh
                            ? 'bg-blue-50/90 text-blue-900 hover:bg-blue-100'
                            : 'bg-teal-50/90 text-teal-950 hover:bg-teal-100'
                        }`}
                      >
                        <SourceLogo source={item.source} size="xs" />
                        <span className="truncate">{item.title}</span>
                      </button>
                    );
                  })}

                  {dayItems.length > 3 && (
                    <div className="px-1 text-[11px] font-medium text-slate-500 tabular-nums">
                      + {dayItems.length - 3}건 더보기
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right day inspector panel */}
      <aside
        aria-label="선택한 날짜의 전체 일정"
        className="xl:col-span-4 border border-slate-200/90 bg-white rounded-xl overflow-hidden xl:sticky xl:top-20 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
      >
        <div className="border-b border-slate-200/80 bg-slate-50/90 px-5 py-3.5 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 tabular-nums">
              {selectedDate} 일정
              {selectedHoliday ? ` · ${selectedHoliday}` : ''}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              총 {selectedDayItems.length.toLocaleString()}건
            </p>
          </div>
        </div>

        <div className="max-h-[680px] overflow-y-auto divide-y divide-slate-100">
          {selectedDayItems.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm font-medium text-slate-600">선택한 날짜에 조회된 일정이 없습니다.</p>
              <p className="mt-1 text-xs text-slate-400">달력에서 다른 날짜를 선택하거나 필터를 조정해 보세요.</p>
            </div>
          ) : (
            selectedDayItems.map((item) => {
              const isAh = item.source === '청약홈';
              return (
                <div
                  key={item.id}
                  className="px-5 py-3.5 hover:bg-slate-50/90 transition-colors"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="mt-0.5 shrink-0">
                      <SourceLogo source={item.source} size="sm" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <div className="flex items-center gap-1.5 min-w-0 truncate">
                          <span className={`font-semibold ${isAh ? 'text-blue-700' : 'text-teal-700'}`}>
                            {item.source}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.region}</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{item.category}</span>
                        </div>
                        <span className="shrink-0 font-medium text-slate-700">{item.status}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectItem(item)}
                        className="mt-1 block w-full text-left text-sm font-semibold text-slate-900 hover:text-blue-700 transition-colors cursor-pointer"
                      >
                        {item.title}
                      </button>
                    </div>
                  </div>

                  <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
                    <span>기간: {item.period}</span>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-600 hover:text-blue-700 whitespace-nowrap shrink-0"
                    >
                      원문 <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
