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
    <header className="border-b border-slate-200/90 bg-white md:sticky md:top-0 md:z-30 md:bg-white/95 md:backdrop-blur-xs">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6">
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

        <nav aria-label="주요 메뉴" className="hidden md:flex h-full items-stretch gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`relative inline-flex items-center px-0.5 text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-xs ${
                  isActive ? 'text-blue-700 font-semibold' : 'text-slate-600 font-medium hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700 rounded-full"
                  />
                )}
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
      <nav aria-label="모바일 메뉴" className="flex md:hidden border-t border-slate-100 px-4 overflow-x-auto gap-5">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`py-2.5 text-xs whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                isActive
                  ? 'border-blue-700 text-blue-700 font-semibold'
                  : 'border-transparent text-slate-600 font-medium hover:text-slate-900'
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
