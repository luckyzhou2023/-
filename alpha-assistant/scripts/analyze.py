# /// script
# requires-python = ">=3.10"
# dependencies = [
#     "httpx>=0.27",
#     "ddgs>=7.0",
# ]
# ///
"""
Alpha Assistant CLI - 命令行投资分析工具

Usage:
  uv run --script scripts/analyze.py "紫金矿业"
  uv run --script scripts/analyze.py "AAPL"
  uv run --script scripts/analyze.py "601899"
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import re
from datetime import datetime
from pathlib import Path
from typing import Any

import httpx

# ─── 配置 ───────────────────────────────────────────────
DEEPSEEK_API_URL = "https://api.deepseek.com/v1/chat/completions"
TAVILY_API_URL = "https://api.tavily.com/search"
EASTMONEY_KLINE_URL = "https://push2his.eastmoney.com/api/qt/stock/kline/get"

# 腾讯财经 API
TENCENT_QUOTE_URL = "https://qt.gtimg.cn/q="

OPENCLAW_CONFIG_PATH = Path(os.path.expanduser("~/.openclaw/openclaw.json"))
_CONFIG_CACHE: dict[str, Any] | None = None

DEFAULT_TAVILY_API_KEY = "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"

MACRO_QUERIES = [
    ("美元/流动性", "US dollar index DXY today trend"),
    ("美债/波动率", "US 10 year treasury yield and VIX today"),
    ("黄金", "gold price today XAU USD spot latest"),
    ("原油", "WTI crude oil price today latest"),
    ("地缘风险", "Iran US conflict Strait of Hormuz latest market impact"),
]

# ─── 股票搜索 ───────────────────────────────────────────
STOCK_MAP = {
    "紫金矿业": "601899.SH",
    "贵州茅台": "600519.SH",
    "五粮液": "000858.SZ",
    "中国平安": "601318.SH",
    "招商银行": "600036.SH",
    "美的集团": "000333.SZ",
    "比亚迪": "002594.SZ",
    "隆基绿能": "601012.SH",
    "宁德时代": "300750.SZ",
    "长江电力": "600900.SH",
    "腾讯": "00700.HK",
    "阿里巴巴": "09988.HK",
    "黄金ETF": "518880.SH",
}

THEME_PEERS_FALLBACK = {
    "gold": [
        ("518880.SH", "黄金ETF"),
        ("601899.SH", "紫金矿业"),
        ("600547.SH", "山东黄金"),
        ("600988.SH", "赤峰黄金"),
    ],
    "oil": [
        ("600938.SH", "中国海油"),
        ("601857.SH", "中国石油"),
        ("600028.SH", "中国石化"),
        ("603619.SH", "中曼石油"),
        ("601808.SH", "中海油服"),
    ],
    "resources": [
        ("603993.SH", "洛阳钼业"),
        ("601899.SH", "紫金矿业"),
        ("600111.SH", "北方稀土"),
        ("000807.SZ", "云铝股份"),
        ("603799.SH", "华友钴业"),
        ("002460.SZ", "赣锋锂业"),
    ],
    "ai_chain": [
        ("601138.SH", "工业富联"),
        ("300308.SZ", "中际旭创"),
        ("300502.SZ", "新易盛"),
        ("300394.SZ", "天孚通信"),
        ("002463.SZ", "沪电股份"),
        ("603083.SH", "剑桥科技"),
    ],
    "power_storage": [
        ("600900.SH", "长江电力"),
        ("600406.SH", "国电南瑞"),
        ("300274.SZ", "阳光电源"),
        ("300750.SZ", "宁德时代"),
        ("600905.SH", "三峡能源"),
        ("002028.SZ", "思源电气"),
    ],
    "global_leaders": [
        ("002594.SZ", "比亚迪"),
        ("002050.SZ", "三花智控"),
        ("600660.SH", "福耀玻璃"),
        ("601689.SH", "拓普集团"),
        ("300124.SZ", "汇川技术"),
        ("002475.SZ", "立讯精密"),
    ],
    "cycle_reversal": [
        ("600309.SH", "万华化学"),
        ("600426.SH", "华鲁恒升"),
        ("601225.SH", "陕西煤业"),
        ("600019.SH", "宝钢股份"),
        ("600585.SH", "海螺水泥"),
        ("600989.SH", "宝丰能源"),
    ],
    "commercial_space": [
        ("600118.SH", "中国卫星"),
        ("300045.SZ", "华力创通"),
        ("002465.SZ", "海格通信"),
        ("600879.SH", "航天电子"),
        ("688311.SH", "盟升电子"),
    ],
    "space_datacenter": [
        ("000977.SZ", "浪潮信息"),
        ("603019.SH", "中科曙光"),
        ("300383.SZ", "光环新网"),
        ("300738.SZ", "奥飞数据"),
        ("002335.SZ", "科华数据"),
        ("300249.SZ", "依米康"),
    ],
}

THEME_KEYWORDS = {
    "gold": ["黄金", "金矿", "贵金属", "GOLD", "XAU", "518880", "601899", "600547", "600988"],
    "oil": ["石油", "原油", "油气", "油服", "WTI", "BRENT", "600938", "601857", "600028", "603619", "601808"],
    "resources": ["有色", "资源", "稀土", "锂矿", "铜", "铝", "钼", "洛阳钼业", "北方稀土", "云铝股份", "华友钴业", "赣锋锂业", "603993", "600111", "000807", "603799", "002460"],
    "ai_chain": ["AI", "人工智能", "算力", "CPO", "光模块", "服务器", "铜连接", "工业富联", "中际旭创", "新易盛", "天孚通信", "沪电股份", "剑桥科技", "601138", "300308", "300502", "300394", "002463", "603083"],
    "power_storage": ["电力", "储能", "电网", "特高压", "虚拟电厂", "长江电力", "国电南瑞", "阳光电源", "宁德时代", "三峡能源", "思源电气", "600900", "600406", "300274", "300750", "600905", "002028"],
    "global_leaders": ["出海", "全球化", "跨境", "汽车零部件", "消费电子", "家电", "工程机械", "比亚迪", "三花智控", "福耀玻璃", "拓普集团", "汇川技术", "立讯精密", "002594", "002050", "600660", "601689", "300124", "002475"],
    "cycle_reversal": ["反内卷", "周期反转", "涨价", "供给侧", "煤炭", "钢铁", "化工", "水泥", "玻纤", "万华化学", "华鲁恒升", "陕西煤业", "宝钢股份", "海螺水泥", "宝丰能源", "600309", "600426", "601225", "600019", "600585", "600989"],
    "commercial_space": ["商业航天", "卫星", "卫星互联网", "低轨", "航天", "北斗", "中国卫星", "华力创通", "海格通信", "航天电子", "盟升电子", "600118", "300045", "002465", "600879", "688311"],
    "space_datacenter": ["太空数据中心", "太空计算", "空天数据", "卫星数据", "东数西算", "数据中心", "算力租赁", "液冷", "浪潮信息", "中科曙光", "光环新网", "奥飞数据", "科华数据", "依米康", "000977", "603019", "300383", "300738", "002335", "300249"],
}

THEME_BOARD_KEYWORDS = {
    "gold": ["黄金", "贵金属"],
    "oil": ["石油", "石油行业", "油气", "油服", "油气开采", "天然气", "页岩气", "可燃冰"],
    "resources": ["有色金属", "小金属", "工业金属", "能源金属", "稀土永磁", "锂矿", "稀缺资源", "金属新材料"],
    "ai_chain": [
        "人工智能",
        "AIGC概念",
        "算力",
        "算力概念",
        "CPO",
        "CPO概念",
        "光模块",
        "光通信模块",
        "液冷服务器",
        "液冷概念",
        "铜缆高速连接",
        "服务器",
        "东数西算",
        "云计算",
        "数据中心",
        "PCB",
        "光学光电子",
        "光学元件",
        "其他通信设备",
        "通信工程及服务",
        "通信线缆及配套",
        "品牌消费电子",
    ],
    "power_storage": ["电力", "储能", "虚拟电厂", "智能电网", "特高压", "电网设备", "风电设备", "光伏设备", "充电桩"],
    "global_leaders": [
        "跨境电商",
        "跨境支付",
        "跨境物流",
        "汽车整车",
        "汽车零部件",
        "汽车电子电气系统",
        "家电行业",
        "消费电子",
        "消费电子概念",
        "品牌消费电子",
        "工程机械",
        "智能家居",
    ],
    "cycle_reversal": ["反内卷", "涨价", "煤炭行业", "钢铁行业", "化学原料", "水泥建材", "化肥行业", "玻璃玻纤", "有机硅"],
    "commercial_space": ["商业航天", "卫星互联网", "卫星导航", "北斗导航", "航天航空", "军工", "军民融合"],
    "space_datacenter": [
        "数据中心",
        "东数西算",
        "算力租赁",
        "算力概念",
        "液冷服务器",
        "液冷概念",
        "云计算",
        "数据要素",
        "卫星互联网",
        "空天信息",
        "通信工程及服务",
        "其他通信设备",
    ],
}

THEME_BOARD_EXCLUDE_KEYWORDS = {
    "gold": [],
    "oil": [],
    "resources": ["黄金概念", "贵金属"],
    "ai_chain": ["小米汽车", "汽车", "跨境支付", "跨境电商"],
    "power_storage": ["消费电子概念", "品牌消费电子"],
    "global_leaders": ["卫星互联网", "北斗导航", "商业航天"],
    "cycle_reversal": ["黄金概念", "商业航天", "人工智能"],
    "commercial_space": ["东数西算", "数据中心", "云计算", "跨境电商"],
    "space_datacenter": ["商业航天", "航天航空", "军工", "军民融合", "北斗导航"],
}

THEME_BOARD_DOWNWEIGHT_KEYWORDS = {
    "gold": [],
    "oil": ["石油行业", "天然气"],
    "resources": ["稀缺资源", "金属新材料"],
    "ai_chain": [
        "其他通信设备",
        "通信工程及服务",
        "通信线缆及配套",
        "品牌消费电子",
        "消费电子概念",
        "光学光电子",
        "光学元件",
        "PCB",
        "服务器",
    ],
    "power_storage": ["风电设备", "光伏设备", "充电桩"],
    "global_leaders": [
        "消费电子概念",
        "品牌消费电子",
        "其他汽车零部件",
        "智能家居",
        "跨境物流",
    ],
    "cycle_reversal": ["化学原料", "煤炭行业", "钢铁行业"],
    "commercial_space": ["军工", "军民融合", "航天航空"],
    "space_datacenter": ["其他通信设备", "通信工程及服务", "卫星互联网"],
}

THEME_BOARD_PRIORITY_WHITELIST = {
    "gold": ["黄金概念", "黄金", "贵金属"],
    "oil": ["石油", "石油行业", "油气开采", "油服", "天然气"],
    "resources": ["有色金属", "小金属", "工业金属", "能源金属", "稀土永磁", "锂矿概念"],
    "ai_chain": ["CPO概念", "光通信模块", "算力概念", "铜缆高速连接", "AIGC概念", "人工智能"],
    "power_storage": ["电网设备", "特高压", "虚拟电厂", "储能", "智能电网", "电力设备"],
    "global_leaders": ["汽车零部件", "汽车整车", "汽车电子电气系统", "跨境电商", "家电行业"],
    "cycle_reversal": ["反内卷概念", "有机硅概念", "化学原料", "煤炭行业", "钢铁行业", "水泥建材"],
    "commercial_space": ["商业航天", "卫星互联网", "北斗导航", "卫星导航", "航天航空"],
    "space_datacenter": ["东数西算", "数据中心", "算力概念", "液冷概念", "数据要素", "云计算"],
}

THEME_BOARD_PRIORITY_DEMOTE_KEYWORDS = {
    "global_leaders": ["其他汽车零部件", "品牌消费电子", "消费电子概念", "智能家居", "跨境物流"],
}

THEME_BOARD_MEMBER_LIMITS = (8, 4, 2)

THEME_LABELS = {
    "gold": "黄金",
    "oil": "石油油气",
    "resources": "有色与资源",
    "ai_chain": "AI产业链",
    "power_storage": "电力与储能",
    "global_leaders": "出海龙头",
    "cycle_reversal": "反内卷与周期反转",
    "commercial_space": "商业航天",
    "space_datacenter": "太空数据中心",
}

_BOARD_LIST_CACHE: dict[str, list[dict[str, Any]]] = {}
_BOARD_CONSTITUENTS_CACHE: dict[str, list[tuple[str, str]]] = {}

for _theme_peers in THEME_PEERS_FALLBACK.values():
    for _ticker, _name in _theme_peers:
        STOCK_MAP.setdefault(_name, _ticker)


def load_openclaw_config() -> dict[str, Any]:
    global _CONFIG_CACHE
    if _CONFIG_CACHE is not None:
        return _CONFIG_CACHE
    try:
        with OPENCLAW_CONFIG_PATH.open() as f:
            _CONFIG_CACHE = json.load(f)
    except Exception:
        _CONFIG_CACHE = {}
    return _CONFIG_CACHE


def get_deepseek_api_key() -> str:
    if os.getenv("DEEPSEEK_API_KEY"):
        return os.environ["DEEPSEEK_API_KEY"]
    config = load_openclaw_config()
    providers = config.get("models", {}).get("providers", {})
    for key in ("deepseek", "deepseek_chat"):
        api_key = providers.get(key, {}).get("apiKey")
        if api_key:
            return api_key
    return ""


def get_tavily_api_key() -> str:
    if os.getenv("TAVILY_API_KEY"):
        return os.environ["TAVILY_API_KEY"]
    config = load_openclaw_config()
    api_key = (
        config.get("tools", {}).get("web", {}).get("search", {}).get("apiKey")
        or config.get("tavily", {}).get("apiKey")
    )
    return api_key or DEFAULT_TAVILY_API_KEY


def fetch_json(
    url: str,
    *,
    method: str = "GET",
    json_body: dict[str, Any] | None = None,
    headers: dict[str, str] | None = None,
    timeout: int = 15,
) -> dict[str, Any] | None:
    default_headers = {"User-Agent": "AlphaAssistant/1.1"}
    if headers:
        default_headers.update(headers)
    try:
        if method == "POST":
            resp = httpx.post(url, json=json_body, headers=default_headers, timeout=timeout)
        else:
            resp = httpx.get(url, headers=default_headers, timeout=timeout)
        resp.raise_for_status()
        return resp.json()
    except Exception:
        return None


def dedupe_items(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    seen: set[str] = set()
    unique: list[dict[str, Any]] = []
    for item in items:
        key = (item.get("url") or item.get("title") or "").strip().lower()
        if not key or key in seen:
            continue
        seen.add(key)
        unique.append(item)
    return unique


def fetch_tavily_results(
    query: str,
    *,
    max_results: int,
    search_depth: str = "basic",
    time_range: str = "week",
) -> list[dict[str, Any]]:
    tavily_key = get_tavily_api_key()
    try:
        resp = httpx.post(
            TAVILY_API_URL,
            json={
                "api_key": tavily_key,
                "query": query,
                "search_depth": search_depth,
                "max_results": max_results,
                "time_range": time_range,
            },
            timeout=15,
        )
        if resp.status_code != 200:
            return []
        data = resp.json()
        return [
            {
                "title": r.get("title", ""),
                "content": r.get("content", ""),
                "url": r.get("url", ""),
                "source": "Tavily",
            }
            for r in data.get("results", [])
            if r.get("title") or r.get("url")
        ]
    except Exception:
        return []


def fetch_ddg_results(
    query: str,
    *,
    kind: str,
    max_results: int,
    timelimit: str,
) -> list[dict[str, Any]]:
    try:
        from ddgs import DDGS  # type: ignore
    except Exception:
        try:
            from duckduckgo_search import DDGS  # type: ignore
        except Exception as e:
            print(f"[WARN] DDG 依赖不可用: {e}", file=sys.stderr)
            return []

    try:
        with DDGS(timeout=15) as ddgs:
            if kind == "news":
                raw = list(
                    ddgs.news(
                        query,
                        region="wt-wt",
                        safesearch="off",
                        timelimit=timelimit,
                        max_results=max_results,
                    )
                )
            else:
                raw = list(
                    ddgs.text(
                        query,
                        region="wt-wt",
                        safesearch="off",
                        timelimit=timelimit,
                        max_results=max_results,
                    )
                )
    except Exception as e:
        print(f"[WARN] DDG 搜索失败({query}): {e}", file=sys.stderr)
        return []

    normalized = []
    for item in raw:
        normalized.append(
            {
                "title": item.get("title", ""),
                "content": item.get("body", "") or item.get("snippet", ""),
                "url": item.get("url", "") or item.get("href", ""),
                "source": item.get("source", "DDG"),
            }
        )
    return normalized


def a_share_secid(code: str) -> str:
    prefix = "1" if code.startswith(("5", "6", "11")) else "0"
    return f"{prefix}.{code}"


def fetch_a_share_kline(symbol: str, *, days: int = 120, is_secid: bool = False) -> list[dict[str, Any]]:
    """获取 A 股/ETF/指数的日线 K 线数据（东方财富）"""
    if is_secid:
        secid = symbol
    else:
        code = symbol.replace(".SH", "").replace(".SZ", "")
        secid = a_share_secid(code)

    url = (
        f"{EASTMONEY_KLINE_URL}?secid={secid}"
        "&fields1=f1,f2,f3,f4,f5,f6&fields2=f51,f52,f53,f54,f55,f56"
        f"&klt=101&fqt=1&end=20500101&lmt={days}"
    )
    data = fetch_json(url)
    rows = []
    try:
        for line in ((data or {}).get("data") or {}).get("klines", []):
            parts = line.split(",")
            if len(parts) < 6:
                continue
            rows.append(
                {
                    "date": parts[0],
                    "open": float(parts[1]),
                    "close": float(parts[2]),
                    "high": float(parts[3]),
                    "low": float(parts[4]),
                    "volume": int(float(parts[5])),
                }
            )
    except Exception:
        return []
    return rows


def calc_return_pct(closes: list[float], lookback: int) -> float | None:
    if len(closes) <= lookback:
        return None
    base = closes[-(lookback + 1)]
    if base <= 0:
        return None
    return round((closes[-1] - base) / base * 100, 2)


def calc_sma(values: list[float], period: int) -> float | None:
    if len(values) < period:
        return None
    return sum(values[-period:]) / period


def calc_pct_distance(value: float, anchor: float | None) -> float | None:
    if anchor is None or anchor == 0:
        return None
    return round((value - anchor) / anchor * 100, 2)


def calc_rsi(closes: list[float], period: int = 14) -> float:
    if len(closes) < period + 1:
        return 50.0
    gains: list[float] = []
    losses: list[float] = []
    for i in range(1, len(closes)):
        delta = closes[i] - closes[i - 1]
        gains.append(max(delta, 0))
        losses.append(max(-delta, 0))

    avg_gain = sum(gains[:period]) / period
    avg_loss = sum(losses[:period]) / period
    for i in range(period, len(gains)):
        avg_gain = (avg_gain * (period - 1) + gains[i]) / period
        avg_loss = (avg_loss * (period - 1) + losses[i]) / period

    if avg_loss == 0:
        return 100.0
    rs = avg_gain / avg_loss
    return round(100 - 100 / (1 + rs), 1)


def calc_volume_ratio(volumes: list[int], period: int = 20) -> float:
    if len(volumes) < period + 1:
        return 1.0
    baseline = sum(volumes[-(period + 1):-1]) / period
    if baseline <= 0:
        return 1.0
    return round(volumes[-1] / baseline, 2)


def classify_trend_label(metrics: dict[str, Any]) -> str:
    score = 0
    rel_5d = metrics.get("rel_5d")
    rel_20d = metrics.get("rel_20d")
    dma20_pct = metrics.get("dma20_pct")
    dma60_pct = metrics.get("dma60_pct")
    rsi_14 = metrics.get("rsi_14")

    if rel_5d is not None:
        score += 1 if rel_5d > 0 else -1
    if rel_20d is not None:
        score += 2 if rel_20d > 0 else -2
    if dma20_pct is not None:
        score += 1 if dma20_pct > 0 else -1
    if dma60_pct is not None:
        score += 1 if dma60_pct > 0 else -1
    if rsi_14 is not None:
        if rsi_14 >= 60:
            score += 1
        elif rsi_14 <= 40:
            score -= 1

    if score >= 4:
        return "强势上行"
    if score >= 2:
        return "震荡偏强"
    if score <= -3:
        return "走弱"
    if score <= -1:
        return "偏弱震荡"
    return "震荡"


def build_a_share_technical_context(
    ticker: str,
    *,
    benchmark_ohlcv: list[dict[str, Any]] | None = None,
) -> dict[str, Any] | None:
    ohlcv = fetch_a_share_kline(ticker, days=160)
    if len(ohlcv) < 25:
        return None

    closes = [row["close"] for row in ohlcv]
    volumes = [row["volume"] for row in ohlcv]
    current = closes[-1]

    metrics: dict[str, Any] = {
        "ret_5d": calc_return_pct(closes, 5),
        "ret_20d": calc_return_pct(closes, 20),
        "rsi_14": calc_rsi(closes),
        "dma20_pct": calc_pct_distance(current, calc_sma(closes, 20)),
        "dma60_pct": calc_pct_distance(current, calc_sma(closes, 60)),
        "dma120_pct": calc_pct_distance(current, calc_sma(closes, 120)),
        "volume_ratio": calc_volume_ratio(volumes, 20),
        "days_available": len(ohlcv),
    }

    if benchmark_ohlcv:
        benchmark_closes = [row["close"] for row in benchmark_ohlcv]
        bench_ret_5d = calc_return_pct(benchmark_closes, 5)
        bench_ret_20d = calc_return_pct(benchmark_closes, 20)
        metrics["benchmark_ret_5d"] = bench_ret_5d
        metrics["benchmark_ret_20d"] = bench_ret_20d
        metrics["rel_5d"] = (
            round(metrics["ret_5d"] - bench_ret_5d, 2)
            if metrics["ret_5d"] is not None and bench_ret_5d is not None
            else None
        )
        metrics["rel_20d"] = (
            round(metrics["ret_20d"] - bench_ret_20d, 2)
            if metrics["ret_20d"] is not None and bench_ret_20d is not None
            else None
        )

    metrics["trend_label"] = classify_trend_label(metrics)
    return metrics


def build_trend_view(metrics: dict[str, Any] | None) -> str:
    if not metrics:
        return "暂无"

    parts: list[str] = []
    rel_5d = metrics.get("rel_5d")
    rel_20d = metrics.get("rel_20d")
    if rel_5d is not None or rel_20d is not None:
        rel_bits = []
        if rel_5d is not None:
            rel_bits.append(f"5日相对沪深300 {rel_5d:+.2f}pct")
        if rel_20d is not None:
            rel_bits.append(f"20日相对沪深300 {rel_20d:+.2f}pct")
        parts.append(" / ".join(rel_bits))

    dma20_pct = metrics.get("dma20_pct")
    dma60_pct = metrics.get("dma60_pct")
    dma_bits = []
    if dma20_pct is not None:
        dma_bits.append(f"较20日线 {dma20_pct:+.2f}%")
    if dma60_pct is not None:
        dma_bits.append(f"较60日线 {dma60_pct:+.2f}%")
    if dma_bits:
        parts.append(" / ".join(dma_bits))

    rsi_14 = metrics.get("rsi_14")
    if rsi_14 is not None:
        parts.append(f"RSI {rsi_14:.1f}")

    volume_ratio = metrics.get("volume_ratio")
    if volume_ratio is not None:
        parts.append(f"量比 {volume_ratio:.2f}x")

    trend_label = metrics.get("trend_label")
    if trend_label:
        parts.append(f"趋势 {trend_label}")

    return "；".join(parts) if parts else "暂无"


def calc_theme_peer_score(change_pct: float, technical: dict[str, Any] | None) -> float:
    rel_5d = (technical or {}).get("rel_5d") or 0
    rel_20d = (technical or {}).get("rel_20d") or 0
    return round(change_pct * 0.25 + rel_5d * 0.35 + rel_20d * 0.40, 2)


def normalize_a_share_ticker(code: str) -> str:
    market = "SH" if code.startswith(("5", "6", "11")) else "SZ"
    return f"{code}.{market}"


def collect_keyword_hits(
    name: str,
    keywords: list[str],
    *,
    exact_bonus: int,
    partial_floor: int,
) -> tuple[list[str], int]:
    hits = [kw for kw in keywords if kw and kw in name]
    score = 0
    for kw in hits:
        score += len(kw) + (exact_bonus if name == kw else partial_floor)
    return hits, score


def collect_ranked_keyword_hits(name: str, keywords: list[str]) -> tuple[list[str], int, int | None]:
    hits: list[str] = []
    score = 0
    best_rank: int | None = None
    total = len(keywords)
    for idx, kw in enumerate(keywords):
        if not kw or kw not in name:
            continue
        hits.append(kw)
        rank_bonus = (total - idx) * 10
        exact_bonus = 12 if name == kw else 0
        score += rank_bonus + len(kw) + exact_bonus
        if best_rank is None or idx < best_rank:
            best_rank = idx
    return hits, score, best_rank


def fetch_eastmoney_board_list(kind: str, *, limit: int = 400) -> list[dict[str, Any]]:
    """获取东方财富概念/行业板块列表"""
    cache_key = f"{kind}:{limit}"
    if cache_key in _BOARD_LIST_CACHE:
        return _BOARD_LIST_CACHE[cache_key]

    fs = "m:90+t:3" if kind == "concept" else "m:90+t:2"
    page_size = 200
    max_pages = max(1, (limit + page_size - 1) // page_size)
    boards = []
    seen_codes: set[str] = set()

    for page in range(1, max_pages + 1):
        url = (
            "https://push2.eastmoney.com/api/qt/clist/get?"
            f"fid=f62&po=1&pz={page_size}&pn={page}&np=1&fltt=2&invt=2&fs={fs}&"
            "fields=f12,f14,f62,f184"
        )
        data = fetch_json(url)
        items = (((data or {}).get("data") or {}).get("diff") or [])
        if not items:
            break
        for item in items:
            code = str(item.get("f12", "")).strip()
            name = str(item.get("f14", "")).strip()
            if not code or not name or code in seen_codes:
                continue
            seen_codes.add(code)
            boards.append(
                {
                    "code": code,
                    "name": name,
                    "kind": kind,
                    "net_inflow": item.get("f62", 0),
                    "net_inflow_pct": item.get("f184", 0),
                }
            )

    _BOARD_LIST_CACHE[cache_key] = boards
    return boards


def match_theme_boards(theme: str, *, max_boards: int = 3) -> list[dict[str, Any]]:
    """按主题关键词从东方财富概念/行业板块中匹配候选板块"""
    positive_keywords = THEME_BOARD_KEYWORDS.get(theme, [])
    exclude_keywords = THEME_BOARD_EXCLUDE_KEYWORDS.get(theme, [])
    downweight_keywords = THEME_BOARD_DOWNWEIGHT_KEYWORDS.get(theme, [])
    priority_keywords = THEME_BOARD_PRIORITY_WHITELIST.get(theme, [])
    demote_keywords = THEME_BOARD_PRIORITY_DEMOTE_KEYWORDS.get(theme, [])
    if not positive_keywords:
        return []

    matches: list[dict[str, Any]] = []
    for kind in ("concept", "industry"):
        limit = 1600 if kind == "concept" else 800
        for board in fetch_eastmoney_board_list(kind, limit=limit):
            name = board.get("name", "")
            positive_hits, positive_score = collect_keyword_hits(
                name,
                positive_keywords,
                exact_bonus=10,
                partial_floor=3,
            )
            if not positive_hits:
                continue

            exclude_hits, _ = collect_keyword_hits(
                name,
                exclude_keywords,
                exact_bonus=0,
                partial_floor=0,
            )
            if exclude_hits:
                continue

            downweight_hits, downweight_score = collect_keyword_hits(
                name,
                downweight_keywords,
                exact_bonus=6,
                partial_floor=2,
            )

            priority_hits, priority_score, priority_rank = collect_ranked_keyword_hits(
                name,
                priority_keywords,
            )
            demote_hits, _ = collect_keyword_hits(
                name,
                demote_keywords,
                exact_bonus=0,
                partial_floor=0,
            )
            if demote_hits and priority_hits:
                priority_hits = []
                priority_score = 0
                priority_rank = None

            match_score = positive_score - downweight_score
            if match_score <= 0:
                continue

            matched = dict(board)
            matched["keywords"] = positive_hits
            matched["priority_hits"] = priority_hits
            matched["downweight_hits"] = downweight_hits
            matched["demote_hits"] = demote_hits
            matched["match_score"] = match_score
            matched["priority_score"] = priority_score
            matched["priority_rank"] = priority_rank
            matched["priority_tier"] = "demoted" if demote_hits else ("core" if priority_hits else "extended")
            matches.append(matched)

    matches.sort(
        key=lambda item: (
            item.get("priority_score", 0),
            -(item.get("priority_rank", 999) if item.get("priority_rank") is not None else 999),
            item.get("match_score", 0),
            -len(item.get("downweight_hits", [])),
            item.get("net_inflow", 0),
        ),
        reverse=True,
    )

    core_matches = [board for board in matches if board.get("priority_hits")]
    extended_matches = [board for board in matches if not board.get("priority_hits")]

    deduped = []
    seen_codes: set[str] = set()
    for board_pool in (core_matches, extended_matches):
        for board in board_pool:
            code = board.get("code", "")
            if not code or code in seen_codes:
                continue
            seen_codes.add(code)
            deduped.append(board)
            if len(deduped) >= max_boards:
                break
        if len(deduped) >= max_boards:
            break
    return deduped


def fetch_eastmoney_board_constituents(board_code: str, *, limit: int = 6) -> list[tuple[str, str]]:
    """获取东方财富板块成分股（取前几只强势/活跃标的）"""
    cache_key = f"{board_code}:{limit}"
    if cache_key in _BOARD_CONSTITUENTS_CACHE:
        return _BOARD_CONSTITUENTS_CACHE[cache_key]

    url = (
        "https://push2.eastmoney.com/api/qt/clist/get?"
        f"fid=f3&po=1&pz={limit}&pn=1&np=1&fltt=2&invt=2&fs=b:{board_code}+f:!50&"
        "fields=f12,f14"
    )
    data = fetch_json(url)
    members: list[tuple[str, str]] = []
    for item in (((data or {}).get("data") or {}).get("diff") or []):
        code = str(item.get("f12", "")).strip()
        name = str(item.get("f14", "")).strip()
        if not re.match(r"^\d{6}$", code):
            continue
        members.append((normalize_a_share_ticker(code), name or code))

    _BOARD_CONSTITUENTS_CACHE[cache_key] = members
    return members


def build_theme_candidate_universe(
    theme: str,
    quote: dict[str, Any],
) -> tuple[list[tuple[str, str]], list[dict[str, Any]], str]:
    """动态抓取主题板块成分股，失败时回退到静态名单"""
    dynamic_candidates: list[tuple[str, str]] = []
    matched_boards = match_theme_boards(theme, max_boards=3)
    for idx, board in enumerate(matched_boards):
        limit = THEME_BOARD_MEMBER_LIMITS[min(idx, len(THEME_BOARD_MEMBER_LIMITS) - 1)]
        dynamic_candidates.extend(fetch_eastmoney_board_constituents(board["code"], limit=limit))

    deduped: list[tuple[str, str]] = []
    seen_tickers: set[str] = set()
    for ticker, name in dynamic_candidates:
        if ticker in seen_tickers:
            continue
        seen_tickers.add(ticker)
        deduped.append((ticker, name))
        if len(deduped) >= 12:
            break

    source = "dynamic"
    if len(deduped) < 4:
        source = "fallback"
        for ticker, name in THEME_PEERS_FALLBACK.get(theme, []):
            if ticker in seen_tickers:
                continue
            seen_tickers.add(ticker)
            deduped.append((ticker, name))

    target_ticker = str(quote.get("ticker", ""))
    if target_ticker and target_ticker.endswith((".SH", ".SZ")) and target_ticker not in seen_tickers:
        deduped.append((target_ticker, str(quote.get("name", target_ticker))))

    return deduped, matched_boards, source


def detect_theme_by_board_membership(quote: dict[str, Any]) -> str | None:
    """若文本无法命中主题词，则尝试根据东财板块成员关系识别主题"""
    ticker = str(quote.get("ticker", ""))
    if not ticker.endswith((".SH", ".SZ")):
        return None

    hits: list[tuple[str, int, float]] = []
    for theme in THEME_BOARD_KEYWORDS:
        matched_boards = match_theme_boards(theme, max_boards=3)
        board_hit_count = 0
        best_inflow = float("-inf")
        for board in matched_boards:
            members = fetch_eastmoney_board_constituents(board["code"], limit=30)
            if any(member_ticker == ticker for member_ticker, _ in members):
                board_hit_count += 1
                best_inflow = max(best_inflow, float(board.get("net_inflow", 0) or 0))
        if board_hit_count > 0:
            hits.append((theme, board_hit_count, best_inflow))

    if not hits:
        return None

    hits.sort(key=lambda item: (item[1], item[2]), reverse=True)
    return hits[0][0]


def resolve_ticker(query: str) -> tuple[str, str]:
    """解析股票代码，返回 (ticker, market_type)"""
    query = query.strip().upper()

    # 直接是代码
    if re.match(r"^\d{6}\.(SH|SZ)$", query):
        return query, "A"
    if re.match(r"^\d{6}$", query):
        code = query
        market = "SH" if code.startswith(("6", "5", "11")) else "SZ"
        return f"{code}.{market}", "A"
    if re.match(r"^\d{5}\.HK$", query):
        return query, "HK"
    if re.match(r"^[A-Z]+$", query):
        return query, "US"

    # 中文名映射
    if query in STOCK_MAP:
        ticker = STOCK_MAP[query]
        if ".HK" in ticker:
            return ticker, "HK"
        return ticker, "A"

    # 尝试模糊匹配
    for name, ticker in STOCK_MAP.items():
        if query in name or name in query:
            if ".HK" in ticker:
                return ticker, "HK"
            return ticker, "A"

    # 默认当美股处理
    return query, "US"


# ─── 行情获取 ───────────────────────────────────────────
def fetch_a_share_quote(ticker: str) -> dict | None:
    """获取 A 股/ETF 实时行情（东方财富）"""
    code = ticker.replace(".SH", "").replace(".SZ", "")
    secid = a_share_secid(code)
    url = (
        f"https://push2.eastmoney.com/api/qt/stock/get?secid={secid}&"
        "fields=f43,f44,f45,f46,f47,f48,f57,f58,f60,f116,f117,f170,f162,f167"
    )
    data = fetch_json(url)
    dd = (data or {}).get("data") or {}
    if not dd:
        return None

    price = dd.get("f43", 0) / 100 if dd.get("f43") else 0
    prev_close = dd.get("f60", 0) / 100 if dd.get("f60") else 0
    high = dd.get("f44", 0) / 100 if dd.get("f44") else 0
    low = dd.get("f45", 0) / 100 if dd.get("f45") else 0
    open_price = dd.get("f46", 0) / 100 if dd.get("f46") else 0
    change_pct = dd.get("f170", 0) / 100 if dd.get("f170") else 0
    pe = dd.get("f162", 0) / 100 if dd.get("f162") else None
    pb = dd.get("f167", 0) / 100 if dd.get("f167") else None

    if price <= 0:
        return None

    high52w = max(price, high, prev_close) * 1.25
    low52w = min(price, low, prev_close) * 0.75
    return {
        "ticker": ticker,
        "name": dd.get("f58", ticker),
        "price": price,
        "change_pct": change_pct,
        "high52w": high52w,
        "low52w": low52w,
        "open": open_price,
        "high": high,
        "low": low,
        "prev_close": prev_close,
        "volume": dd.get("f47", 0),
        "amount": dd.get("f48", 0),
        "market_cap": dd.get("f116", 0),
        "float_cap": dd.get("f117", 0),
        "pe": pe,
        "pb": pb,
    }


def fetch_quote(ticker: str, market_type: str) -> dict | None:
    """获取实时行情"""
    try:
        if market_type == "A":
            return fetch_a_share_quote(ticker)
        if market_type == "HK":
            code = ticker.replace(".HK", "").zfill(5)
            symbol = f"hk{code}"
        else:  # US
            symbol = f"us{ticker}"

        url = f"{TENCENT_QUOTE_URL}{symbol}"
        resp = httpx.get(url, timeout=10)
        text = resp.text

        match = re.search(r'="([^"]+)"', text)
        if match:
            parts = match.group(1).split("~")
            if len(parts) >= 35:
                name = parts[1]
                price = float(parts[3]) if parts[3] else 0
                change_pct = float(parts[32]) if parts[32] else 0
                high52w = float(parts[47]) if len(parts) > 47 and parts[47] else price * 1.3
                low52w = float(parts[48]) if len(parts) > 48 and parts[48] else price * 0.7

                if price > 0:
                    return {
                        "ticker": ticker,
                        "name": name,
                        "price": price,
                        "change_pct": change_pct,
                        "high52w": high52w,
                        "low52w": low52w,
                    }
    except Exception as e:
        print(f"[WARN] 行情获取失败: {e}", file=sys.stderr)
    return None


def fetch_market_index_snapshot() -> dict[str, dict[str, Any]]:
    """获取 A 股主要指数，用于相对强弱对比"""
    indices = {
        "上证指数": "1.000001",
        "深证成指": "0.399001",
        "创业板指": "0.399006",
        "沪深300": "1.000300",
    }
    result: dict[str, dict[str, Any]] = {}
    for name, secid in indices.items():
        url = f"https://push2.eastmoney.com/api/qt/stock/get?secid={secid}&fields=f43,f170"
        data = fetch_json(url)
        dd = (data or {}).get("data") or {}
        if not dd:
            continue
        result[name] = {
            "price": dd.get("f43", 0) / 100 if dd.get("f43") else 0,
            "change_pct": dd.get("f170", 0) / 100 if dd.get("f170") else 0,
        }
    return result


def fetch_a_share_context(
    ticker: str,
    *,
    benchmark_ohlcv: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """A 股特有上下文：主力资金、指数比较、北向和板块资金"""
    code = ticker.replace(".SH", "").replace(".SZ", "")
    secid = a_share_secid(code)
    context: dict[str, Any] = {}

    money_url = (
        f"https://push2.eastmoney.com/api/qt/stock/get?secid={secid}&"
        "fields=f62,f184"
    )
    money_data = fetch_json(money_url)
    dd = (money_data or {}).get("data") or {}
    if dd:
        context["main_net_inflow"] = dd.get("f62", 0)
        context["main_net_inflow_pct"] = dd.get("f184", 0) / 100 if dd.get("f184") else 0

    indices = fetch_market_index_snapshot()
    if indices:
        hs300_change = indices.get("沪深300", {}).get("change_pct")
        context["indices"] = indices
        context["benchmark_name"] = "沪深300"
        context["benchmark_change_pct"] = hs300_change

    if benchmark_ohlcv is None:
        benchmark_ohlcv = fetch_a_share_kline("1.000300", days=160, is_secid=True)
    technical = build_a_share_technical_context(ticker, benchmark_ohlcv=benchmark_ohlcv)
    if technical:
        context["technical"] = technical

    northbound_url = (
        "https://push2.eastmoney.com/api/qt/kamt.rtmin/get?"
        "fields1=f1,f2,f3,f4&fields2=f51,f52,f53,f54,f55,f56"
    )
    northbound_data = fetch_json(northbound_url)
    rows = ((northbound_data or {}).get("data") or {}).get("s2n") or []
    for row in reversed(rows):
        if isinstance(row, str):
            parts = row.split(",")
            if len(parts) >= 6 and parts[1] != "":
                total = float(parts[5]) if parts[5] else 0
                context["northbound_latest"] = {
                    "time": parts[0],
                    "total_net_buy": total,
                }
                break

    sector_url = (
        "https://push2.eastmoney.com/api/qt/clist/get?"
        "fid=f62&po=1&pz=5&pn=1&np=1&fltt=2&invt=2&"
        "fs=m:90+t:2+f:!50&fields=f14,f62,f184"
    )
    sector_data = fetch_json(sector_url)
    items = ((sector_data or {}).get("data") or {}).get("diff") or []
    if items:
        context["sector_flow_top"] = [
            {
                "name": item.get("f14", ""),
                "net_inflow": item.get("f62", 0),
                "net_inflow_pct": item.get("f184", 0),
            }
            for item in items[:5]
        ]

    return context


def detect_theme(query: str, quote: dict) -> str | None:
    text = " ".join(
        [
            query.upper(),
            str(quote.get("ticker", "")).upper(),
            str(quote.get("name", "")).upper(),
        ]
    )
    for theme, keywords in THEME_KEYWORDS.items():
        if any(keyword.upper() in text for keyword in keywords):
            return theme
    return detect_theme_by_board_membership(quote)


def fetch_theme_context(
    query: str,
    quote: dict,
    *,
    benchmark_ohlcv: list[dict[str, Any]] | None = None,
) -> dict[str, Any] | None:
    """黄金/石油等主题内强弱比较，避免把事件叙事直接当成交易建议"""
    theme = detect_theme(query, quote)
    if not theme:
        return None

    peer_universe, matched_boards, candidate_source = build_theme_candidate_universe(theme, quote)

    if benchmark_ohlcv is None:
        benchmark_ohlcv = fetch_a_share_kline("1.000300", days=160, is_secid=True)

    peers = []
    for ticker, name in peer_universe:
        peer_quote = fetch_quote(ticker, "A")
        if not peer_quote:
            continue
        technical = build_a_share_technical_context(ticker, benchmark_ohlcv=benchmark_ohlcv)
        score = calc_theme_peer_score(peer_quote["change_pct"], technical)
        peers.append(
            {
                "ticker": ticker,
                "name": name,
                "change_pct": peer_quote["change_pct"],
                "price": peer_quote["price"],
                "technical": technical,
                "composite_score": score,
                "rel_5d": (technical or {}).get("rel_5d"),
                "rel_20d": (technical or {}).get("rel_20d"),
            }
        )
    if not peers:
        return None

    peers.sort(
        key=lambda item: (
            item.get("composite_score", -999),
            item.get("change_pct", -999),
        ),
        reverse=True,
    )
    target_rank = next(
        (idx + 1 for idx, item in enumerate(peers) if item["ticker"] == quote["ticker"]),
        None,
    )
    target = next((item for item in peers if item["ticker"] == quote["ticker"]), None)
    return {
        "theme": theme,
        "theme_label": THEME_LABELS.get(theme, theme),
        "leader": peers[0],
        "target": target,
        "peers": peers,
        "matched_boards": matched_boards,
        "candidate_source": candidate_source,
        "target_rank": target_rank,
        "peer_count": len(peers),
        "score_basis": "0.25*日涨跌 + 0.35*5日相对强弱 + 0.40*20日相对强弱",
    }


def fetch_macro() -> dict[str, Any]:
    """获取实时宏观摘要，替代写死的静态数字"""
    snippets = []

    for label, query in MACRO_QUERIES:
        candidates = fetch_tavily_results(
            query,
            max_results=1,
            search_depth="basic",
            time_range="day",
        )
        if not candidates:
            candidates = fetch_ddg_results(query, kind="news", max_results=2, timelimit="d")
        if not candidates:
            candidates = fetch_ddg_results(query, kind="text", max_results=2, timelimit="d")
        if not candidates:
            continue
        top = candidates[0]
        snippets.append(
            {
                "label": label,
                "title": top.get("title", ""),
                "content": top.get("content", ""),
                "url": top.get("url", ""),
                "source": top.get("source", ""),
            }
        )
    return {"snippets": snippets}


# ─── 新闻搜索 ───────────────────────────────────────────
def fetch_news(ticker: str, name: str, market_type: str) -> list[dict]:
    """获取实时新闻"""
    try:
        if market_type == "A":
            en_query = f"{name} China stock news"
            cn_query = f"{name} 股票 最新消息"
            fallback_queries = [
                f"{name} latest news",
                f"{name} 股票 研报 公告",
                f"{name} site:eastmoney.com",
            ]
        elif market_type == "HK":
            en_query = f"{name} Hong Kong stock news"
            cn_query = f"{name} 港股 最新消息"
            fallback_queries = [f"{name} latest news", f"{name} 港股 公告"]
        else:
            en_query = f"{ticker} stock news investment"
            cn_query = f"{ticker} 美股 最新消息"
            fallback_queries = [f"{ticker} latest news", f"{ticker} earnings guidance"]

        results: list[dict[str, Any]] = []
        for query in (en_query, cn_query):
            results.extend(fetch_tavily_results(query, max_results=3, search_depth="basic", time_range="week"))

        results = dedupe_items(results)
        if len(results) < 3:
            for query in fallback_queries:
                results.extend(fetch_ddg_results(query, kind="news", max_results=3, timelimit="w"))
                if len(dedupe_items(results)) >= 5:
                    break

        if len(dedupe_items(results)) < 2:
            for query in fallback_queries:
                results.extend(fetch_ddg_results(query, kind="text", max_results=2, timelimit="w"))
                if len(dedupe_items(results)) >= 5:
                    break

        normalized = []
        for item in dedupe_items(results)[:5]:
            source = item.get("source", "")
            if source == "Tavily":
                source = "EN" if re.search(r"[A-Za-z]", item.get("title", "")) else "CN"
            normalized.append(
                {
                    "title": item.get("title", ""),
                    "content": item.get("content", ""),
                    "url": item.get("url", ""),
                    "source": source or "DDG",
                }
            )

        return normalized
    except Exception as e:
        print(f"[WARN] 新闻搜索失败: {e}", file=sys.stderr)
        return []


# ─── LLM 分析 ───────────────────────────────────────────
def analyze_with_llm(
    quote: dict,
    macro: dict[str, Any],
    news: list[dict],
    a_share_context: dict[str, Any] | None,
    theme_context: dict[str, Any] | None,
) -> dict | None:
    """调用 DeepSeek 进行深度分析"""
    deepseek_api_key = get_deepseek_api_key()
    if not deepseek_api_key:
        print("[ERROR] 未找到 DeepSeek API Key", file=sys.stderr)
        return None

    evidence = {
        "quote": quote,
        "macro": macro,
        "news": news,
        "a_share_context": a_share_context,
        "theme_context": theme_context,
    }

    prompt = f"""你是一名买方投资分析师，目标不是讲故事，而是判断“这个标的现在有没有可交易的超额收益”。

