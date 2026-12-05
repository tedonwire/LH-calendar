from __future__ import annotations

import base64
import calendar
import html
import re
from datetime import date, timedelta
from pathlib import Path

import pandas as pd
import streamlit as st

from scrapers import fetch_unified_calendar

_APP_DIR = Path(__file__).resolve().parent


def _load_logo_data_uri(filename: str, fallback_path: Path) -> str:
    asset_path = _APP_DIR / "assets" / filename
    target = asset_path if asset_path.exists() else fallback_path
    if not target.exists():
        return ""
    encoded = base64.b64encode(target.read_bytes()).decode("ascii")
    return f"data:image/png;base64,{encoded}"


_APPLYHOME_DATA_URI = _load_logo_data_uri(
    "applyhome_logo.png",
    _APP_DIR.parent / "public" / "assets" / "logos" / "applyhome_logo.png",
)
_LH_DATA_URI = _load_logo_data_uri(
    "lh_logo.png",
    _APP_DIR.parent / "public" / "assets" / "logos" / "lh_logo.png",
)
_HIGHLIGHT_CHAR_DATA_URI = _load_logo_data_uri(
    "highlight_character.png",
    _APP_DIR.parent / "public" / "assets" / "logos" / "highlight_character.png",
)


def _source_logo_uri(source: str) -> str:
    return _APPLYHOME_DATA_URI if source == "청약홈" else _LH_DATA_URI


def _source_logo_img(source: str, height: int = 20) -> str:
    uri = _source_logo_uri(source)
    if not uri:
        return ""
    effective_height = max(8, round(height * 0.6)) if source == "청약홈" else height
    alt = html.escape(f"{source} 로고")
    return (
        f'<img src="{uri}" alt="{alt}" '
        f'style="height:{effective_height}px;width:auto;object-fit:contain;display:inline-block;" />'
    )

st.set_page_config(
    page_title="청약 캘린더",
    page_icon="🏠",
    layout="wide",
)

def _compact_html(raw: str) -> str:
    return " ".join(line.strip() for line in raw.splitlines() if line.strip())


