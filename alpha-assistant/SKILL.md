---
name: alpha-assistant
description: >-
  阿尔法投资助手 - 深度分析投资标的，提供预期差、因果链、交易计划。
  触发词：分析 [股票], 投资助手, alpha assistant, 深度分析, 预期差分析.
metadata:
  openclaw:
    emoji: "🎯"
    os: ["darwin", "linux"]
    requires:
      bins: ["python3", "bash"]
---

# Alpha Assistant

当用户提到以下触发词时，运行对应命令：

| 触发词 | 命令 |
|--------|------|
| 分析 [股票代码/名称] | `cd ~/.openclaw/workspace/skills/alpha-assistant && uv run --script scripts/analyze.py "[股票]"` |

## 使用示例

- "分析紫金矿业" → 运行分析脚本
- "分析 AAPL" → 运行分析脚本
- "深度分析 601899" → 运行分析脚本

## 输出格式

分析结果包含：
1. 核心情报（5条最新信息：英文源 + 中文源）
2. 市场共识 vs 系统结论
3. 预期差等级（高/中/低）
4. 因果传导链
5. 多时间窗口评分
6. 交易计划（入场区间、止损、止盈、仓位建议）

## 修改说明

- **CLI 脚本**: `~/.openclaw/workspace/skills/alpha-assistant/scripts/analyze.py`
- **Web UI 源码**: `/Users/luckyzhou/阿尔法投资助手（实战版）/`

修改 CLI 脚本后立即生效，无需重启。
修改 Web UI 后需要重新 `npm run build`。