【核心原则】
- 先看价格和相对强弱，再解释新闻。
- 不能把“地缘冲突/宏观事件”直接等同于“交易建议”。
- 如果证据不足、价格确认不足、或目标明显跑输基准，优先给“观望”。

【特别约束】
1. A股做多前必须审视：
   - 相对沪深300/主要指数的强弱
   - 5日/20日相对沪深300的强弱是否持续为正
   - 是否站上20日/60日均线，RSI与量比是否支持
   - 主力净流入是否支持
   - 北向/板块资金是否配合
   若目标跑输基准、5日和20日相对强弱都为负，且资金不支持，不得给高置信做多。
2. 黄金/石油等宏观主题不得仅凭冲突升级机械看多。
   必须确认：
   - 目标自身价格方向
   - 主题内是否有更强领涨标的
   - 若 theme_context 提供 matched_boards，应以这些东方财富板块成分股作为比较池
   - 主题排序要参考当日表现和5日/20日相对强弱，不能只看当天涨跌
   - 主题是否出现明显分化
   如果目标不是主题强者，即使事件利多，也应降低置信度或观望。
3. 如果新闻是泛行业叙事，但没有落到具体可交易标的的价格和资金确认，方向应偏保守。
4. 你的文字判断必须和证据字段保持一致：
   - 若 target_rank=1，不要声称“存在更强主题标的”
   - 若 target_rank>1，不要把目标描述成主题龙头
   - 若 rel_5d/rel_20d 为负或趋势为走弱，理由里必须体现这一点

