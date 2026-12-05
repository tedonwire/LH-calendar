import {ExternalLink} from 'lucide-react';
import {useMemo, useState} from 'react';
import type {SubscriptionItem} from '../types/subscription';
import {SourceLogo} from './SourceLogo';

interface UpcomingTimelineProps {
  items: SubscriptionItem[];
  todayIso: string;
  onSelectItem: (item: SubscriptionItem) => void;
}

function getDdayLabel(targetIso: string, todayIso: string): string {
  const t1 = new Date(`${targetIso}T00:00:00`).getTime();
  const t0 = new Date(`${todayIso}T00:00:00`).getTime();
  const diff = Math.round((t1 - t0) / 86400000);
  if (diff === 0) return 'D-Day (오늘)';
  if (diff > 0) return `D-${diff}`;
  return `D+${Math.abs(diff)}`;
}

function compareDayItemPriority(a: SubscriptionItem, b: SubscriptionItem): number {
  const aNat = a.region.includes('전국') || a.title.includes('전국');
  const bNat = b.region.includes('전국') || b.title.includes('전국');
  const aRoll = a.title.includes('수시모집') || a.category.includes('수시모집');
  const bRoll = b.title.includes('수시모집') || b.category.includes('수시모집');

  const aDepri = aNat || aRoll;
  const bDepri = bNat || bRoll;

  if (aDepri !== bDepri) return aDepri ? 1 : -1;
  if (aNat !== bNat) return aNat ? 1 : -1;
  if (aRoll !== bRoll) return aRoll ? 1 : -1;
  if (a.source !== b.source) return a.source.localeCompare(b.source, 'ko');
  return a.title.localeCompare(b.title, 'ko');
}

export function UpcomingTimeline({items, todayIso, onSelectItem}: UpcomingTimelineProps) {
  const [scope, setScope] = useState<'upcoming' | 'lh_sale' | 'all'>('upcoming');
  const [chosenDate, setChosenDate] = useState<string>('ALL');

  const availableDates = useMemo(() => {
    const dates = new Set<string>();
    for (const item of items) {
      if (scope === 'upcoming' && item.date < todayIso) continue;
      if (scope === 'lh_sale' && item.menuGroup !== '아파트' && item.menuGroup !== '분양주택') continue;
      dates.add(item.date);
    }
    return Array.from(dates).sort((a, b) => a.localeCompare(b));
  }, [items, scope, todayIso]);

  const grouped = useMemo(() => {
    const filtered = items.filter((item) => {
      if (scope === 'upcoming' && item.date < todayIso) return false;
      if (scope === 'lh_sale' && item.menuGroup !== '아파트' && item.menuGroup !== '분양주택') return false;
      if (chosenDate !== 'ALL' && availableDates.includes(chosenDate) && item.date !== chosenDate) return false;
      return true;
    });

    const map = new Map<string, SubscriptionItem[]>();
    for (const item of filtered) {
      const list = map.get(item.date);
      if (list) list.push(item);
      else map.set(item.date, [item]);
    }

    for (const [, list] of map) {
      list.sort(compareDayItemPriority);
    }

    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [items, scope, todayIso, chosenDate, availableDates]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-1">
        <div>
          <h2 className="text-base font-bold tracking-tight text-slate-900">일자별 상세 보기</h2>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            오늘({todayIso}) 기준 서울·경기 청약 접수 일정을 확인합니다. (&lsquo;전국&rsquo; 및 &lsquo;수시모집&rsquo; 공고는 하단 정렬)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="날짜 선택"
            value={chosenDate !== 'ALL' && availableDates.includes(chosenDate) ? chosenDate : 'ALL'}
            onChange={(e) => setChosenDate(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 tabular-nums focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
          >
            <option value="ALL">전체 날짜 보기</option>
            {availableDates.map((d) => (
              <option key={d} value={d}>
                {d} {d === todayIso ? '(오늘)' : ''}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg">
            {[
              {id: 'upcoming', label: '오늘 이후 전체'},
              {id: 'lh_sale', label: '분양·아파트만'},
              {id: 'all', label: '이달 전체'},
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setScope(opt.id as typeof scope);
                  setChosenDate('ALL');
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  scope === opt.id ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {grouped.length === 0 ? (
        <div className="border border-slate-200/90 bg-white rounded-xl px-6 py-16 text-center shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <p className="text-sm font-semibold text-slate-700">해당 조건의 일정이 없습니다.</p>
          <p className="mt-1 text-xs text-slate-500">이달 전체 보기를 선택하거나 다른 월을 조회해 보세요.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([dateStr, dayItems]) => {
            const dday = getDdayLabel(dateStr, todayIso);
            const isToday = dateStr === todayIso;
            return (
              <section
                key={dateStr}
                className="border border-slate-200/90 bg-white rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
              >
                <div
                  className={`flex items-center justify-between border-b border-slate-200/80 px-5 py-3 ${
                    isToday ? 'bg-blue-50/75' : 'bg-slate-50/90'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                      {dateStr}
                    </span>
                    <span
                      className={`text-xs font-bold tabular-nums ${
                        isToday ? 'text-blue-700' : 'text-slate-600'
                      }`}
                    >
                      {dday}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                    {dayItems.length.toLocaleString()}건
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {dayItems.map((item) => {
                    const isAh = item.source === '청약홈';
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-5 py-3.5 hover:bg-slate-50/80 transition-colors"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div className="mt-0.5 w-16 flex justify-center shrink-0">
                            <SourceLogo source={item.source} size="md" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                              <span className={`font-semibold ${isAh ? 'text-blue-700' : 'text-teal-700'}`}>
                                {item.source}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{item.region}</span>
                              <span aria-hidden="true">·</span>
                              <span>{item.category}</span>
                              <span aria-hidden="true">·</span>
                              <span className="text-slate-600">{item.status}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onSelectItem(item)}
                              className="mt-1 text-left text-sm sm:text-[15px] leading-snug font-semibold text-slate-900 hover:text-blue-700 hover:underline cursor-pointer"
                            >
                              {item.title}
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 shrink-0 text-xs text-slate-500 tabular-nums pl-[78px] sm:pl-0">
                          <span>{item.period}</span>
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-slate-700 hover:bg-slate-100 hover:text-blue-700 transition-colors whitespace-nowrap"
                          >
                            공고문 <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
