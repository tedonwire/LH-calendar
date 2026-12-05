import {ChevronLeft, ChevronRight, Download, RotateCcw, Search, X} from 'lucide-react';
import type {SubscriptionSource} from '../types/subscription';

interface FilterBarProps {
  year: number;
  month: number;
  onMonthStep: (delta: number) => void;
  onResetTodayMonth: () => void;
  sourceFilter: 'ALL' | SubscriptionSource;
  onSourceFilterChange: (val: 'ALL' | SubscriptionSource) => void;
  regionFilter: string;
  onRegionFilterChange: (val: string) => void;
  categoryFilter: string;
  onCategoryFilterChange: (val: string) => void;
  searchQuery: string;
  onSearchQueryChange: (val: string) => void;
  availableRegions: string[];
  availableCategories: string[];
  onExportCsv: () => void;
  totalCount: number;
  ahCount: number;
  lhCount: number;
  todayCount: number;
  todayAhCount: number;
  todayLhCount: number;
  todayIso: string;
  fetchedAt?: string;
}

export function FilterBar({
  year,
  month,
  onMonthStep,
  onResetTodayMonth,
  sourceFilter,
  onSourceFilterChange,
  regionFilter,
  onRegionFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  searchQuery,
  onSearchQueryChange,
  availableRegions,
  availableCategories,
  onExportCsv,
  totalCount,
  ahCount,
  lhCount,
  todayCount,
  todayAhCount,
  todayLhCount,
  todayIso,
  fetchedAt,
}: FilterBarProps) {
  const hasFilters =
    sourceFilter !== 'ALL' || regionFilter !== 'ALL' || categoryFilter !== 'ALL' || searchQuery.trim() !== '';

  return (
    <section aria-label="조회 요약 및 필터" className="space-y-3">
      {/* Unified Summary & Toolbar Card */}
      <div className="border border-slate-200/90 bg-white rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        {/* Top emphasized Today summary */}
        <div className="border-b border-slate-200/80 bg-gradient-to-r from-blue-50/90 via-sky-50/45 to-white px-5 py-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-blue-800 tracking-tight">
              오늘 일정 <span className="font-mono font-medium text-blue-700/80 tabular-nums ml-1">{todayIso}</span>
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-2.5 tabular-nums">
              <span className="text-3xl sm:text-[34px] font-extrabold tracking-tight leading-none text-blue-700">
                {todayCount.toLocaleString()}
              </span>
              <span className="text-sm font-bold text-slate-900">건</span>
              <span className="text-xs text-slate-600 ml-1">
                청약홈 <strong className="font-semibold text-blue-700">{todayAhCount.toLocaleString()}</strong>건
                <span className="mx-1.5 text-slate-300" aria-hidden="true">|</span>
                LH 청약플러스 <strong className="font-semibold text-teal-700">{todayLhCount.toLocaleString()}</strong>건
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-1 text-xs tabular-nums">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="text-slate-700 font-medium">
                조회된 전체 일정 <strong className="font-bold text-slate-900">{totalCount.toLocaleString()}건</strong>
              </span>
              <span aria-hidden="true" className="text-slate-400 font-bold">=</span>
              <span className="text-slate-500">
                청약홈(아파트) <strong className="font-bold text-blue-700">{ahCount.toLocaleString()}건</strong>
              </span>
              <span aria-hidden="true" className="text-slate-400 font-bold">+</span>
              <span className="text-slate-500">
                LH 청약플러스(접수) <strong className="font-bold text-teal-700">{lhCount.toLocaleString()}건</strong>
              </span>
            </div>
            <span className="text-[11px] text-slate-400">
              {year}년 {String(month).padStart(2, '0')}월 조회 기준{fetchedAt ? ` · 수집 시각 ${fetchedAt}` : ''}
            </span>
          </div>
        </div>

        {/* Integrated Workspace Filter Toolbar */}
        <div className="px-4 sm:px-5 py-3 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Month stepper & Source filter */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50/70">
              <button
                type="button"
                onClick={() => onMonthStep(-1)}
                aria-label="이전 달"
                className="p-2 text-slate-600 hover:text-slate-900 hover:bg-white rounded-l-lg transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-3 text-xs sm:text-sm font-bold text-slate-900 tabular-nums whitespace-nowrap shrink-0">
                {year}년 {String(month).padStart(2, '0')}월
              </span>
              <button
                type="button"
                onClick={() => onMonthStep(1)}
                aria-label="다음 달"
                className="p-2 text-slate-600 hover:text-slate-900 hover:bg-white rounded-r-lg transition-colors cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={onResetTodayMonth}
              className="h-9 px-3 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              이번 달
            </button>

            <div className="flex items-center gap-1 p-1 bg-slate-100/90 rounded-lg" role="group" aria-label="출처 필터">
              {(['ALL', 'LH 청약플러스', '청약홈'] as const).map((src) => {
                const active = sourceFilter === src;
                return (
                  <button
                    key={src}
                    type="button"
                    onClick={() => onSourceFilterChange(src)}
                    className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {src === 'ALL' ? '전체 출처' : src}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Region, Category, Search, Export */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 lg:justify-end">
            <select
              aria-label="지역 선택"
              value={regionFilter}
              onChange={(e) => onRegionFilterChange(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
            >
              <option value="ALL">서울 · 경기 전체</option>
              {availableRegions.map((reg) => (
                <option key={reg} value={reg}>
                  {reg}
                </option>
              ))}
            </select>

            <select
              aria-label="공급유형 선택"
              value={categoryFilter}
              onChange={(e) => onCategoryFilterChange(e.target.value)}
              className="h-9 sm:max-w-[180px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
            >
              <option value="ALL">전체 유형</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <div className="relative col-span-2 sm:min-w-[200px] sm:max-w-[240px] sm:flex-initial">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                placeholder="단지명 · 공고명 검색"
                aria-label="단지명 또는 공고명 검색"
                className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchQueryChange('')}
                  aria-label="검색어 지우기"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="col-span-2 flex items-center justify-end gap-2">
              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    onSourceFilterChange('ALL');
                    onRegionFilterChange('ALL');
                    onCategoryFilterChange('ALL');
                    onSearchQueryChange('');
                  }}
                  className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  초기화
                </button>
              )}

              <button
                type="button"
                onClick={onExportCsv}
                disabled={totalCount === 0}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                CSV 다운로드
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
