export interface ScoringDimension {
  id: string;
  name: string;
  nameEn: string;
  icon: string;
  desc: string;
  weight: number;
  max: number;
  scoringGuide: Record<number, string>;
}

export interface CounterCheck {
  id: string;
  condition: string;
  penaltyScore: number;
  explanation: string;
}

export interface MappingRule {
  title: string;
  icon: string;
  desc: string;
  example: string;
  color: string;
  counterChecks: CounterCheck[];
  tradabilityFilters: string[];
  optimalWindow: string;
}

export interface SignalItem {
  name: string;
  desc: string;
  weight: string;
  lag: string;
}

export interface SignalSource {
  category: string;
  icon: string;
  sources: SignalItem[];
}

export interface TimelineEntry {
  day: string;
  event: string;
  phase: number;
}

export interface CaseStudy {
  us_event: string;
  timeline: TimelineEntry[];
  a_stocks: string;
  lesson: string;
  isFailureCase?: boolean;
  failureAnalysis?: {
    originalRecommendation: string;
    actualResult: string;
    rootCause: string;
    learnedRule: string;
  };
}

export interface StockCandidate {
  name: string;
  code: string;
  sector: string;
  purityScore: number;
  elasticityScore: number;
  technicalScore: number;
  compositeScore: number;
  reasoning: string;
}

export interface MarketTemperature {
  sentimentLevel: 'extreme-fear' | 'fear' | 'neutral' | 'greed' | 'extreme-greed';
  liquidityEnvironment: 'tight' | 'neutral' | 'loose';
  rotationPhase: string;
  overallConfidenceMultiplier: number;
}

export interface AlphaSignal {
  concept: string;
  direction: 'bullish' | 'bearish' | 'neutral';
  bullCase: string;
  bearCase: string;
  expectationGap: number;
  scoringResult: {
    dimensions: { dimensionId: string; score: number }[];
    weightedTotal: number;
  };
  topStocks: StockCandidate[];
  timeWindow: string;
  confidenceAfterTemperature: number;
}

export type TabId = 'overview' | 'signals' | 'mapping' | 'cases' | 'workflow' | 'scoring';
