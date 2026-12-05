import type {SubscriptionSource} from '../types/subscription';

interface SourceLogoProps {
  source: SubscriptionSource;
  size?: 'xs' | 'sm' | 'md';
}

const LH_HEIGHT_MAP = {
  xs: 'h-3.5',
  sm: 'h-4',
  md: 'h-5',
};

// 청약Home 로고는 가로 비율이 길어 LH 로고 대비 60% 높이(12px/10px/8px)로 축소 표시
const AH_HEIGHT_MAP = {
  xs: 'h-2',
  sm: 'h-2.5',
  md: 'h-3',
};

const LOGO_SRC_MAP: Record<SubscriptionSource, string> = {
  청약홈: '/assets/logos/applyhome_logo.png',
  'LH 청약플러스': '/assets/logos/lh_logo.png',
};

export function SourceLogo({source, size = 'sm'}: SourceLogoProps) {
  const heightCls = source === '청약홈' ? AH_HEIGHT_MAP[size] : LH_HEIGHT_MAP[size];
  const src = LOGO_SRC_MAP[source];

  return (
    <img
      src={src}
      alt={`${source} 로고`}
      referrerPolicy="no-referrer"
      className={`${heightCls} w-auto object-contain shrink-0 inline-block rounded-xs bg-white px-0.5`}
    />
  );
}