st.markdown(
    "\n".join(
        line.strip()
        for line in """
    <style>
    header[data-testid="stHeader"],
    [data-testid="stHeader"] {
        border-bottom: 1px solid rgba(148, 163, 184, 0.28) !important;
        box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08) !important;
        backdrop-filter: blur(8px) !important;
    }
    section[data-testid="stMain"]::before,
    section.main::before {
        content: "청약 캘린더";
        position: fixed;
        top: 0;
        height: 3.75rem;
        z-index: 999991;
        display: flex;
        align-items: center;
        padding-left: 1.5rem;
        font-size: 17px;
        font-weight: 800;
        letter-spacing: -0.02em;
        color: inherit;
        pointer-events: none;
        white-space: nowrap;
    }
    section[data-testid="stMain"]:has([data-testid="stExpandSidebarButton"])::before,
    .stApp:has([data-testid="stSidebar"][aria-expanded="false"]) section[data-testid="stMain"]::before,
    .stApp:has([data-testid="stSidebarCollapsedControl"]) section[data-testid="stMain"]::before,
    .stApp:has([data-testid="stSidebar"][aria-expanded="false"]) section.main::before {
        padding-left: 3.5rem;
    }
    @media (max-width: 767px) {
        section[data-testid="stMain"]::before,
        section.main::before {
            padding-left: 3.5rem;
        }
    }
    .block-container,
    .stMainBlockContainer {
        padding-top: 4.1rem !important;
        padding-bottom: 2rem !important;
    }
    .stElementContainer:has(> [data-testid="stMarkdownContainer"] style),
    .element-container:has(> div > style) {
        display: none !important;
        margin: 0 !important;
        padding: 0 !important;
    }
    .stApp [data-testid="stTabs"] [role="tablist"],
    .stApp [data-testid="stTabs"] [data-baseweb="tab-list"],
    .stApp .stTabs div[data-baseweb="tab-list"],
    div[data-baseweb="tab-list"] {
        gap: 6px !important;
        background: #f1f5f9 !important;
        padding: 5px !important;
        border-radius: 10px !important;
        border: 1px solid #e2e8f0 !important;
        overflow-x: auto !important;
        flex-wrap: nowrap !important;
    }
    .stApp [data-testid="stTabs"] button[role="tab"],
    .stApp [data-testid="stTabs"] button[data-baseweb="tab"],
    .stApp .stTabs button[data-baseweb="tab"],
    button[data-baseweb="tab"] {
        height: auto !important;
        padding: 7px 14px !important;
        border-radius: 7px !important;
        border: 1px solid transparent !important;
        background: transparent !important;
        color: #475569 !important;
        font-weight: 600 !important;
        font-size: 13px !important;
        white-space: nowrap !important;
        transition: background 0.15s ease, color 0.15s ease !important;
    }
    .stApp [data-testid="stTabs"] button[role="tab"] *,
    .stApp [data-testid="stTabs"] button[data-baseweb="tab"] p,
    .stApp .stTabs button[data-baseweb="tab"] p,
    button[data-baseweb="tab"] p {
        font-size: 13px !important;
        font-weight: inherit !important;
        color: inherit !important;
        margin: 0 !important;
    }
    .stApp [data-testid="stTabs"] button[role="tab"]:hover,
    .stApp [data-testid="stTabs"] button[data-baseweb="tab"]:hover,
    .stApp .stTabs button[data-baseweb="tab"]:hover,
    button[data-baseweb="tab"]:hover {
        color: #0f172a !important;
        background: rgba(255, 255, 255, 0.75) !important;
    }
    .stApp [data-testid="stTabs"] button[role="tab"][aria-selected="true"],
    .stApp [data-testid="stTabs"] button[data-baseweb="tab"][aria-selected="true"],
    .stApp .stTabs button[data-baseweb="tab"][aria-selected="true"],
    button[data-baseweb="tab"][aria-selected="true"] {
        background: #ffffff !important;
        color: #1d4ed8 !important;
        font-weight: 700 !important;
        border-color: #dbeafe !important;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08) !important;
    }
    .stApp [data-testid="stTabs"] button[role="tab"][aria-selected="true"] *,
    .stApp [data-testid="stTabs"] button[data-baseweb="tab"][aria-selected="true"] p {
        color: #1d4ed8 !important;
    }
    .stApp [data-testid="stTabs"] [data-baseweb="tab-highlight"],
    .stApp [data-testid="stTabs"] [data-baseweb="tab-border"],
    .stApp .stTabs [data-baseweb="tab-highlight"],
    .stApp .stTabs [data-baseweb="tab-border"],
    div[data-baseweb="tab-highlight"],
    div[data-baseweb="tab-border"] {
        display: none !important;
        height: 0 !important;
        background: transparent !important;
    }
    .cal-grid {
        display: grid;
        grid-template-columns: repeat(7, minmax(0, 1fr));
        border-top: 1px solid #e2e8f0;
        border-left: 1px solid #e2e8f0;
        background: #ffffff;
    }
    .cal-head {
        padding: 10px 12px;
        font-size: 13px;
        font-weight: 700;
        text-align: center;
        background: #f8fafc;
        border-right: 1px solid #e2e8f0;
        border-bottom: 1px solid #e2e8f0;
        color: #334155;
    }
    .cal-cell {
        min-height: 135px;
        padding: 8px;
        border-right: 1px solid #e2e8f0;
        border-bottom: 1px solid #e2e8f0;
        vertical-align: top;
        background: #ffffff;
    }
    .cal-cell.empty {
        background: #f8fafc;
    }
    .cal-cell.today {
        background: #eff6ff;
    }
    .cal-day-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 6px;
        font-size: 13px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
    }
    .cal-item {
        display: block;
        padding: 4px 6px;
        margin-bottom: 4px;
        border-radius: 4px;
        font-size: 11px;
        line-height: 1.35;
        text-decoration: none;
        border: 1px solid #e2e8f0;
        color: #0f172a;
        background: #f8fafc;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
    .cal-item.ah {
        background: #eff6ff;
        border-color: #bfdbfe;
        color: #1e3a8a;
    }
    .cal-item.lh {
        background: #f0fdfa;
        border-color: #99f6e4;
        color: #134e4a;
    }
    .w10-char-mobile {
        display: none;
    }
    .w10-star-desktop {
        display: inline;
        color: #f59e0b;
        margin-right: 5px;
    }
    .w10-mobile-hide {
        display: inline;
    }
    @media (max-width: 767px) {
        .w10-mobile-hide {
            display: none !important;
        }
        .w10-star-desktop {
            display: none !important;
        }
        .w10-char-mobile {
            display: block !important;
        }
    }
    </style>
    """.splitlines()
        if line.strip()
    ),
    unsafe_allow_html=True,
)


