# luckyzhou2023/-

这个仓库目前包含两部分内容：

1. 一个前端应用
   路径：`src/`
   技术栈：Vite + React + TypeScript
2. 一套 A 股分析脚本
   路径：`alpha-assistant/`
   核心文件：`alpha-assistant/scripts/analyze.py`

## 迁移说明

`alpha-assistant` 现在已经拆分到了一个独立私有仓库中继续维护：

```text
https://github.com/luckyzhou2023/openclaw-alpha-assistant
```

当前这个仓库里的 `alpha-assistant/` 目录暂时保留，作为备份副本。
如果后续继续开发和提交，应该优先在新的独立仓库里进行。

这次整理的目标不是重构代码，而是先把仓库结构说清楚，让你以后自己看 GitHub 时不会一头雾水。

## 目录说明

```text
.
├── alpha-assistant/              # OpenClaw / CLI 用的投资分析脚本
│   ├── README.md
│   ├── SKILL.md
│   └── scripts/
│       └── analyze.py
├── src/                          # 前端应用源码
├── package.json                  # 前端项目脚本与依赖
├── vite.config.ts                # Vite 配置
└── README.md                     # 仓库总说明
```

## 这个仓库现在适合做什么

- 存放和版本管理 `alpha-assistant` 的分析脚本
- 存放一个独立的前端项目
- 作为你自己的 GitHub 备份和整理仓库

## 如何理解“仓库很脏”

我之前说的“很脏”，指的是你本机某个本地 git 工作区里同时混着：

- 很多已修改但未提交的文件
- 很多临时文件
- 很多不相关的新文件

这种状态不代表代码坏了，只是说明：

- 很难看清这次到底改了什么
- 容易误提交不相关文件
- 不适合直接拿来推送到 GitHub

你现在这个 GitHub 仓库本身没有这个问题。它只是之前说明比较少，所以看起来不够清楚。

## 前端项目运行方式

前提：安装 Node.js

1. 安装依赖

```bash
npm install
```

2. 配置环境变量

把 `.env.example` 复制成你自己的本地环境文件，然后填入需要的 Key。

3. 启动开发环境

```bash
npm run dev
```

## alpha-assistant 怎么看

如果你当前主要关心的是投资分析脚本，请直接看：

- `alpha-assistant/README.md`
- `alpha-assistant/SKILL.md`
- `alpha-assistant/scripts/analyze.py`

其中最重要的是：

```text
alpha-assistant/scripts/analyze.py
```

## 下一步建议

如果你后面继续整理这个仓库，我建议按这个顺序来：

1. 先把每个子目录的用途写清楚
2. 再决定哪些内容应该继续放在同一个仓库
3. 最后再考虑要不要把前端项目和投资分析脚本拆成两个独立仓库

对于现在这个阶段，先“不乱、看得懂、容易回溯”最重要。
