import {ChevronLeft, ChevronRight, Download, Search, X} from 'lucide-react';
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
      {/* Top emphasized Today summary + secondary additive breakdown */}
      <div className="border border-slate-200 bg-white rounded-lg overflow-hidden">
        <div className="border-b border-blue-100 bg-blue-50/70 px-5 py-4 flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-blue-800">
              오늘 일정 ({todayIso})
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-2.5 tabular-nums">
              <span className="text-3xl font-bold tracking-tight text-blue-700">
                {todayCount.toLocaleString()}
              </span>
              <span className="text-sm font-semibold text-blue-900">건</span>
              <span className="text-xs text-slate-600 ml-1">
                청약홈 {todayAhCount.toLocaleString()}건 · LH 청약플러스 {todayLhCount.toLocaleString()}건
              </span>
            </div>
          </div>

          {fetchedAt && (
            <span className="text-xs text-slate-500 tabular-nums">
              수집 시각 {fetchedAt}
            </span>
          )}
        </div>

        <div className="px-5 py-2.5 bg-white flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs tabular-nums">
          <div className="flex items-baseline gap-1.5">
            <span className="text-slate-500">청약홈(아파트)</span>
            <span className="text-sm font-bold text-blue-700">{ahCount.toLocaleString()}건</span>
          </div>
          <span aria-hidden="true" className="text-slate-400 font-bold">+</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-slate-500">LH 청약플러스(접수)</span>
            <span className="text-sm font-bold text-teal-700">{lhCount.toLocaleString()}건</span>
          </div>
          <span aria-hidden="true" className="text-slate-400 font-bold">=</span>
          <div className="flex items-baseline gap-1.5">
            <span className="font-medium text-slate-600">조회된 전체 일정</span>
            <span className="text-sm font-bold text-slate-900">{totalCount.toLocaleString()}건</span>
          </div>
        </div>
      </div>

      {/* Workspace toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-white rounded-lg px-4 py-3">
        {/* Left: Month navigation + Source segmented control */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={() => onMonthStep(-1)}
              aria-label="이전 달"
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-white rounded-l-md transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-3 text-sm font-semibold text-slate-900 tabular-nums whitespace-nowrap shrink-0">
              {year}년 {String(month).padStart(2, '0')}월
            </span>
            <button
              type="button"
              onClick={() => onMonthStep(1)}
              aria-label="다음 달"
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-white rounded-r-md transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onResetTodayMonth}
            className="px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            이번 달
          </button>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="group" aria-label="출처 필터">
            {(['ALL', 'LH 청약플러스', '청약홈'] as const).map((src) => {
              const active = sourceFilter === src;
              return (
                <button
                  key={src}
                  type="button"
                  onClick={() => onSourceFilterChange(src)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {src === 'ALL' ? '전체 출처' : src}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Dropdowns, search, CSV export */}
        <div className="flex flex-wrap items-center gap-2.5 flex-1 justify-end">
          <select
            aria-label="지역 선택"
            value={regionFilter}
            onChange={(e) => onRegionFilterChange(e.target.value)}
            className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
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
            className="h-9 max-w-[190px] rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="ALL">전체 유형</option>
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="relative min-w-[200px] max-w-[260px] flex-1 sm:flex-initial">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="단지명 · 공고명 검색"
              aria-label="단지명 또는 공고명 검색"
              className="h-9 w-full rounded-md border border-slate-200 bg-white pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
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

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                onSourceFilterChange('ALL');
                onRegionFilterChange('ALL');
                onCategoryFilterChange('ALL');
                onSearchQueryChange('');
              }}
              className="px-2.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              필터 초기화
            </button>
          )}

          <button
            type="button"
            onClick={onExportCsv}
            disabled={totalCount === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            CSV 다운로드
          </button>
        </div>
      </div>
    </section>
  );
}