@st.cache_data(ttl=300, show_spinner="서울·경기 청약 일정을 수집하는 중입니다...")
def load_calendar_data(year: int, month: int) -> dict:
    return fetch_unified_calendar(year, month)


def _apply_sidebar_filters(
    df: pd.DataFrame,
    sources: list[str],
    sel_region: str,
    sel_categories: list[str],
    keyword: str,
) -> pd.DataFrame:
    if df.empty:
        return df
    out = df.copy()
    if sources:
        out = out[out["source"].isin(sources)]
    if sel_region in ("서울", "경기"):
        out = out[out["region"].str.contains(sel_region, na=False)]
    if sel_categories:
        out = out[out["category"].isin(sel_categories)]
    if keyword.strip():
        kw = keyword.strip()
        mask = (
            out["title"].str.contains(kw, case=False, na=False)
            | out["region"].str.contains(kw, case=False, na=False)
            | out["category"].str.contains(kw, case=False, na=False)
        )
        out = out[mask]
    return out


def _sort_priority_df(df: pd.DataFrame, date_col: str | None = None) -> pd.DataFrame:
    if df.empty:
        return df
    sorted_df = df.copy()
    sorted_df["_is_nationwide_or_rolling"] = (
        sorted_df["region"].astype(str).str.contains("전국", na=False)
        | sorted_df["title"].astype(str).str.contains("전국|수시모집", regex=True, na=False)
        | sorted_df["category"].astype(str).str.contains("수시모집", na=False)
    )
    sorted_df["_is_nationwide"] = (
        sorted_df["region"].astype(str).str.contains("전국", na=False)
        | sorted_df["title"].astype(str).str.contains("전국", na=False)
    )
    sorted_df["_is_rolling"] = (
        sorted_df["title"].astype(str).str.contains("수시모집", na=False)
        | sorted_df["category"].astype(str).str.contains("수시모집", na=False)
    )
    sort_cols = (
        [date_col] if date_col else []
    ) + ["_is_nationwide_or_rolling", "_is_nationwide", "_is_rolling", "source", "title"]
    return sorted_df.sort_values(by=sort_cols, ascending=[True] * len(sort_cols))


def _extract_start_date(period: str, fallback_date: str) -> str:
    head = str(period or "").split("~")[0].strip().replace(".", "-")
    m = re.search(r"\d{4}-\d{2}-\d{2}", head)
    return m.group(0) if m else str(fallback_date)


def build_within_10_df(
    today_dt: date,
    sources: list[str],
    sel_region: str,
    sel_categories: list[str],
    keyword: str,
) -> pd.DataFrame:
    end_dt = today_dt + timedelta(days=10)
    months_to_load = {(today_dt.year, today_dt.month), (end_dt.year, end_dt.month)}

    frames: list[pd.DataFrame] = []
    for y, m in sorted(months_to_load):
        month_data = load_calendar_data(y, m)
        if month_data["items"]:
            frames.append(pd.DataFrame(month_data["items"]))

    if not frames:
        return pd.DataFrame()

    combined = pd.concat(frames, ignore_index=True)
    combined = _apply_sidebar_filters(combined, sources, sel_region, sel_categories, keyword)
    if combined.empty:
        return combined

    combined["start_date"] = combined.apply(
        lambda r: _extract_start_date(r.get("period", ""), r.get("date", "")),
        axis=1,
    )

    today_iso = today_dt.isoformat()
    end_iso = end_dt.isoformat()
    within = combined[(combined["start_date"] >= today_iso) & (combined["start_date"] <= end_iso)].copy()
    if within.empty:
        return within

    # 동일 공고/유형이 여러 날짜 칸에 걸쳐 중복 노출되지 않도록 시작일 기준으로 1건씩 정리
    def _dedupe_key(row: pd.Series) -> str:
        extra = row.get("extra") if isinstance(row.get("extra"), dict) else {}
        if row.get("source") == "LH 청약플러스":
            return f"LH:{extra.get('panId') or row.get('title')}"
        return f"AH:{extra.get('pblancNo') or row.get('title')}:{row.get('category')}"

    within["_dedupe_key"] = within.apply(_dedupe_key, axis=1)
    within = within.sort_values(by=["start_date", "date"]).drop_duplicates(subset=["_dedupe_key"], keep="first")
    return _sort_priority_df(within, date_col="start_date")


