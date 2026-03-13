import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { Agent, WorldBranch, SimulationStep, MarketSignal } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
const STRATEGIC_MODEL = "gemini-3.1-pro-preview"; 

export async function fetchHighValueIntelligence(topic: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: STRATEGIC_MODEL,
    contents: `作为一名顶级情报分析师，请针对以下主题检索并总结当前的真实世界高价值战略情报：
    主题: "${topic}"
    
    要求：
    1. 必须基于真实的、近期的全球新闻和地缘政治动态。
    2. 提取具有“情报价值”的信息，即那些可能引发连锁反应的事件（如政策突变、军事动向、技术突破、供应链中断）。
    3. 总结为一段简洁但信息密度极高的“情报种子”，字数在 200 字以内。
    4. 语气要冷峻、客观、专业。`,
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  return response.text || "未能获取有效情报。";
}

export async function initializeStrategicAgents(seed: string): Promise<Agent[]> {
  const response = await ai.models.generateContent({
    model: STRATEGIC_MODEL,
    contents: `基于以下情报种子，采用“动态关联路径”逻辑初始化一个高度复杂的战略图谱：
    种子: "${seed}"
    
    选取逻辑要求：
    1. 路径追踪：不要死板地填充固定类别，而是沿着该情报可能引发的“价值链”或“连锁反应路径”寻找 8-10 个关键实体。
    2. 权重分配：根据情报属性动态分配席位。例如：金融危机则侧重央行与对冲基金；技术封锁则侧重专利持有者与设备商。
    3. 必须包含：
       - 至少一个“影子行为体” (Shadow Entity)：不常出现在头条但掌握关键隐性杠杆的实体。
       - 至少一个“颠覆者/黑马” (Disruptor)：可能利用此局势实现非线性扩张的小型或新兴力量。
    4. 深度关联：识别实体间隐藏的利益纽带、历史积怨或秘密议程。
    
    对于每个实体，请提供：
    - 名称 (中文)
    - 类型 (Sovereign, Financial, Industrial, Technological, Energy, Logistics, Non-State)
    - 领域/行业 (Sector)
    - 核心区域 (Region)
    - 3个核心战略目标 (中文)
    - 影响力 (0-100)
    - 3个关键杠杆/资产 (中文)
    - 代表性图标 (Emoji)
    - 语境角色 (ContextualRole): 在当前情报背景下的具体定位（如“关键原材料守门人”、“流动性提供者”等）
    - 隐藏纽带 (HiddenTies): 与其他实体或利益集团的隐秘联系
    
    请以 JSON 数组形式返回。`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            type: { type: Type.STRING, enum: ["Sovereign", "Financial", "Industrial", "Technological", "Energy", "Logistics", "Non-State"] },
            sector: { type: Type.STRING },
            region: { type: Type.STRING },
            objectives: { type: Type.ARRAY, items: { type: Type.STRING } },
            influence: { type: Type.NUMBER },
            leverage: { type: Type.ARRAY, items: { type: Type.STRING } },
            avatar: { type: Type.STRING },
            contextualRole: { type: Type.STRING },
            hiddenTies: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ["name", "type", "sector", "region", "objectives", "influence", "leverage", "avatar", "contextualRole", "hiddenTies"],
        },
      },
    },
  });

  const data = JSON.parse(response.text || "[]");
  return data.map((a: any, i: number) => ({ ...a, id: `agent-${i}` }));
}

export async function simulateStrategicStep(
  branchName: string, 
  seed: string, 
  agents: Agent[], 
  history: SimulationStep[]
): Promise<SimulationStep> {
  const response = await ai.models.generateContent({
    model: STRATEGIC_MODEL,
    contents: `战略推演协议：
    分支: ${branchName}
    初始情报: ${seed}
    活跃战略实体: ${JSON.stringify(agents)}
    历史轨迹: ${history.map(h => h.event).join(" -> ")}
    
    任务：
    1. 综合推演下一个高影响力的地缘政治、经济或技术事件。
    2. 进行深度战略推理：分析二阶和三阶效应。特别关注跨领域的连锁反应（例如：地缘冲突 -> 能源价格飙升 -> 物流中断 -> 科技供应链断裂 -> 全球通胀与金融波动）。
    3. 考虑博弈论、激励结构和隐藏议程。分析实体间如何通过其“杠杆”进行博弈。
    4. 详细描述策略：为每个参与者定义其具体行动、背后的战略意图以及触发的即时市场反应。
    5. 生成阿尔法信号：识别 A 股、美股、加密货币、大宗商品、外汇及全球债市中受影响不成比例的具体资产。请提供 15-20 个典型的标的，涵盖：
       - A 股重点板块 (如：半导体、新能源、军工、大金融、中特估、白酒、低空经济)
       - 美股核心资产 (如：Mag 7 科技巨头、半导体设备、生物医药、工业自动化)
       - 加密货币 (如：BTC, ETH, 关键 DeFi 协议, 基础设施代币)
       - 全球大宗商品 (如：黄金、原油、天然气、铜、锂、铀、农产品)
       - 关键外汇/利率 (如：美元指数、美债收益率、日元、离岸人民币)
       - 新兴市场机会 (如：印度 Nifty 50, 东南亚科技)
    6. 提供阿尔法分数（-100 到 100）、时间范围和底层逻辑。
    7. 计算波动率：评估整体系统压力（0-100）。
    
    输出格式：返回一个符合 SimulationStep 接口的 JSON 对象。所有文本内容必须使用中文。`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          event: { type: Type.STRING },
          deepReasoning: { type: Type.STRING },
          agentManeuvers: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                agentName: { type: Type.STRING },
                action: { type: Type.STRING },
                strategicIntent: { type: Type.STRING },
                marketReaction: { type: Type.STRING },
              },
              required: ["agentName", "action", "strategicIntent", "marketReaction"],
            },
          },
          marketSignals: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                market: { type: Type.STRING, enum: ["A-Share", "US-Stock", "Global", "Crypto", "Commodities", "Forex", "Fixed-Income"] },
                asset: { type: Type.STRING },
                sentiment: { type: Type.STRING, enum: ["Bullish", "Bearish", "Neutral"] },
                alphaScore: { type: Type.NUMBER },
                timeframe: { type: Type.STRING, enum: ["Short", "Medium", "Long"] },
                logic: { type: Type.STRING },
              },
              required: ["market", "asset", "sentiment", "alphaScore", "timeframe", "logic"],
            },
          },
          volatilityIndex: { type: Type.NUMBER },
        },
        required: ["event", "deepReasoning", "agentManeuvers", "marketSignals", "volatilityIndex"],
      },
    },
  });

  const data = JSON.parse(response.text || "{}");
  return {
    ...data,
    id: Math.random().toString(36).substr(2, 9),
    timestamp: new Date().toLocaleTimeString(),
  };
}
