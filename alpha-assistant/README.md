# Alpha Assistant

这是仓库里单独保存的一套 A 股 / 港股 / 美股分析脚本。

## 迁移说明

这份目录现在主要作为备份副本保留。

正式维护仓库已经迁移到：

```text
https://github.com/luckyzhou2023/openclaw-alpha-assistant
```

如果后面继续开发、提交或整理，建议优先在新仓库中进行。

当前最核心的文件是：

```text
alpha-assistant/scripts/analyze.py
```

## 这套脚本是做什么的

输入一个股票代码或名称，脚本会尝试输出：

- 实时行情
- 新闻和宏观摘要
- 主题识别
- 同主题相对强弱
- 交易方向判断

## 目录说明

```text
alpha-assistant/
├── README.md
├── SKILL.md
└── scripts/
    └── analyze.py
```

## 文件说明

- `SKILL.md`
  给 OpenClaw / skill 系统看的说明文件
- `scripts/analyze.py`
  真正执行分析逻辑的 Python 脚本

## 如何本地运行

前提：

- Python 3.10+
- `uv`

示例：

```bash
uv run --script alpha-assistant/scripts/analyze.py "紫金矿业"
```

或者：

```bash
uv run --script alpha-assistant/scripts/analyze.py "601899" --json
```

## 当前特点

这版脚本已经包含：

- 新闻 / 宏观 fallback
- A 股相对强弱、均线、RSI、量比
- 东方财富板块动态匹配
- 主题板块优先级白名单
- 动态候选池和主题内排序

## 适合怎么维护

如果你以后继续改这套系统，优先看这几个区域：

- 主题关键词和板块映射
- 东方财富板块匹配
- 动态候选池构建
- 交易判断和 guardrails

## 说明

这个目录目前更像“脚本备份 + 版本管理”，不是完整的独立 Python 包。
如果以后你想把它做成单独项目，可以再补：

- `requirements.txt` 或 `pyproject.toml`
- 更完整的使用文档
- 示例输出
