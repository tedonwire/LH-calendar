import {RefreshCw} from 'lucide-react';

export type ActiveTab = 'within10' | 'upcoming' | 'calendar' | 'table' | 'python';

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onRefresh: () => void;
  isLoading: boolean;
}

const NAV_ITEMS: Array<{id: ActiveTab; label: string}> = [
  {id: 'within10', label: '10일 내 청약일정'},
  {id: 'upcoming', label: '일자별 상세 보기'},
  {id: 'calendar', label: '월간 캘린더'},
  {id: 'table', label: '통합 일정표'},
  {id: 'python', label: 'Streamlit 코드'},
];

export function Header({activeTab, onTabChange, onRefresh, isLoading}: HeaderProps) {
  return (
    <header className="border-b border-slate-200/90 bg-white shadow-[0_1px_4px_rgba(15,23,42,0.06)] md:sticky md:top-0 md:z-30 md:bg-white/95 md:backdrop-blur-xs">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-6 px-4 sm:px-6">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onTabChange('within10');
          }}
          className="text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          청약 캘린더
        </a>

        <nav
          aria-label="주요 메뉴"
          className="hidden md:flex items-center gap-2"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`px-3.5 py-1.5 text-xs rounded-lg border transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isActive
                    ? 'bg-blue-700 text-white font-bold border-blue-800 shadow-[0_3px_8px_rgba(29,78,216,0.28)]'
                    : 'bg-white text-slate-700 font-semibold border-slate-200/90 shadow-xs hover:text-slate-900 hover:border-slate-300 hover:shadow-sm'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 sm:px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            {isLoading ? '수집 중' : '실시간 새로고침'}
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <nav aria-label="모바일 메뉴" className="flex md:hidden border-t border-slate-100 px-3 py-2 bg-slate-50/70 overflow-x-auto gap-2">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`px-3 py-1.5 text-xs rounded-lg border whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                isActive
                  ? 'bg-blue-700 text-white font-bold border-blue-800 shadow-[0_3px_8px_rgba(29,78,216,0.28)]'
                  : 'bg-white text-slate-700 font-semibold border-slate-200/90 shadow-xs hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
