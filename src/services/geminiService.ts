import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { Agent, SimulationStep } from "../types";

const API_KEY = process.env.GEMINI_API_KEY || "";

if (!API_KEY) {
  console.error(
    "[geminiService] GEMINI_API_KEY is not set. " +
    "Copy .env.example to .env and fill in your key, then restart the dev server."
  );
}

const ai = new GoogleGenAI({ apiKey: API_KEY });
const STRATEGIC_MODEL = "gemini-2.5-pro";

export async function fetchHighValueIntelligence(topic: string): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: STRATEGIC_MODEL,
      contents: `作为一名顶级情报分析师，请针对以下主题检索并总结当前的真实世界高价值战略情报：
    主题: "${topic}"
    
    要求：
    1. 必须基于真实的、近期的全球新闻和地缘政治动态。
    2. 提取具有"情报价值"的信息，即那些可能引发连锁反应的事件（如政策突变、军事动向、技术突破、供应链中断）。
    3. 总结为一段简洁但信息密度极高的"情报种子"，字数在 200 字以内。
    4. 语气要冷峻、客观、专业。`,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    return response.text || "未能获取有效情报。";
  } catch (error) {
    console.error("[fetchHighValueIntelligence] API call failed:", error);
    throw error;
  }
}

export async function initializeStrategicAgents(seed: string): Promise<Agent[]> {
  try {
    const response = await ai.models.generateContent({
      model: STRATEGIC_MODEL,
      contents: `基于以下情报种子，采用"动态关联路径"逻辑初始化一个高度复杂的战略图谱：
    种子: "${seed}"
    
    选取逻辑要求：
    1. 路径追踪：不要死板地填充固定类别，而是沿着该情报可能引发的"价值链"或"连锁反应路径"寻找 8-10 个关键实体。
    2. 权重分配：根据情报属性动态分配席位。例如：金融危机则侧重央行与对冲基金；技术封锁则侧重专利持有者与设备商。
    3. 必须包含：
       - 至少一个"影子行为体" (Shadow Entity)：不常出现在头条但掌握关键隐性杠杆的实体。
       - 至少一个"颠覆者/黑马" (Disruptor)：可能利用此局势实现非线性扩张的小型或新兴力量。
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
    - 语境角色 (ContextualRole): 在当前情报背景下的具体定位（如"关键原材料守门人"、"流动性提供者"等）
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
  } catch (error) {
    console.error("[initializeStrategicAgents] API call failed:", error);
    throw error;
  }
}

export async function simulateStrategicStep(
  branchName: string,
  seed: string,
  agents: Agent[],
  history: SimulationStep[]
): Promise<SimulationStep> {
  try {
    const response = await ai.models.generateContent({
      model: STRATEGIC_MODEL,
      contents: `战略推演与多维投资分析协议：
    分支: ${branchName}
    初始情报: ${seed}
    活跃战略实体: ${JSON.stringify(agents)}
    历史轨迹: ${history.map(h => h.event).join(" -> ")}
    
    任务指令：
    1. 模拟"专家辩论"：在生成信号前，内部模拟三类专家的辩论：
       - 宏观策略师 (Macro Strategist)：关注地缘政治、利率和流动性。
       - 产业分析师 (Sector Analyst)：关注供应链、技术壁垒和竞争格局。
       - 风险管理专家 (Risk Manager)：寻找黑天鹅、尾部风险和逻辑漏洞。
    
    2. 深度推理：分析二阶和三阶效应。特别关注跨领域的连锁反应。
    
    3. 生成阿尔法信号 (15-20个)：
       - 必须涵盖：A股、美股、加密货币、大宗商品、外汇、债市。
       - 每个信号必须包含：
         - 资产名称与市场。
         - 情绪与阿尔法分数。
         - 置信度 (Conviction, 0-100)：反映专家共识程度。
         - 核心逻辑：结合上述专家辩论的综合结论。
         - 风险因子 (Risk Factor)：识别该逻辑失效的关键触发点或对冲风险。
    
    4. 计算波动率：评估整体系统压力（0-100）。
    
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
                  conviction: { type: Type.NUMBER },
                  timeframe: { type: Type.STRING, enum: ["Short", "Medium", "Long"] },
                  logic: { type: Type.STRING },
                  riskFactor: { type: Type.STRING },
                },
                required: ["market", "asset", "sentiment", "alphaScore", "conviction", "timeframe", "logic", "riskFactor"],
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
  } catch (error) {
    console.error("[simulateStrategicStep] API call failed:", error);
    throw error;
  }
}
