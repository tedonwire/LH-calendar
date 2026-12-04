import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {createServer as createViteServer} from 'vite';
import type {
  ApplyHomeDetailResponse,
  ApplyHomeDetailRow,
  CalendarResponse,
  PythonBundleFile,
  SourceError,
  SubscriptionItem,
} from './src/types/subscription.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

// 청약홈 '아파트' 공급유형 코드 (오피스텔/도시형/민간임대 '05', 공공지원민간임대 '04' 제외)
const APPLYHOME_APT_TYPE_MAP: Record<string, string> = {
  '01': 'APT 특별공급',
  '02': 'APT 1순위',
  '03': 'APT 2순위',
  '06': 'APT 무순위',
  '07': 'APT 불법행위재공급',
  '08': '민간사전청약 APT 특별공급',
  '09': '민간사전청약 APT 1순위',
  '10': '민간사전청약 APT 2순위',
  '11': 'APT 임의공급',
};

const TARGET_APPLYHOME_REGIONS = new Set(['서울', '경기']);
const TARGET_LH_MENUS = new Set(['임대주택', '분양주택']);

function extractLhTargetRegion(codeStr?: string | null): string | null {
  if (!codeStr) return null;
  const codes = String(codeStr)
    .split(/[|,]+/)
    .map((c) => c.trim())
    .filter(Boolean);
  const hasSeoul = codes.includes('11');
  const hasGyeonggi = codes.includes('41');
  if (!hasSeoul && !hasGyeonggi) return null;

  const isMultiNationwide = codes.length > 3;
  if (hasSeoul && hasGyeonggi) {
    return isMultiNationwide ? '서울·경기 (전국)' : '서울, 경기';
  }
  if (hasSeoul) {
    return isMultiNationwide ? '서울 (전국)' : '서울';
  }
  return isMultiNationwide ? '경기 (전국)' : '경기';
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchApplyHomeCalendar(
  year: number,
  month: number,
): Promise<{items: SubscriptionItem[]; holidays: Record<string, string>}> {
  const ym = `${year}${String(month).padStart(2, '0')}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch('https://www.applyhome.co.kr/ai/aib/selectSubscrptCalender.do', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        'Content-Type': 'application/json; charset=utf-8',
        'X-Requested-With': 'XMLHttpRequest',
        Referer: 'https://www.applyhome.co.kr/ai/aib/selectSubscrptCalenderView.do',
      },
      body: JSON.stringify({inqirePd: ym}),
    });
    if (!res.ok) {
      throw new Error(`청약홈 응답 오류 (HTTP ${res.status})`);
    }
    const raw = (await res.json()) as {
      schdulList?: Array<Record<string, unknown>>;
    };

    const items: SubscriptionItem[] = [];
    const holidays: Record<string, string> = {};

    for (const row of raw.schdulList || []) {
      const inDate = String(row.IN_DATE ?? '');
      if (inDate.length !== 8) continue;
      const isoDate = `${inDate.slice(0, 4)}-${inDate.slice(4, 6)}-${inDate.slice(6, 8)}`;
      const day = Number(inDate.slice(6, 8));

      if (row.RESTDE_AT === 'Y') {
        const rm = String(row.RM ?? '공휴일').trim() || '공휴일';
        holidays[isoDate] = rm;
        continue;
      }

      const rceptSe = String(row.RCEPT_SE ?? '');
      const aptCategory = APPLYHOME_APT_TYPE_MAP[rceptSe];
      if (!aptCategory) continue;

      const region = String(row.SUBSCRPT_AREA_CODE_NM ?? '').trim();
      if (!TARGET_APPLYHOME_REGIONS.has(region)) continue;

      const hmno = row.HOUSE_MANAGE_NO;
      const pbno = row.PBLANC_NO;
      const secd = String(row.HOUSE_SECD ?? '01');
      const houseNm = String(row.HOUSE_NM ?? '').trim();
      if (!houseNm || hmno === null || hmno === undefined || pbno === null || pbno === undefined) {
        continue;
      }

      items.push({
        id: `AH-${hmno}-${pbno}-${rceptSe}-${inDate}`,
        source: '청약홈',
        date: isoDate,
        day,
        title: houseNm,
        region,
        category: aptCategory,
        menuGroup: '아파트',
        status: '접수',
        period: isoDate,
        url: 'https://www.applyhome.co.kr/ai/aib/selectSubscrptCalenderView.do',
        extra: {
          houseManageNo: String(hmno),
          pblancNo: String(pbno),
          houseSecd: secd,
          rceptSe,
        },
      });
    }

    return {items, holidays};
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLhDayDetail(year: number, month: number, day: number): Promise<Array<Record<string, unknown>>> {
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  const panDt = `${year}${mm}${dd}`;
  const body = new URLSearchParams({
    selectYear: String(year),
    selectMonth: mm,
    calSrchType: '',
    panDt,
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch('https://apply.lh.or.kr/lhapply/apply/sc/detail.do', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'X-Requested-With': 'XMLHttpRequest',
        Referer: 'https://apply.lh.or.kr/lhapply/apply/sc/list.do',
      },
      body: body.toString(),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {panList?: Array<Record<string, unknown>>};
    return Array.isArray(data.panList) ? data.panList : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLhCalendar(year: number, month: number): Promise<SubscriptionItem[]> {
  const mm = String(month).padStart(2, '0');
  const ym = `${year}${mm}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  let activeDays: number[] = [];
  try {
    const listRes = await fetch('https://apply.lh.or.kr/lhapply/apply/sc/list.do', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      },
      body: new URLSearchParams({selectYear: String(year), selectMonth: mm}).toString(),
    });
    if (!listRes.ok) {
      throw new Error(`LH 청약플러스 응답 오류 (HTTP ${listRes.status})`);
    }
    const html = await listRes.text();
    const cellRegex = new RegExp(`<td[^>]*id="(${ym}\\d{2})"[^>]*>([\\s\\S]*?)</td>`, 'g');
    let match: RegExpExecArray | null;
    while ((match = cellRegex.exec(html)) !== null) {
      if (match[2].includes('<li')) {
        activeDays.push(Number(match[1].slice(6, 8)));
      }
    }
  } finally {
    clearTimeout(timer);
  }

  if (activeDays.length === 0) {
    const lastDay = new Date(year, month, 0).getDate();
    activeDays = Array.from({length: lastDay}, (_, i) => i + 1);
  }

  const items: SubscriptionItem[] = [];
  const concurrency = 8;
  for (let i = 0; i < activeDays.length; i += concurrency) {
    const batch = activeDays.slice(i, i + concurrency);
    const results = await Promise.all(
      batch.map(async (day) => ({
        day,
        rows: await fetchLhDayDetail(year, month, day),
      })),
    );

    for (const {day, rows} of results) {
      const dd = String(day).padStart(2, '0');
      const isoDate = `${year}-${mm}-${dd}`;
      const panDt = `${year}${mm}${dd}`;

      for (const row of rows) {
        const menuGroup = String(row.menuNm ?? '').trim();
        if (!TARGET_LH_MENUS.has(menuGroup)) continue;

        // 당첨자발표일(pzwrAncDt == panDt) 제외 및 구분이 '접수'인 항목만 수집
        if (String(row.pzwrAncDt ?? '') === panDt) continue;
        const status = String(row.panSs ?? '').trim();
        if (status !== '접수') continue;

        const regionLabel = extractLhTargetRegion(row.cnpCdListCts as string | null);
        if (!regionLabel) continue;

        const panId = String(row.panId ?? '');
        const panNm = decodeHtmlEntities(String(row.panNm ?? ''));
        if (!panNm) continue;

        const stDt = String(row.acpStDttm ?? '').trim();
        const edDt = String(row.acpEdDttm ?? '').trim();
        const period =
          stDt || edDt
            ? `${stDt} ~ ${edDt}`.replace(/^\s*~\s*|\s*~\s*$/g, '')
            : isoDate;

        const ccr = String(row.ccrCnntSysDsCd ?? '');
        const upp = String(row.uppAisTpCd ?? '');
        const ais = String(row.aisTpCd ?? '');
        const mi = String(row.mi ?? '1026');

        const detailUrl =
          `https://apply.lh.or.kr/lhapply/apply/wt/wrtanc/selectWrtancInfo.do` +
          `?panId=${encodeURIComponent(panId)}` +
          `&ccrCnntSysDsCd=${encodeURIComponent(ccr)}` +
          `&uppAisTpCd=${encodeURIComponent(upp)}` +
          `&aisTpCd=${encodeURIComponent(ais)}` +
          `&mi=${encodeURIComponent(mi)}`;

        items.push({
          id: `LH-${panId}-${panDt}-${status}`,
          source: 'LH 청약플러스',
          date: isoDate,
          day,
          title: panNm,
          region: regionLabel,
          category: String(row.aisTpCdNm ?? menuGroup),
          menuGroup,
          status,
          period,
          url: detailUrl,
          extra: {
            panId,
            panDt: String(row.panDtNm ?? ''),
          },
        });
      }
    }
  }

  return items;
}

