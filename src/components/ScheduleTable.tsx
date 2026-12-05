import {ArrowUpDown, ExternalLink} from 'lucide-react';
import {useMemo, useState} from 'react';
import type {SubscriptionItem} from '../types/subscription';
import {SourceLogo} from './SourceLogo';

interface ScheduleTableProps {
  items: SubscriptionItem[];
  onSelectItem: (item: SubscriptionItem) => void;
}

type SortKey = 'date' | 'source' | 'region' | 'category' | 'title';

export function ScheduleTable({items, onSelectItem}: ScheduleTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 50;

  const sortedItems = useMemo(() => {
    const copy = [...items];
    copy.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const cmp = av.localeCompare(bv, 'ko');
      return sortAsc ? cmp : -cmp;
    });
    return copy;
  }, [items, sortKey, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(sortedItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = sortedItems.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
    setPage(1);
  };

  if (items.length === 0) {
    return (
      <div className="border border-slate-200/90 bg-white rounded-xl px-6 py-16 text-center shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <p className="text-sm font-semibold text-slate-700">조건에 맞는 청약일정이 없습니다.</p>
        <p className="mt-1 text-xs text-slate-500">다른 월을 선택하거나 검색/필터 조건을 초기화해 보세요.</p>
      </div>
    );
  }

  return (
    <div className="border border-slate-200/90 bg-white rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/90 text-slate-600">
              <th className="px-4 py-3 font-semibold whitespace-nowrap">
                <button type="button" onClick={() => toggleSort('date')} className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer">
                  일정일 <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-4 py-3 font-semibold whitespace-nowrap">
                <button type="button" onClick={() => toggleSort('source')} className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer">
                  출처 <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-4 py-3 font-semibold whitespace-nowrap">
                <button type="button" onClick={() => toggleSort('region')} className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer">
                  지역 <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-4 py-3 font-semibold whitespace-nowrap">
                <button type="button" onClick={() => toggleSort('category')} className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer">
                  공급유형 <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-4 py-3 font-semibold whitespace-nowrap">상태</th>
              <th className="px-4 py-3 font-semibold">
                <button type="button" onClick={() => toggleSort('title')} className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer">
                  단지 / 공고명 <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-4 py-3 font-semibold whitespace-nowrap">접수 · 발표 기간</th>
              <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">바로가기</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageItems.map((item) => {
              return (
                <tr key={item.id} className="hover:bg-blue-50/30 transition-colors">
                  <td className="px-4 py-3 font-mono text-slate-800 tabular-nums whitespace-nowrap">
                    {item.date}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="inline-flex items-center" title={item.source}>
                      <SourceLogo source={item.source} size="sm" />
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{item.region}</td>
                  <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{item.category}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`font-medium ${
                        item.status === '당첨자발표'
                          ? 'text-red-700'
                          : item.status === '접수' || item.status === '청약접수'
                            ? 'text-emerald-700'
                            : 'text-slate-600'
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 max-w-[420px]">
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className="text-left font-semibold text-slate-900 hover:text-blue-700 hover:underline cursor-pointer line-clamp-1"
                    >
                      {item.title}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                    {item.period}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100 hover:text-blue-700 transition-colors"
                    >
                      열기 <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between border-t border-slate-200/80 bg-slate-50/80 px-4 py-3 text-xs text-slate-600">
        <span className="tabular-nums">
          전체 {sortedItems.length.toLocaleString()}건 중{' '}
          {((safePage - 1) * pageSize + 1).toLocaleString()}–
          {Math.min(safePage * pageSize, sortedItems.length).toLocaleString()}건 표시
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition-colors cursor-pointer"
          >
            이전
          </button>
          <span className="tabular-nums font-medium text-slate-800">
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition-colors cursor-pointer"
          >
            다음
          </button>
        </div>
      </div>
    </div>
  );
}
