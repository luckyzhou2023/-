export interface Agent {
  id: string;
  name: string;
  type: 'Sovereign' | 'Financial' | 'Industrial' | 'Technological' | 'Energy' | 'Logistics' | 'Non-State';
  sector?: string; // Specific industry or domain
  region?: string; // Geographic focus
  objectives: string[];
  influence: number; // 0-100
  leverage: string[]; // Key assets or powers they hold
  avatar: string;
  contextualRole: string; // Their specific role in the current intelligence context
  hiddenTies: string[]; // Hidden relationships or agendas with other entities
}

export interface MarketSignal {
  market: 'A-Share' | 'US-Stock' | 'Global' | 'Crypto' | 'Commodities' | 'Forex' | 'Fixed-Income';
  asset: string;
  sentiment: 'Bullish' | 'Bearish' | 'Neutral';
  alphaScore: number; // -100 to 100
  conviction: number; // 0-100, confidence level
  timeframe: 'Short' | 'Medium' | 'Long';
  logic: string;
  riskFactor: string; // Key risk or counter-argument
}

export interface SimulationStep {
  id: string;
  timestamp: string;
  event: string;
  deepReasoning: string; // The "Thinking" process of the model
  agentManeuvers: { 
    agentName: string; 
    action: string; 
    strategicIntent: string;
    marketReaction: string;
  }[];
  marketSignals: MarketSignal[];
  volatilityIndex: number; // 0-100
}

export interface WorldBranch {
  id: string;
  name: string;
  description: string;
  probability: number;
  steps: SimulationStep[];
  divergencePoint: string; // What caused this branch to split
}

export interface ProphetState {
  status: 'idle' | 'initializing' | 'simulating' | 'completed';
  currentWorkflowStep?: 1 | 2 | 3 | 4 | 5;
  seed: string;
  branches: WorldBranch[];
  globalStability: number; // 0-100
  topAlphaSignals: MarketSignal[];
}
