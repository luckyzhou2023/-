import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { Agent, WorldBranch, SimulationStep, MarketSignal } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
const STRATEGIC_MODEL = "gemini-3.1-pro-preview"; 

export async function initializeStrategicAgents(seed: string): Promise<Agent[]> {
  const response = await ai.models.generateContent({
    model: STRATEGIC_MODEL,
    contents: `基于以下情报种子初始化一个高度复杂的平行世界战略图谱：
    种子: "${seed}"
    
    请识别 8-10 个全球关键战略实体，以反映地缘政治、金融、能源、技术和供应链的真实交织情况。
    实体应包括：
    - 主权大国 (Sovereign)
    - 跨国金融巨头或央行 (Financial)
    - 关键工业/军工复合体 (Industrial)
    - 核心技术力量/AI巨头 (Technological)
    - 全球能源巨头/资源垄断者 (Energy)
    - 关键物流节点/航运巨头 (Logistics)
    - 具有影响力的非国家行为体/代理人 (Non-State)
    
    对于每个实体，请提供：
    - 名称 (中文)
    - 类型 (Sovereign, Financial, Industrial, Technological, Energy, Logistics, Non-State)
    - 领域/行业 (Sector)
    - 核心区域 (Region)
    - 3个核心战略目标 (中文)
    - 影响力 (0-100)
    - 3个关键杠杆/资产 (中文)
    - 代表性图标 (Emoji)
    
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
          },
          required: ["name", "type", "sector", "region", "objectives", "influence", "leverage", "avatar"],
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
    5. 生成阿尔法信号：识别 A 股、美股及全球市场中受影响不成比例的具体资产。请提供 10-15 个典型的标的，涵盖：
       - A 股重点板块 (如：半导体、新能源、军工、大金融、中特估、白酒)
       - 美股核心资产 (如：Mag 7 科技巨头、半导体、能源、军工、生物医药)
       - 全球大宗商品 (如：黄金、原油、天然气、铜、锂)
       - 关键外汇/利率 (如：美元指数、美债收益率、离岸人民币)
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
                market: { type: Type.STRING, enum: ["A-Share", "US-Stock", "Global"] },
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
