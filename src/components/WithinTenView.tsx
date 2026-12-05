import {ExternalLink, Star} from 'lucide-react';
import {useMemo} from 'react';
import type {SubscriptionItem} from '../types/subscription';
import {SourceLogo} from './SourceLogo';

interface WithinTenViewProps {
  items: SubscriptionItem[];
  todayIso: string;
  onSelectItem: (item: SubscriptionItem) => void;
}

function addDaysIso(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function extractStartDate(period: string, fallbackDate: string): string {
  const head = (period || '').split('~')[0].trim().replace(/\./g, '-');
  const match = head.match(/\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : fallbackDate;
}

function getDdayLabel(targetIso: string, todayIso: string): {label: string; diff: number} {
  const t1 = new Date(`${targetIso}T00:00:00`).getTime();
  const t0 = new Date(`${todayIso}T00:00:00`).getTime();
  const diff = Math.round((t1 - t0) / 86400000);
  if (diff === 0) return {label: 'D-Day (오늘 시작)', diff};
  return {label: `D-${diff}`, diff};
}

const HIGHLIGHT_KEYWORDS = ['하남', '교산', '왕숙', '구리', '다산', '위례'] as const;
const HIGHLIGHT_SET = new Set<string>(HIGHLIGHT_KEYWORDS);
const HIGHLIGHT_SPLIT_RE = /(하남|교산|왕숙|구리|다산|위례)/g;

function isHighlightArea(item: SubscriptionItem): boolean {
  const haystack = `${item.title} ${item.region}`;
  return HIGHLIGHT_KEYWORDS.some((kw) => haystack.includes(kw));
}

function renderHighlightedText(text: string) {
  return text.split(HIGHLIGHT_SPLIT_RE).map((part, idx) => {
    if (!part) return null;
    if (HIGHLIGHT_SET.has(part)) {
      return (
        <mark
          key={`${idx}-${part}`}
          className="bg-[#66ff66]/65 text-slate-950 font-bold px-0.5 rounded-xs"
        >
          {part}
        </mark>
      );
    }
    return <span key={`${idx}-${part}`}>{part}</span>;
  });
}

function comparePriority(a: SubscriptionItem, b: SubscriptionItem): number {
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

export function WithinTenView({items, todayIso, onSelectItem}: WithinTenViewProps) {
  const endIso = useMemo(() => addDaysIso(todayIso, 10), [todayIso]);

  const {grouped, totalStarting} = useMemo(() => {
    const deduped = new Map<string, SubscriptionItem & {startDate: string}>();

    for (const item of items) {
      const startDate = extractStartDate(item.period, item.date);
      if (startDate < todayIso || startDate > endIso) continue;

      const key =
        item.source === 'LH 청약플러스'
          ? `LH:${item.extra.panId || item.title}`
          : `AH:${item.extra.pblancNo || item.title}:${item.category}`;

      const prev = deduped.get(key);
      if (!prev || startDate < prev.startDate || item.date < prev.date) {
        deduped.set(key, {...item, startDate});
      }
    }

    const byStart = new Map<string, Array<SubscriptionItem & {startDate: string}>>();
    for (const entry of deduped.values()) {
      const list = byStart.get(entry.startDate);
      if (list) list.push(entry);
      else byStart.set(entry.startDate, [entry]);
    }

    for (const [, list] of byStart) {
      list.sort(comparePriority);
    }

    const sortedGroups = Array.from(byStart.entries()).sort(([a], [b]) => a.localeCompare(b));
    return {grouped: sortedGroups, totalStarting: deduped.size};
  }, [items, todayIso, endIso]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-1 pt-1">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h2 className="text-base font-bold tracking-tight text-slate-900">
            10일 내 청약일정
          </h2>
          <span className="text-xs font-semibold text-blue-700 tabular-nums">
            {totalStarting.toLocaleString()}건
          </span>
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          {todayIso} ~ {endIso} 기간 내 접수 시작 기준
        </p>
      </div>

      {grouped.length === 0 ? (
        <div className="border border-slate-200/90 bg-white rounded-xl px-6 py-16 text-center shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <p className="text-sm font-semibold text-slate-700">
            오늘부터 10일 이내에 새로 시작하는 청약 일정이 없습니다.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            일자별 상세 보기나 월간 캘린더 탭에서 전체 일정을 확인해 보세요.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([startDate, dayItems]) => {
            const {label, diff} = getDdayLabel(startDate, todayIso);
            const isToday = diff === 0;
            const isImminent = diff > 0 && diff <= 3;

            return (
              <section
                key={startDate}
                className="border border-slate-200/90 bg-white rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
              >
                <div
                  className={`flex items-center justify-between border-b border-slate-200/80 px-5 py-3 ${
                    isToday ? 'bg-blue-50/75' : 'bg-slate-50/90'
                  }`}
                >
                  <div className="flex items-center gap-3 tabular-nums">
                    <span className="font-mono text-sm font-bold text-slate-900">{startDate}</span>
                    <span
                      className={`text-xs font-bold ${
                        isToday
                          ? 'text-blue-700'
                          : isImminent
                            ? 'text-amber-700'
                            : 'text-slate-600'
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                    {dayItems.length.toLocaleString()}건 시작
                  </span>
                </div>

                <div className="divide-y divide-slate-200/80">
                  {dayItems.map((item) => {
                    const isAh = item.source === '청약홈';
                    const highlighted = isHighlightArea(item);
                    return (
                      <div key={item.id} className="flex items-stretch">
                        <div className="flex flex-col items-center justify-start gap-1.5 w-20 sm:w-22 px-2.5 sm:px-3 py-4 bg-white border-r border-slate-100 shrink-0">
                          <div className="mt-0.5 flex items-center justify-center">
                            <SourceLogo source={item.source} size="md" />
                          </div>
                          {highlighted && (
                            <Star
                              className="h-4 w-4 shrink-0 fill-amber-400 text-amber-500 sm:hidden"
                              aria-label="주요 관심 지역"
                            />
                          )}
                        </div>

                        <div
                          className={`flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pl-3.5 pr-4 sm:pl-4 sm:pr-5 py-4 transition-colors ${
                            highlighted
                              ? 'bg-amber-50/85 hover:bg-amber-100/55'
                              : 'bg-white hover:bg-slate-50/80'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                              <span className={`font-semibold ${isAh ? 'text-blue-700' : 'text-teal-700'}`}>
                                {item.source}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{renderHighlightedText(item.region)}</span>
                              <span aria-hidden="true">·</span>
                              <span>{item.menuGroup}</span>
                              <span aria-hidden="true">·</span>
                              <span>{item.category}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onSelectItem(item)}
                              className="mt-1 text-left text-sm sm:text-[15px] leading-snug font-semibold text-slate-900 hover:text-blue-700 hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-xs"
                            >
                              {renderHighlightedText(item.title)}
                            </button>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 shrink-0 text-xs text-slate-500 tabular-nums">
                            <span className="inline-flex items-center gap-1.5">
                              {highlighted && (
                                <Star
                                  className="hidden sm:inline-block h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500"
                                  aria-label="주요 관심 지역"
                                />
                              )}
                              <span>접수기간 {item.period}</span>
                            </span>
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-slate-700 hover:text-blue-700 transition-colors whitespace-nowrap ${
                                highlighted ? 'hover:bg-white/80' : 'hover:bg-slate-100'
                              }`}
                            >
                              공고문 <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </div>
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
