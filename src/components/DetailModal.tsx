import {ExternalLink, Loader2, X} from 'lucide-react';
import {useEffect, useState} from 'react';
import type {ApplyHomeDetailResponse, SubscriptionItem} from '../types/subscription';
import {SourceLogo} from './SourceLogo';

interface DetailModalProps {
  item: SubscriptionItem | null;
  onClose: () => void;
}

export function DetailModal({item, onClose}: DetailModalProps) {
  const [detail, setDetail] = useState<ApplyHomeDetailResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!item) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);

    if (item.source === '청약홈' && item.extra.houseManageNo && item.extra.pblancNo) {
      setLoading(true);
      setError(null);
      setDetail(null);
      const params = new URLSearchParams({
        houseManageNo: item.extra.houseManageNo,
        pblancNo: item.extra.pblancNo,
        houseSecd: item.extra.houseSecd || '01',
      });
      fetch(`/api/detail/applyhome?${params.toString()}`)
        .then(async (res) => {
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || '상세 정보를 불러오지 못했습니다.');
          setDetail(data as ApplyHomeDetailResponse);
        })
        .catch((err) => {
          setError(err instanceof Error ? err.message : '상세 조회 오류');
        })
        .finally(() => setLoading(false));
    } else {
      setDetail(null);
      setLoading(false);
      setError(null);
    }

    return () => window.removeEventListener('keydown', handleKey);
  }, [item, onClose]);

  if (!item) return null;

  const isAh = item.source === '청약홈';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-50/90 px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
              <SourceLogo source={item.source} size="sm" />
              <span className={`font-semibold ${isAh ? 'text-blue-700' : 'text-teal-700'}`}>
                {item.source}
              </span>
              <span aria-hidden="true">·</span>
              <span>{item.region}</span>
              <span aria-hidden="true">·</span>
              <span>{item.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-slate-700">{item.status}</span>
            </div>
            <h3 id="detail-modal-title" className="mt-1.5 text-base font-bold text-slate-900 leading-snug">
              {item.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="상세 창 닫기"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border border-slate-200/90 rounded-lg bg-slate-50/60 p-3.5 text-xs">
            <div>
              <div className="text-slate-500">기준 일정일</div>
              <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">{item.date}</div>
            </div>
            <div>
              <div className="text-slate-500">접수 · 발표 기간</div>
              <div className="mt-0.5 font-semibold text-slate-900 tabular-nums">{item.period}</div>
            </div>
            <div>
              <div className="text-slate-500">공고 분류</div>
              <div className="mt-0.5 font-semibold text-slate-900">{item.menuGroup}</div>
            </div>
          </div>

          {isAh ? (
            loading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-blue-700" />
                청약홈 입주자모집공고 상세 내역을 불러오는 중입니다...
              </div>
            ) : error ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                {error}
              </div>
            ) : detail && detail.rows.length > 0 ? (
              <div className="border border-slate-200/90 rounded-lg overflow-hidden">
                <table className="w-full border-collapse text-xs">
                  <tbody className="divide-y divide-slate-100">
                    {detail.rows.map((row, idx) => (
                      <tr key={idx} className={idx === 0 ? 'bg-slate-50 font-semibold' : 'bg-white'}>
                        {row.cells.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-3.5 py-2.5 align-top ${
                              cIdx === 0 && row.cells.length > 1
                                ? 'w-32 bg-slate-50/70 font-medium text-slate-600'
                                : 'text-slate-800'
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-slate-500">상세 표 정보가 제공되지 않는 공고입니다. 아래 원문 링크를 이용해 주세요.</p>
            )
          ) : (
            <div className="rounded-lg border border-slate-200/90 bg-white p-4 text-xs text-slate-600 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">LH 공고 ID</span>
                <span className="font-mono font-medium text-slate-900">{item.extra.panId || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">공고 게시일</span>
                <span className="font-mono font-medium text-slate-900 tabular-nums">{item.extra.panDt || '-'}</span>
              </div>
              <p className="pt-2 border-t border-slate-100 text-slate-500 leading-relaxed">
                LH 청약플러스 공고 상세 페이지에서 모집공고문 PDF, 평면도 및 공급세대수 등 전체 원문을 바로 확인하실 수 있습니다.
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50/90 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            닫기
          </button>
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors"
          >
            {isAh ? '청약홈에서 확인' : 'LH 공고문 바로가기'}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