const cache = new Map<string, {expiresAt: number; data: CalendarResponse}>();
const CACHE_TTL_MS = 5 * 60 * 1000;

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.get('/api/calendar', async (req, res) => {
    const now = new Date();
    const year = Number(req.query.year ?? now.getFullYear());
    const month = Number(req.query.month ?? now.getMonth() + 1);
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';

    if (!Number.isInteger(year) || year < 2018 || year > 2035 || !Number.isInteger(month) || month < 1 || month > 12) {
      res.status(400).json({error: '유효하지 않은 연도 또는 월입니다.'});
      return;
    }

    const cacheKey = `${year}-${String(month).padStart(2, '0')}`;
    const cached = cache.get(cacheKey);
    if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
      res.json(cached.data);
      return;
    }

    const [ahResult, lhResult] = await Promise.allSettled([
      fetchApplyHomeCalendar(year, month),
      fetchLhCalendar(year, month),
    ]);

    const sourceErrors: SourceError[] = [];
    let ahItems: SubscriptionItem[] = [];
    let holidays: Record<string, string> = {};
    let lhItems: SubscriptionItem[] = [];

    if (ahResult.status === 'fulfilled') {
      ahItems = ahResult.value.items;
      holidays = ahResult.value.holidays;
    } else {
      sourceErrors.push({
        source: '청약홈',
        message: ahResult.reason instanceof Error ? ahResult.reason.message : '청약홈 데이터를 불러오지 못했습니다.',
      });
    }

    if (lhResult.status === 'fulfilled') {
      lhItems = lhResult.value;
    } else {
      sourceErrors.push({
        source: 'LH 청약플러스',
        message: lhResult.reason instanceof Error ? lhResult.reason.message : 'LH 청약플러스 데이터를 불러오지 못했습니다.',
      });
    }

    const items = [...ahItems, ...lhItems].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      if (a.source !== b.source) return a.source.localeCompare(b.source);
      return a.title.localeCompare(b.title);
    });

    const responseData: CalendarResponse = {
      year,
      month,
      fetchedAt: new Date().toLocaleString('ko-KR', {timeZone: 'Asia/Seoul', hour12: false}),
      holidays,
      items,
      sourceErrors,
    };

    if (sourceErrors.length < 2) {
      cache.set(cacheKey, {expiresAt: Date.now() + CACHE_TTL_MS, data: responseData});
    }

    res.json(responseData);
  });

  app.get('/api/detail/applyhome', async (req, res) => {
    const houseManageNo = String(req.query.houseManageNo ?? '');
    const pblancNo = String(req.query.pblancNo ?? '');
    const houseSecd = String(req.query.houseSecd ?? '01');
    const validParam = /^[0-9A-Za-z_-]{1,32}$/;

    if (!validParam.test(houseManageNo) || !validParam.test(pblancNo) || !validParam.test(houseSecd)) {
      res.status(400).json({error: '올바르지 않은 공고 파라미터입니다.'});
      return;
    }

    let endpoint = '/ai/aia/selectPRMOLttotPblancDetailView.do';
    if (houseSecd === '01' || houseSecd === '09') {
      endpoint = '/ai/aia/selectAPTLttotPblancDetail.do';
    } else if (houseSecd === '04' || houseSecd === '06' || houseSecd === '11') {
      endpoint = '/ai/aia/selectAPTRemndrLttotPblancDetailView.do';
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const upstream = await fetch(`https://www.applyhome.co.kr${endpoint}`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'User-Agent': USER_AGENT,
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          Referer: 'https://www.applyhome.co.kr/ai/aib/selectSubscrptCalenderView.do',
        },
        body: new URLSearchParams({houseManageNo, pblancNo, houseSecd}).toString(),
      });

      if (!upstream.ok) {
        res.status(502).json({error: `청약홈 상세 조회 실패 (HTTP ${upstream.status})`});
        return;
      }

      const html = await upstream.text();
      const rows: ApplyHomeDetailRow[] = [];
      const trRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
      let trMatch: RegExpExecArray | null;
      while ((trMatch = trRegex.exec(html)) !== null) {
        const trBody = trMatch[1];
        const cells: string[] = [];
        const cellRegex = /<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi;
        let cellMatch: RegExpExecArray | null;
        while ((cellMatch = cellRegex.exec(trBody)) !== null) {
          const cleaned = decodeHtmlEntities(cellMatch[1].replace(/<[^>]+>/g, ' '));
          if (cleaned) cells.push(cleaned);
        }
        if (cells.length > 0) {
          rows.push({cells});
        }
      }

      const payload: ApplyHomeDetailResponse = {
        title: rows[0]?.cells[0] || '입주자모집공고 상세',
        rows: rows.slice(0, 30),
        officialUrl: 'https://www.applyhome.co.kr/ai/aib/selectSubscrptCalenderView.do',
      };
      res.json(payload);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : '상세 정보를 가져오는 중 오류가 발생했습니다.',
      });
    } finally {
      clearTimeout(timer);
    }
  });

  app.get('/api/python-files', (_req, res) => {
    const pyDir = path.resolve(__dirname, 'python_streamlit');
    const specs: Array<{filename: string; description: string}> = [
      {filename: 'app.py', description: 'Streamlit 메인 UI (월간 캘린더, 통합 일정표, 일자별 상세, CSV 다운로드)'},
      {filename: 'scrapers.py', description: 'LH 청약플러스 & 청약홈 실시간 병렬 수집 및 데이터 정규화 모듈'},
      {filename: 'requirements.txt', description: 'Python 패키지 의존성 (streamlit, pandas)'},
      {filename: 'README.md', description: '로컬 설치 및 실행 안내 문서'},
    ];

    const files: PythonBundleFile[] = specs
      .filter((s) => fs.existsSync(path.join(pyDir, s.filename)))
      .map((s) => ({
        filename: s.filename,
        description: s.description,
        content: fs.readFileSync(path.join(pyDir, s.filename), 'utf-8'),
      }));

    res.json({files});
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
