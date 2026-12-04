export type SubscriptionSource = '청약홈' | 'LH 청약플러스';

export interface SubscriptionExtra {
  houseManageNo?: string;
  pblancNo?: string;
  houseSecd?: string;
  rceptSe?: string;
  panId?: string;
  panDt?: string;
}

export interface SubscriptionItem {
  id: string;
  source: SubscriptionSource;
  date: string; // YYYY-MM-DD
  day: number;
  title: string;
  region: string;
  category: string;
  menuGroup: string;
  status: string;
  period: string;
  url: string;
  extra: SubscriptionExtra;
}

export interface SourceError {
  source: SubscriptionSource;
  message: string;
}

export interface CalendarResponse {
  year: number;
  month: number;
  fetchedAt: string;
  holidays: Record<string, string>;
  items: SubscriptionItem[];
  sourceErrors: SourceError[];
}

export interface ApplyHomeDetailRow {
  cells: string[];
}

export interface ApplyHomeDetailResponse {
  title: string;
  rows: ApplyHomeDetailRow[];
  officialUrl: string;
}

export interface PythonBundleFile {
  filename: string;
  description: string;
  content: string;
}