def render_calendar_html(year: int, month: int, df: pd.DataFrame, holidays: dict[str, str]) -> str:
    cal = calendar.Calendar(firstweekday=6)
    weeks = cal.monthdayscalendar(year, month)
    today_str = date.today().isoformat()

    by_day: dict[int, list[dict]] = {}
    if not df.empty:
        for rec in df.to_dict(orient="records"):
            by_day.setdefault(int(rec["day"]), []).append(rec)

    headers = ["일", "월", "화", "수", "목", "금", "토"]
    parts = ['<div class="cal-grid">']
    for idx, h in enumerate(headers):
        color = "#dc2626" if idx == 0 else ("#2563eb" if idx == 6 else "#334155")
        parts.append(f'<div class="cal-head" style="color:{color};">{h}</div>')

    for week in weeks:
        for col_idx, day in enumerate(week):
            if day == 0:
                parts.append('<div class="cal-cell empty"></div>')
                continue

            iso = f"{year}-{month:02d}-{day:02d}"
            holiday_name = holidays.get(iso, "")
            cls = "cal-cell today" if iso == today_str else "cal-cell"

            day_color = "#dc2626" if (col_idx == 0 or holiday_name) else ("#2563eb" if col_idx == 6 else "#0f172a")
            items = by_day.get(day, [])
            count_txt = f'<span style="font-size:11px;color:#64748b;font-weight:500;">{len(items)}건</span>' if items else ""
            holi_txt = f'<span style="font-size:11px;color:#dc2626;font-weight:500;">{html.escape(holiday_name)}</span>' if holiday_name else ""

            parts.append(f'<div class="{cls}">')
            parts.append(
                f'<div class="cal-day-row">'
                f'<span style="color:{day_color};">{day} {holi_txt}</span>'
                f'{count_txt}'
                f'</div>'
            )

            for item in items[:5]:
                src_cls = "ah" if item["source"] == "청약홈" else "lh"
                logo_img = _source_logo_img(str(item["source"]), height=13)
                title = html.escape(str(item["title"]))
                url = html.escape(str(item["url"]))
                tooltip = html.escape(f"{item['source']} · {item['region']} · {item['category']} · {item['title']}")
                parts.append(
                    f'<a class="cal-item {src_cls}" href="{url}" target="_blank" title="{tooltip}" '
                    f'style="display:flex;align-items:center;gap:5px;">'
                    f'<span style="flex-shrink:0;display:inline-flex;">{logo_img}</span>'
                    f'<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">{title}</span></a>'
                )

            if len(items) > 5:
                parts.append(
                    f'<div style="font-size:11px;color:#64748b;padding:2px 4px;">외 {len(items) - 5}건 더 있음</div>'
                )

            parts.append("</div>")

    parts.append("</div>")
    return "".join(parts)


