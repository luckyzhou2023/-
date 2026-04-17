import { ScoringDimension } from '../types';

export const SCORING_DIMENSIONS: ScoringDimension[] = [
  {
    id: 'purity',
    name: '概念纯度',
    nameEn: 'Concept Purity',
    icon: '📡',
    desc: '标的核心业务与目标概念的直接关联程度。纯度越高，受事件驱动的弹性越大。',
    weight: 0.20,
    max: 5,
    scoringGuide: {
      1: '间接关联，概念占营收 <10%，或只是"蹭概念"的边缘标的',
      2: '有一定关联，概念占营收 10-30%，但不是主营方向',
      3: '中等关联，概念占营收 30-50%，是重要业务线之一',
      4: '高度关联，概念占营收 50-80%，是核心业务方向',
      5: '纯正标的，概念占营收 >80%，市场公认的板块龙头/纯正标的',
    },
  },
  {
    id: 'expectation-gap',
    name: '预期差',
    nameEn: 'Expectation Gap',
    icon: '📊',
    desc: '市场对该事件/概念的定价程度。如果已被充分预期（股价已大幅上涨），则存在"利好出尽"风险。',
    weight: 0.20,
    max: 5,
    scoringGuide: {
      1: '完全 price in：标的已连续上涨 >15%，市场一致预期强烈，仓位拥挤',
      2: '大部分已定价：标的已涨 8-15%，主流分析师已覆盖，但仍有分歧',
      3: '部分定价：标的已有小幅反应（3-8%），市场开始关注但未形成共识',
      4: '初步定价：标的尚无明显反应，仅少数投资者关注',
      5: '完全未定价：黑天鹅/意外事件，市场毫无准备，标的股价未反应',
    },
  },
  {
    id: 'capital-consensus',
    name: '资金共识',
    nameEn: 'Capital Consensus',
    icon: '💰',
    desc: '主力资金（北向资金、融资余额、主力净流入）是否在流入该板块和个股。资金是最诚实的信号。',
    weight: 0.15,
    max: 5,
    scoringGuide: {
      1: '资金大幅流出：北向净卖出，融资余额下降，主力净流出明显',
      2: '资金小幅流出：资金面偏弱，无明显增量资金',
      3: '资金中性：无明显流入流出，观望为主',
      4: '资金小幅流入：北向小幅买入，融资余额温和上升',
      5: '资金大幅流入：北向大幅买入，融资余额快速上升，主力净流入显著',
    },
  },
  {
    id: 'technical-position',
    name: '技术位置',
    nameEn: 'Technical Position',
    icon: '📐',
    desc: '当前价格在技术面的位置。超跌反弹空间大，高位追涨风险高。',
    weight: 0.15,
    max: 5,
    scoringGuide: {
      1: '严重超买：RSI>80，远离均线，连续放量滞涨，MACD顶背离',
      2: '偏高位：接近前高阻力，上方套牢盘较重',
      3: '中性位置：均线附近，无明显超买超卖信号',
      4: '偏低位：接近支撑位，有企稳迹象，均线开始拐头',
      5: '严重超跌：RSI<20，远低于均线，有止跌放量信号，MACD底背离',
    },
  },
  {
    id: 'policy-synergy',
    name: '政策加持',
    nameEn: 'Policy Synergy',
    icon: '🏛️',
    desc: '是否有国内政策催化剂与海外事件形成共振。双重催化比单一驱动更有持续性。',
    weight: 0.15,
    max: 5,
    scoringGuide: {
      1: '政策逆风：国内政策明确打压该方向（如房地产调控期的地产股）',
      2: '无政策催化：纯海外事件驱动，国内无对应政策',
      3: '中性政策环境：无明确打压也无明确支持',
      4: '有政策支持：国内有相关产业政策，但力度一般',
      5: '强政策共振：国内重大政策+海外事件双重催化（如美国AI概念+国内数字经济政策）',
    },
  },
  {
    id: 'elasticity',
    name: '弹性系数',
    nameEn: 'Elasticity',
    icon: '🎯',
    desc: '标的对事件的价格弹性。小市值+高敞口=高弹性，大蓝筹弹性低但确定性高。',
    weight: 0.10,
    max: 5,
    scoringGuide: {
      1: '极低弹性：超大盘股（>2000亿市值），业务多元化，事件影响被稀释',
      2: '低弹性：大盘股（500-2000亿），概念只是业务之一',
      3: '中等弹性：中盘股（100-500亿），概念是重要业务',
      4: '高弹性：中小盘（30-100亿），概念是核心业务',
      5: '极高弹性：小盘纯正标的（<30亿），几乎完全由该概念驱动',
    },
  },
  {
    id: 'time-window',
    name: '时效窗口',
    nameEn: 'Time Window',
    icon: '⏰',
    desc: '从信号出现到 A 股最佳介入时间窗。太早无催化，太迟已反应。',
    weight: 0.05,
    max: 5,
    scoringGuide: {
      1: '窗口已关闭：事件已发生多日，A股已充分反应，追高风险极大',
      2: '窗口即将关闭：A股已反应1-2天，仅剩尾部动量',
      3: '窗口正在开启：事件刚发生，A股即将（或刚开始）反应',
      4: '窗口提前布局：事件高概率将发生，可在发酵期提前布局',
      5: '最佳窗口：处于事件确认但A股尚未反应的信息差阶段',
    },
  },
];

export function calculateWeightedScore(
  scores: Record<string, number>
): { total: number; breakdown: { id: string; weighted: number }[] } {
  const breakdown = SCORING_DIMENSIONS.map(dim => ({
    id: dim.id,
    weighted: (scores[dim.id] || 0) * dim.weight * 20,
  }));
  const total = breakdown.reduce((sum, b) => sum + b.weighted, 0);
  return { total: Math.round(total * 10) / 10, breakdown };
}
