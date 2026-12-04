from __future__ import annotations

import calendar
import html
from datetime import date

import pandas as pd
import streamlit as st

from scrapers import fetch_unified_calendar

st.set_page_config(
    page_title="청약 캘린더",
    page_icon="🏠",
    layout="wide",
)

st.markdown(
    """
    <style>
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
    </style>
    """,
    unsafe_allow_html=True,
)


@st.cache_data(ttl=300, show_spinner="서울·경기 청약 일정을 수집하는 중입니다...")
def load_calendar_data(year: int, month: int) -> dict:
    return fetch_unified_calendar(year, month)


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
                prefix = "[청약홈]" if item["source"] == "청약홈" else "[LH]"
                title = html.escape(str(item["title"]))
                url = html.escape(str(item["url"]))
                tooltip = html.escape(f"{item['source']} · {item['region']} · {item['category']} · {item['title']}")
                parts.append(
                    f'<a class="cal-item {src_cls}" href="{url}" target="_blank" title="{tooltip}">'
                    f'{prefix} {title}</a>'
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

    st.title("청약 캘린더")
    st.caption(
        "수집 기준: 청약홈(공급유형: 아파트 · 서울/경기) 및 "
        "LH 청약플러스(공급유형: 임대주택/분양주택 · 구분: 접수 · 서울/경기)"
    )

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

    filtered_df = raw_df.copy()
    if not filtered_df.empty:
        if sources:
            filtered_df = filtered_df[filtered_df["source"].isin(sources)]
        if sel_region in ("서울", "경기"):
            filtered_df = filtered_df[filtered_df["region"].str.contains(sel_region, na=False)]
        if sel_categories:
            filtered_df = filtered_df[filtered_df["category"].isin(sel_categories)]
        if keyword.strip():
            kw = keyword.strip()
            mask = (
                filtered_df["title"].str.contains(kw, case=False, na=False)
                | filtered_df["region"].str.contains(kw, case=False, na=False)
                | filtered_df["category"].str.contains(kw, case=False, na=False)
            )
            filtered_df = filtered_df[mask]

    total_cnt = len(filtered_df)
    ah_cnt = int((filtered_df["source"] == "청약홈").sum()) if total_cnt else 0
    lh_cnt = int((filtered_df["source"] == "LH 청약플러스").sum()) if total_cnt else 0
    today_df = filtered_df[filtered_df["date"] == today.isoformat()] if total_cnt else filtered_df
    today_cnt = len(today_df)
    today_ah_cnt = int((today_df["source"] == "청약홈").sum()) if today_cnt else 0
    today_lh_cnt = int((today_df["source"] == "LH 청약플러스").sum()) if today_cnt else 0

    st.markdown(
        f"""
        <div style="border:1px solid #bfdbfe;background:#eff6ff;border-radius:10px;padding:18px 22px;margin:8px 0 10px 0;">
            <div style="display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:12px;">
                <div>
                    <div style="font-size:13px;font-weight:700;color:#1e40af;margin-bottom:4px;">
                        오늘 일정 ({today.isoformat()})
                    </div>
                    <div style="display:flex;align-items:baseline;gap:8px;font-variant-numeric:tabular-nums;">
                        <span style="font-size:36px;font-weight:800;line-height:1.1;color:#1d4ed8;">{today_cnt:,}</span>
                        <span style="font-size:15px;font-weight:600;color:#1e3a8a;">건</span>
                        <span style="font-size:13px;color:#475569;margin-left:8px;">
                            청약홈 {today_ah_cnt:,}건 · LH 청약플러스 {today_lh_cnt:,}건
                        </span>
                    </div>
                </div>
                <div style="font-size:12px;color:#64748b;font-variant-numeric:tabular-nums;">
                    {int(sel_year)}년 {int(sel_month):02d}월 조회 기준
                </div>
            </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;border:1px solid #e2e8f0;background:#ffffff;border-radius:8px;padding:11px 18px;margin-bottom:16px;font-variant-numeric:tabular-nums;">
            <div style="display:flex;align-items:baseline;gap:6px;">
                <span style="font-size:12px;color:#64748b;font-weight:500;">청약홈(아파트)</span>
                <span style="font-size:15px;font-weight:700;color:#1d4ed8;">{ah_cnt:,}건</span>
            </div>
            <span style="font-size:14px;font-weight:700;color:#94a3b8;">+</span>
            <div style="display:flex;align-items:baseline;gap:6px;">
                <span style="font-size:12px;color:#64748b;font-weight:500;">LH 청약플러스(접수)</span>
                <span style="font-size:15px;font-weight:700;color:#0f766e;">{lh_cnt:,}건</span>
            </div>
            <span style="font-size:14px;font-weight:700;color:#94a3b8;">=</span>
            <div style="display:flex;align-items:baseline;gap:6px;">
                <span style="font-size:12px;color:#475569;font-weight:600;">조회된 전체 일정</span>
                <span style="font-size:16px;font-weight:800;color:#0f172a;">{total_cnt:,}건</span>
            </div>
        </div>
        """,
        unsafe_allow_html=True,
    )

    tab_day, tab_cal, tab_list = st.tabs(["일자별 상세 보기", "월간 캘린더", "통합 일정표"])

    with tab_day:
        if filtered_df.empty:
            st.info("표시할 일정이 없습니다.")
        else:
            avail_dates = sorted(filtered_df["date"].unique().tolist())
            default_idx = avail_dates.index(today.isoformat()) if today.isoformat() in avail_dates else 0
            chosen_date = st.selectbox("날짜 선택", avail_dates, index=default_idx)
            day_df = filtered_df[filtered_df["date"] == chosen_date].copy()
            day_df["_is_nationwide_or_rolling"] = (
                day_df["region"].astype(str).str.contains("전국", na=False)
                | day_df["title"].astype(str).str.contains("전국|수시모집", regex=True, na=False)
                | day_df["category"].astype(str).str.contains("수시모집", na=False)
            )
            day_df["_is_nationwide"] = (
                day_df["region"].astype(str).str.contains("전국", na=False)
                | day_df["title"].astype(str).str.contains("전국", na=False)
            )
            day_df["_is_rolling"] = (
                day_df["title"].astype(str).str.contains("수시모집", na=False)
                | day_df["category"].astype(str).str.contains("수시모집", na=False)
            )
            day_df = day_df.sort_values(
                by=["_is_nationwide_or_rolling", "_is_nationwide", "_is_rolling", "source", "title"],
                ascending=[True, True, True, True, True],
            )
            st.subheader(f"{chosen_date} 청약일정 ({len(day_df)}건)")
            for _, row in day_df.iterrows():
                with st.container(border=True):
                    st.markdown(f"**[{row['source']}] {row['title']}**")
                    st.caption(f"{row['region']} · {row['menu_group']} · {row['category']} · {row['status']} · {row['period']}")
                    st.markdown(f"[공고 페이지 열기]({row['url']})")

    with tab_cal:
        cal_html = render_calendar_html(int(sel_year), int(sel_month), filtered_df, data["holidays"])
        st.markdown(cal_html, unsafe_allow_html=True)

    with tab_list:
        if filtered_df.empty:
            st.info("선택한 조건에 해당하는 청약일정이 없습니다.")
        else:
            display_df = filtered_df[
                ["date", "source", "region", "menu_group", "category", "status", "title", "period", "url"]
            ].rename(
                columns={
                    "date": "일정일",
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
                    "원문 링크": st.column_config.LinkColumn("원문 링크", display_text="바로가기"),
                },
            )
            csv_bytes = display_df.to_csv(index=False).encode("utf-8-sig")
            st.download_button(
                "CSV 파일 다운로드",
                data=csv_bytes,
                file_name=f"subscription_seoul_gyeonggi_{int(sel_year)}_{int(sel_month):02d}.csv",
                mime="text/csv",
            )


if __name__ == "__main__":
    main()