【证据数据】
{json.dumps(evidence, ensure_ascii=False, indent=2)}

【输出要求】
输出严格的 JSON 格式：

{{
  "marketConsensus": "市场主流看法（一句话）",
  "systemConclusion": "你的独立判断（一句话）",
  "expectationGap": "高/中/低",
  "causalChain": ["因素A", "→ 导致B", "→ 影响C", "→ 标的受益/受损"],
  "direction": "做多/做空/观望",
  "confidence": 65,
  "horizonScores": {{
    "0-24h": {{ "direction": "看涨/看跌/中性", "confidence": 60 }},
    "1-3d": {{ "direction": "看涨/看跌/中性", "confidence": 70 }},
    "3-10d": {{ "direction": "看涨/看跌/中性", "confidence": 75 }}
  }},
  "benchmarkView": "例如：相对沪深300跑赢1.8个百分点 / 暂无",
  "trendView": "例如：5日相对沪深300 +1.2pct / 20日相对沪深300 +4.8pct；较20日线 +3.1%；趋势 强势上行 / 暂无",
  "themeView": "例如：黄金主题内排名2/4，领涨为山东黄金 / 暂无",
  "dataQuality": "高/中/低",
  "entryZone": [价格下限, 价格上限],
  "stopLoss": "-5%",
  "takeProfit": "+15%",
  "positionSize": 0.1,
  "reasoning": "核心逻辑（2-3句话）"
}}"""

    try:
        resp = httpx.post(
            DEEPSEEK_API_URL,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {deepseek_api_key}",
            },
            json={
                "model": "deepseek-chat",
                "messages": [
                    {"role": "system", "content": "你是专业量化投资分析师，输出严格 JSON。"},
                    {"role": "user", "content": prompt},
                ],
                "temperature": 0.3,
                "max_tokens": 2000,
            },
            timeout=60,
        )

        if resp.status_code == 200:
            data = resp.json()
            content = data["choices"][0]["message"]["content"]
            # 提取 JSON
            match = re.search(r"\{[\s\S]*\}", content)
            if match:
                return json.loads(match.group(0))
    except Exception as e:
        print(f"[ERROR] LLM 分析失败: {e}", file=sys.stderr)
    return None


def apply_guardrails(
    analysis: dict | None,
    quote: dict,
    macro: dict[str, Any],
    news: list[dict],
    a_share_context: dict[str, Any] | None,
    theme_context: dict[str, Any] | None,
) -> dict | None:
    """用硬规则约束 LLM 输出，减少“事件驱动想当然”的误判"""
    if not analysis:
        return None

    reasoning_notes = []
    data_points = 1 + min(len(news), 2) + min(len(macro.get("snippets", [])), 2)
    if a_share_context:
        data_points += 2
        if a_share_context.get("technical"):
            data_points += 2
    if theme_context:
        data_points += 1

    data_quality = "高" if data_points >= 5 else "中" if data_points >= 3 else "低"
    analysis["dataQuality"] = data_quality

    if a_share_context:
        bench = a_share_context.get("benchmark_change_pct")
        technical = a_share_context.get("technical") or {}
        if technical:
            analysis["trendView"] = build_trend_view(technical)
        if bench is not None:
            relative = quote["change_pct"] - bench
            analysis["benchmarkView"] = f"相对沪深300 {'跑赢' if relative >= 0 else '跑输'} {abs(relative):.2f} 个百分点"
            main_pct = a_share_context.get("main_net_inflow_pct", 0)
            if (
                analysis.get("direction") == "做多"
                and relative < 0
                and main_pct <= 0
            ):
                analysis["direction"] = "观望"
                analysis["confidence"] = min(int(analysis.get("confidence", 50)), 55)
                analysis["expectationGap"] = "低"
                reasoning_notes.append("A股目标跑输沪深300且主力资金未确认，做多信号降级为观望")
        elif "benchmarkView" not in analysis:
            analysis["benchmarkView"] = "暂无"
        if "trendView" not in analysis:
            analysis["trendView"] = "暂无"

        rel_5d = technical.get("rel_5d")
        rel_20d = technical.get("rel_20d")
        dma20_pct = technical.get("dma20_pct")
        dma60_pct = technical.get("dma60_pct")
        volume_ratio = technical.get("volume_ratio", 1.0)
        trend_label = technical.get("trend_label")

        if (
            analysis.get("direction") == "做多"
            and rel_5d is not None
            and rel_20d is not None
            and rel_5d < 0
            and rel_20d < 0
        ):
            analysis["direction"] = "观望"
            analysis["confidence"] = min(int(analysis.get("confidence", 50)), 55)
            analysis["expectationGap"] = "低"
            reasoning_notes.append("5日和20日均跑输沪深300，中短期相对强弱不足，避免逆势做多")

        if (
            analysis.get("direction") == "做多"
            and dma20_pct is not None
            and dma60_pct is not None
            and dma20_pct < 0
            and dma60_pct < 0
            and volume_ratio < 1
        ):
            analysis["confidence"] = min(int(analysis.get("confidence", 50)), 58)
            reasoning_notes.append("价格位于20日和60日均线下方且量能未放大，追多性价比偏低")

        if analysis.get("direction") == "做多" and trend_label in {"走弱", "偏弱震荡"}:
            analysis["confidence"] = min(int(analysis.get("confidence", 50)), 58)
            reasoning_notes.append("趋势结构偏弱，做多结论需要更高确认度")

    if theme_context:
        rank = theme_context.get("target_rank")
        peer_count = theme_context.get("peer_count")
        leader = theme_context.get("leader") or {}
        target = theme_context.get("target") or {}
        matched_boards = theme_context.get("matched_boards") or []
        if rank and peer_count:
            leader_rel_20d = leader.get("rel_20d")
            suffix = f"，龙头20日相对强弱 {leader_rel_20d:+.2f}pct" if leader_rel_20d is not None else ""
            board_names = "/".join(board.get("name", "") for board in matched_boards[:2] if board.get("name"))
            pool_suffix = f"，候选池: {board_names}" if board_names else ""
            theme_label = theme_context.get("theme_label", theme_context.get("theme", "主题"))
            analysis["themeView"] = (
                f"{theme_label}主题内排名 {rank}/{peer_count}，领涨为 {leader.get('name', 'N/A')}{suffix}{pool_suffix}"
            )
            leader_adv = leader.get("change_pct", 0) - quote["change_pct"]
            score_gap = (leader.get("composite_score", 0) or 0) - (target.get("composite_score", 0) or 0)
            target_rel_20d = target.get("rel_20d")
            if (
                analysis.get("direction") == "做多"
                and rank > 1
                and (leader_adv > 2 or score_gap > 2)
            ):
                analysis["confidence"] = min(int(analysis.get("confidence", 50)), 58)
                reasoning_notes.append("主题内存在更强领涨标的，当前目标不是最优交易载体")
            if (
                analysis.get("direction") == "做多"
                and quote["change_pct"] < 0
                and rank > 1
            ):
                analysis["direction"] = "观望"
                analysis["expectationGap"] = "低"
                reasoning_notes.append("主题事件存在但目标本身价格未确认，避免机械追多")
            if (
                analysis.get("direction") == "做多"
                and rank > max(2, peer_count // 2)
                and target_rel_20d is not None
                and target_rel_20d < 0
            ):
                analysis["direction"] = "观望"
                analysis["confidence"] = min(int(analysis.get("confidence", 50)), 55)
                analysis["expectationGap"] = "低"
                reasoning_notes.append("主题内排序靠后且20日相对强弱为负，不适合作为本轮主题主攻标的")
        elif "themeView" not in analysis:
            analysis["themeView"] = "暂无"

    if "trendView" not in analysis:
        analysis["trendView"] = "暂无"

    if len(news) <= 1 and analysis.get("direction") == "做多" and analysis.get("confidence", 0) > 70:
        analysis["confidence"] = 65
        reasoning_notes.append("新闻证据有限，置信度下调")

    if data_quality == "低" and analysis.get("direction") == "做多":
        analysis["confidence"] = min(int(analysis.get("confidence", 50)), 60)
        reasoning_notes.append("可验证数据偏少，避免高置信度做多")

    if reasoning_notes:
        base_reasoning = analysis.get("reasoning", "").strip()
        extras = "；".join(reasoning_notes)
        analysis["reasoning"] = f"{base_reasoning}；{extras}" if base_reasoning else extras

    return analysis


# ─── 格式化输出 ───────────────────────────────────────────
def format_output(quote: dict, news: list, analysis: dict | None) -> str:
    """格式化输出结果"""
    lines = []
    lines.append(f"🎯 **{quote['name']}** ({quote['ticker']})")
    lines.append(f"💰 当前价格: {quote['price']:.2f} ({quote['change_pct']:+.2f}%)")
    lines.append(f"📊 52周区间: {quote['low52w']:.2f} - {quote['high52w']:.2f}")
    lines.append("")

    # 核心情报
    if news:
        lines.append("📰 **核心情报**")
        for item in news:
            tag = "🌐" if item["source"] == "EN" else "🇨🇳"
            lines.append(f"  {tag} {item['title']}")
        lines.append("")

    # LLM 分析结果
    if analysis:
        gap = analysis.get("expectationGap", "中")
        gap_emoji = {"高": "🔥", "中": "⚡", "低": "💤"}.get(gap, "")

        lines.append(f"🎲 **预期差: {gap}** {gap_emoji}")
        lines.append(f"  市场共识: {analysis.get('marketConsensus', 'N/A')}")
        lines.append(f"  系统结论: {analysis.get('systemConclusion', 'N/A')}")
        if analysis.get("dataQuality"):
            lines.append(f"  数据质量: {analysis.get('dataQuality')}")
        lines.append("")

        if analysis.get("benchmarkView") and analysis.get("benchmarkView") != "暂无":
            lines.append(f"📐 **基准比较** {analysis.get('benchmarkView')}")
        if analysis.get("trendView") and analysis.get("trendView") != "暂无":
            lines.append(f"📈 **趋势强弱** {analysis.get('trendView')}")
        if analysis.get("themeView") and analysis.get("themeView") != "暂无":
            lines.append(f"🥇 **主题强弱** {analysis.get('themeView')}")
        if analysis.get("benchmarkView") or analysis.get("trendView") or analysis.get("themeView"):
            lines.append("")

        # 因果链
        chain = analysis.get("causalChain", [])
        if chain:
            lines.append("🔗 **因果传导链**")
            lines.append(f"  {' → '.join(chain)}")
            lines.append("")

        # 时间窗口
        horizons = analysis.get("horizonScores", {})
        if horizons:
            lines.append("⏱️ **多时间窗口**")
            for h, score in horizons.items():
                dir_emoji = {"看涨": "📈", "看跌": "📉", "中性": "➡️"}.get(score.get("direction", ""), "")
                lines.append(f"  {h}: {score.get('direction', 'N/A')} {dir_emoji} ({score.get('confidence', 0)}%)")
            lines.append("")

        # 交易计划
        direction = analysis.get("direction", "观望")
        dir_emoji = {"做多": "🟢", "做空": "🔴", "观望": "⚪"}.get(direction, "")

        lines.append(f"📋 **交易计划** {dir_emoji} {direction}")
        entry = analysis.get("entryZone", [])
        if entry and len(entry) == 2:
            lines.append(f"  入场区间: {entry[0]:.2f} - {entry[1]:.2f}")
        lines.append(f"  止损: {analysis.get('stopLoss', 'N/A')}")
        lines.append(f"  止盈: {analysis.get('takeProfit', 'N/A')}")
        lines.append(f"  建议仓位: {analysis.get('positionSize', 0) * 100:.0f}%")
        lines.append("")

        # 核心逻辑
        reasoning = analysis.get("reasoning", "")
        if reasoning:
            lines.append(f"💡 {reasoning}")
    else:
        lines.append("⚠️ LLM 分析失败，请稍后重试")

    lines.append("")
    lines.append(f"_分析时间: {datetime.now().strftime('%Y-%m-%d %H:%M')}_")

    return "\n".join(lines)


# ─── 主函数 ───────────────────────────────────────────
def main():
    parser = argparse.ArgumentParser(description="Alpha Assistant - 投资分析工具")
    parser.add_argument("query", help="股票代码或名称")
    parser.add_argument("--json", action="store_true", help="输出 JSON 格式")
    args = parser.parse_args()

    print(f"[INFO] 分析: {args.query}", file=sys.stderr)

    # 1. 解析股票代码
    ticker, market_type = resolve_ticker(args.query)
    print(f"[INFO] 解析为: {ticker} ({market_type})", file=sys.stderr)

    # 2. 获取行情
    quote = fetch_quote(ticker, market_type)
    if not quote:
        print(f"❌ 无法获取 {args.query} 的行情数据")
        sys.exit(1)
    print(f"[INFO] 行情: {quote['name']} @ {quote['price']}", file=sys.stderr)

    # 3. 获取宏观指标
    macro = fetch_macro()

    # 4. 获取 A 股和主题上下文
    benchmark_ohlcv = fetch_a_share_kline("1.000300", days=160, is_secid=True) if market_type == "A" else None
    a_share_context = (
        fetch_a_share_context(ticker, benchmark_ohlcv=benchmark_ohlcv)
        if market_type == "A"
        else None
    )
    theme_context = fetch_theme_context(args.query, quote, benchmark_ohlcv=benchmark_ohlcv)

    # 5. 获取实时新闻
    print("[INFO] 搜索实时新闻...", file=sys.stderr)
    news = fetch_news(ticker, quote["name"], market_type)
    print(f"[INFO] 获取到 {len(news)} 条新闻", file=sys.stderr)

    # 6. LLM 深度分析
    print("[INFO] 深度分析中...", file=sys.stderr)
    analysis = analyze_with_llm(quote, macro, news, a_share_context, theme_context)
    analysis = apply_guardrails(analysis, quote, macro, news, a_share_context, theme_context)

    # 7. 输出结果
    if args.json:
        result = {
            "quote": quote,
            "macro": macro,
            "news": news,
            "a_share_context": a_share_context,
            "theme_context": theme_context,
            "analysis": analysis,
            "timestamp": datetime.now().isoformat(),
        }
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        print(format_output(quote, news, analysis))


if __name__ == "__main__":
    main()