def main() -> None:
    today = date.today()

    with st.sidebar:
        st.header("조회 조건")
        col_y, col_m = st.columns(2)
        with col_y:
            sel_year = st.number_input("연도", min_value=2020, max_value=2030, value=today.year, step=1)
        with col_m:
            sel_month = st.selectbox("월", list(range(1, 13)), index=today.month - 1, format_func=lambda m: f"{m}월")

        if st.button("실시간 데이터 새로고침", use_container_width=True, type="primary"):
            load_calendar_data.clear()

        data = load_calendar_data(int(sel_year), int(sel_month))
        raw_df = pd.DataFrame(data["items"])

        sources = st.multiselect(
            "출처",
            ["청약홈", "LH 청약플러스"],
            default=["청약홈", "LH 청약플러스"],
        )

        sel_region = st.radio("지역 세부 선택", ["서울 · 경기 전체", "서울", "경기"], horizontal=True)

        if not raw_df.empty:
            all_categories = sorted(raw_df["category"].dropna().unique().tolist())
        else:
            all_categories = []

        sel_categories = st.multiselect("세부 공급유형", all_categories, default=[])
        keyword = st.text_input("단지/공고명 검색", placeholder="예: 행복주택, 국민임대, 롯데캐슬")

        st.divider()
        st.caption(f"마지막 수집: {data['fetchedAt']}")

    filtered_df = _apply_sidebar_filters(raw_df, sources, sel_region, sel_categories, keyword)

    total_cnt = len(filtered_df)
    ah_cnt = int((filtered_df["source"] == "청약홈").sum()) if total_cnt else 0
    lh_cnt = int((filtered_df["source"] == "LH 청약플러스").sum()) if total_cnt else 0
    today_df = filtered_df[filtered_df["date"] == today.isoformat()] if total_cnt else filtered_df
    today_cnt = len(today_df)
    today_ah_cnt = int((today_df["source"] == "청약홈").sum()) if today_cnt else 0
    today_lh_cnt = int((today_df["source"] == "LH 청약플러스").sum()) if today_cnt else 0

    st.markdown(
        _compact_html(
            f"""
        <div style="border:1px solid rgba(226,232,240,0.95);border-radius:12px;overflow:hidden;margin:0 0 18px 0;background:#ffffff;box-shadow:0 1px 3px rgba(15,23,42,0.04);">
            <div style="background:linear-gradient(90deg, rgba(239,246,255,0.95) 0%, rgba(240,249,255,0.5) 55%, #ffffff 100%);border-bottom:1px solid #e2e8f0;padding:18px 22px;display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:14px;">
                <div>
                    <div style="font-size:12px;font-weight:700;color:#1e40af;margin-bottom:4px;">
                        오늘 일정 <span style="font-family:monospace;font-weight:500;color:#2563eb;margin-left:4px;">{today.isoformat()}</span>
                    </div>
                    <div style="display:flex;flex-wrap:wrap;align-items:baseline;gap:8px;font-variant-numeric:tabular-nums;">
                        <span style="font-size:34px;font-weight:800;line-height:1;letter-spacing:-0.02em;color:#1d4ed8;">{today_cnt:,}</span>
                        <span style="font-size:14px;font-weight:700;color:#0f172a;">건</span>
                        <span style="font-size:12px;color:#475569;margin-left:6px;">
                            청약홈 <strong style="color:#1d4ed8;">{today_ah_cnt:,}</strong>건
                            <span style="color:#cbd5e1;margin:0 6px;">|</span>
                            LH 청약플러스 <strong style="color:#0f766e;">{today_lh_cnt:,}</strong>건
                        </span>
                    </div>
                </div>
            </div>
            <div style="padding:12px 22px;background:#ffffff;font-variant-numeric:tabular-nums;">
                <div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px;width:100%;">
                    <span style="font-size:13px;color:#334155;font-weight:600;">조회된 전체 일정 <strong style="font-size:15px;color:#0f172a;">{total_cnt:,}건</strong></span>
                    <span style="font-size:12px;color:#64748b;white-space:nowrap;">{int(sel_year)}년 {int(sel_month):02d}월 조회 기준</span>
                </div>
                <div style="margin-top:3px;font-size:12px;color:#64748b;">
                    (= 청약홈(아파트) <strong style="font-size:13px;color:#1d4ed8;">{ah_cnt:,}건</strong> + LH 청약플러스(접수) <strong style="font-size:13px;color:#0f766e;">{lh_cnt:,}건</strong>)
                </div>
            </div>
        </div>
        """
        ),
        unsafe_allow_html=True,
    )

    tab_w10, tab_day, tab_cal, tab_list = st.tabs(
        ["10일 내 청약일정", "일자별 상세 보기", "월간 캘린더", "통합 일정표"]
    )

    with tab_w10:
        within_df = build_within_10_df(today, sources, sel_region, sel_categories, keyword)
        if within_df.empty:
            st.info("오늘부터 10일 이내에 새로 시작하는 서울·경기 청약 일정이 없습니다.")
        else:
            highlight_keywords = ("하남", "교산", "왕숙", "구리", "다산", "위례")
            highlight_re = re.compile(f"({'|'.join(re.escape(k) for k in highlight_keywords)})")

            def _hl(txt: str) -> str:
                out = []
                for p in highlight_re.split(str(txt)):
                    if not p:
                        continue
                    esc = html.escape(p)
                    if p in highlight_keywords:
                        out.append(
                            f'<mark style="background:rgba(102,255,102,0.65);color:#0f172a;font-weight:700;padding:0 2px;border-radius:2px;">{esc}</mark>'
                        )
                    else:
                        out.append(esc)
                return "".join(out)

            for start_date_str, group_df in within_df.groupby("start_date", sort=False):
                start_dt = date.fromisoformat(str(start_date_str))
                diff_days = (start_dt - today).days
                dday = "D-Day (오늘 시작)" if diff_days == 0 else f"D-{diff_days}"
                if diff_days == 0:
                    hdr_bg = "rgba(239,246,255,0.85)"
                    dday_col = "#1d4ed8"
                elif diff_days <= 3:
                    hdr_bg = "#f8fafc"
                    dday_col = "#b45309"
                else:
                    hdr_bg = "#f8fafc"
                    dday_col = "#475569"

                rows_html: list[str] = []
                for _, row in group_df.iterrows():
                    logo_img = _source_logo_img(str(row["source"]), height=20)
                    src_color = "#1d4ed8" if row["source"] == "청약홈" else "#0f766e"
                    haystack = f"{row['title']} {row['region']}"
                    is_highlight = any(kw in haystack for kw in highlight_keywords)
                    star_desktop = '<span class="w10-star-desktop" title="주요 관심 지역">★</span>' if is_highlight else ""
                    char_mobile = (
                        f'<img src="{_HIGHLIGHT_CHAR_DATA_URI}" alt="주요 관심 지역" class="w10-char-mobile" '
                        f'style="width:52px;height:auto;object-fit:contain;" />'
                        if (is_highlight and _HIGHLIGHT_CHAR_DATA_URI)
                        else ""
                    )
                    content_bg = "#fffbeb" if is_highlight else "#ffffff"
                    rows_html.append(
                        f'<div style="display:flex;align-items:stretch;border-top:1px solid #e2e8f0;background:#ffffff;">'
                        f'<div style="width:82px;flex-shrink:0;padding:14px 10px;background:#ffffff;border-right:1px solid #f1f5f9;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:8px;">'
                        f'<div style="margin-top:2px;">{logo_img}</div>'
                        f'{char_mobile}'
                        f'</div>'
                        f'<div style="min-width:0;flex:1;padding:14px 16px;background:{content_bg};">'
                        f'<div style="font-size:12px;color:#64748b;margin-bottom:3px;">'
                        f'<strong style="color:{src_color};">{html.escape(str(row["source"]))}</strong>'
                        f'<span class="w10-mobile-hide"> · 시작일 {html.escape(str(row["start_date"]))}</span>'
                        f' · {_hl(str(row["region"]))}'
                        f' · {html.escape(str(row["menu_group"]))}'
                        f' · {html.escape(str(row["category"]))}'
                        f'</div>'
                        f'<div style="font-size:15px;font-weight:700;line-height:1.4;color:#0f172a;margin-bottom:5px;">'
                        f'{_hl(str(row["title"]))}'
                        f'</div>'
                        f'<div style="font-size:12px;color:#475569;font-variant-numeric:tabular-nums;">'
                        f'{star_desktop}접수기간: {html.escape(str(row["period"]))} · '
                        f'<a href="{html.escape(str(row["url"]))}" target="_blank" style="color:#1d4ed8;text-decoration:none;font-weight:600;">공고 페이지 열기 ↗</a>'
                        f'</div>'
                        f'</div>'
                        f'</div>'
                    )

                st.markdown(
                    _compact_html(
                        f"""
                    <div style="border:1px solid rgba(226,232,240,0.95);border-radius:12px;overflow:hidden;margin-bottom:14px;background:#ffffff;box-shadow:0 1px 3px rgba(15,23,42,0.04);">
                        <div style="display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px 12px;padding:12px 18px;background:{hdr_bg};font-variant-numeric:tabular-nums;">
                            <span style="font-size:clamp(24px, 4.5vw, 30px);font-weight:900;line-height:1.15;letter-spacing:-0.02em;color:{dday_col};">{dday}</span>
                            <span style="font-size:13px;font-weight:600;color:#475569;white-space:nowrap;margin-left:auto;">{len(group_df):,}건 ({html.escape(str(start_date_str))} 기준)</span>
                        </div>
                        {''.join(rows_html)}
                    </div>
                    """
                    ),
                    unsafe_allow_html=True,
                )

    with tab_day:
        if filtered_df.empty:
            st.info("표시할 일정이 없습니다.")
        else:
            avail_dates = sorted(filtered_df["date"].unique().tolist())
            default_idx = avail_dates.index(today.isoformat()) if today.isoformat() in avail_dates else 0
            chosen_date = st.selectbox("날짜 선택", avail_dates, index=default_idx)
            day_df = _sort_priority_df(filtered_df[filtered_df["date"] == chosen_date])
            st.subheader(f"{chosen_date} 청약일정 ({len(day_df)}건)")
            for _, row in day_df.iterrows():
                logo_img = _source_logo_img(str(row["source"]), height=20)
                src_color = "#1d4ed8" if row["source"] == "청약홈" else "#0f766e"
                with st.container(border=True):
                    st.markdown(
                        _compact_html(
                            f"""
                        <div style="display:flex;align-items:flex-start;gap:12px;">
                            <div style="margin-top:2px;flex-shrink:0;">{logo_img}</div>
                            <div style="min-width:0;flex:1;">
                                <div style="font-size:12px;color:#64748b;margin-bottom:2px;">
                                    <strong style="color:{src_color};">{html.escape(str(row['source']))}</strong>
                                    · {html.escape(str(row['region']))}
                                    · {html.escape(str(row['menu_group']))}
                                    · {html.escape(str(row['category']))}
                                    · {html.escape(str(row['status']))}
                                </div>
                                <div style="font-size:15px;font-weight:700;color:#0f172a;margin-bottom:4px;">
                                    {html.escape(str(row['title']))}
                                </div>
                                <div style="font-size:12px;color:#475569;">
                                    접수기간: {html.escape(str(row['period']))} ·
                                    <a href="{html.escape(str(row['url']))}" target="_blank" style="color:#1d4ed8;text-decoration:none;font-weight:600;">공고 페이지 열기 ↗</a>
                                </div>
                            </div>
                        </div>
                        """
                        ),
                        unsafe_allow_html=True,
                    )

    with tab_cal:
        cal_html = render_calendar_html(int(sel_year), int(sel_month), filtered_df, data["holidays"])
        st.markdown(cal_html, unsafe_allow_html=True)

    with tab_list:
        if filtered_df.empty:
            st.info("선택한 조건에 해당하는 청약일정이 없습니다.")
        else:
            table_df = filtered_df.copy()
            table_df["logo"] = table_df["source"].apply(_source_logo_uri)
            display_df = table_df[
                ["date", "logo", "source", "region", "menu_group", "category", "status", "title", "period", "url"]
            ].rename(
                columns={
                    "date": "일정일",
                    "logo": "로고",
                    "source": "출처",
                    "region": "지역",
                    "menu_group": "공급구분",
                    "category": "세부유형",
                    "status": "상태",
                    "title": "공고/단지명",
                    "period": "접수 기간",
                    "url": "원문 링크",
                }
            )
            st.dataframe(
                display_df,
                use_container_width=True,
                hide_index=True,
                column_config={
                    "로고": st.column_config.ImageColumn("로고", width="small"),
                    "원문 링크": st.column_config.LinkColumn("원문 링크", display_text="바로가기"),
                },
            )
            csv_bytes = display_df.drop(columns=["로고"]).to_csv(index=False).encode("utf-8-sig")
            st.download_button(
                "CSV 파일 다운로드",
                data=csv_bytes,
                file_name=f"subscription_seoul_gyeonggi_{int(sel_year)}_{int(sel_month):02d}.csv",
                mime="text/csv",
            )

    st.divider()
    st.caption(
        "수집 기준: 청약홈(공급유형: 아파트 · 서울/경기) 및 "
        "LH 청약플러스(공급유형: 임대주택/분양주택 · 구분: 접수 · 서울/경기)"
    )


if __name__ == "__main__":
    main()
