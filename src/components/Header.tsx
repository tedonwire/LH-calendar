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
          className="hidden md:flex items-center gap-1 p-1 rounded-lg bg-slate-100/90 border border-slate-200/80"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`px-3.5 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isActive
                    ? 'bg-white text-blue-700 font-bold shadow-xs border border-blue-100'
                    : 'text-slate-600 font-medium border border-transparent hover:text-slate-900 hover:bg-white/60'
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
      <nav aria-label="모바일 메뉴" className="flex md:hidden border-t border-slate-100 px-3 py-2 bg-slate-50/70 overflow-x-auto gap-1.5">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`px-3 py-1.5 text-xs rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-white text-blue-700 font-bold border border-blue-200/80 shadow-xs'
                  : 'text-slate-600 font-medium border border-transparent hover:bg-white/70 hover:text-slate-900'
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
