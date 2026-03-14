import React, { useState, useEffect, useRef } from 'react';
import { 
  Shield, 
  Zap, 
  Activity, 
  TrendingUp, 
  TrendingDown,
  Globe, 
  Play, 
  RotateCcw, 
  FileText,
  Users,
  Terminal,
  AlertTriangle,
  Loader2,
  BarChart3,
  Target,
  Cpu,
  Coins,
  ChevronRight,
  Layers,
  Search,
  Brain,
  Info,
  ArrowUpRight,
  ArrowDownRight,
  Lock,
  Unlock,
  Filter
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  ReferenceLine,
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  LineChart,
  Line
} from 'recharts';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

import { Agent, ProphetState, WorldBranch, SimulationStep, MarketSignal } from './types';
import { initializeStrategicAgents, simulateStrategicStep, fetchHighValueIntelligence } from './services/geminiService';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [state, setState] = useState<ProphetState>({
    status: 'idle',
    seed: '',
    branches: [
      { id: 'b1', name: '战略均衡', description: '通过外交和经济手段维持现状。', probability: 0.55, steps: [], divergencePoint: '初始状态' },
      { id: 'b2', name: '脱钩与摩擦', description: '激进的贸易壁垒和技术孤立主义。', probability: 0.35, steps: [], divergencePoint: '政策转向' },
      { id: 'b3', name: '动能冲突', description: '在关键战略区域发生直接或代理人军事冲突。', probability: 0.10, steps: [], divergencePoint: '安全突破' }
    ],
    globalStability: 100,
    topAlphaSignals: []
  });
  
  const [agents, setAgents] = useState<Agent[]>([]);
  const [activeBranchId, setActiveBranchId] = useState<string>('b1');
  const [selectedStepIdx, setSelectedStepIdx] = useState<number>(0);
  const [showThinking, setShowThinking] = useState<boolean>(true);
  const [blackSwan, setBlackSwan] = useState<string>('');
  const [intelTopic, setIntelTopic] = useState<string>('');
  const [isFetchingIntel, setIsFetchingIntel] = useState<boolean>(false);
  const [marketFilter, setMarketFilter] = useState<'All' | 'A-Share' | 'US-Stock' | 'Global' | 'Crypto' | 'Commodities' | 'Forex' | 'Fixed-Income'>('All');
  const [timeframeFilter, setTimeframeFilter] = useState<'All' | 'Short' | 'Medium' | 'Long'>('All');
  const logEndRef = useRef<HTMLDivElement>(null);

  const activeBranch = state.branches.find(b => b.id === activeBranchId);
  const currentStep = activeBranch?.steps[selectedStepIdx] || activeBranch?.steps[activeBranch.steps.length - 1];

  const handleFetchIntelligence = async () => {
    if (!intelTopic.trim()) return;
    setIsFetchingIntel(true);
    try {
      const intel = await fetchHighValueIntelligence(intelTopic);
      setState(prev => ({ ...prev, seed: intel }));
    } catch (error) {
      console.error("情报获取失败:", error);
    } finally {
      setIsFetchingIntel(false);
    }
  };

  const handleStartSimulation = async () => {
    if (!state.seed.trim()) return;
    
    setState(prev => ({ ...prev, status: 'initializing', currentWorkflowStep: 1 }));
    
    try {
      // Step 01: 图谱构建 (Graph Construction)
      // In a real app, this would involve GraphRAG building
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Step 02: 环境搭建 (Environment Setup)
      setState(prev => ({ ...prev, currentWorkflowStep: 2 }));
      const initialAgents = await initializeStrategicAgents(state.seed);
      setAgents(initialAgents);
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Step 03: 开始模拟 (Simulation Start)
      setState(prev => ({ ...prev, status: 'simulating', currentWorkflowStep: 3 }));
      
      const updatedBranches = [...state.branches];
      for (let i = 0; i < updatedBranches.length; i++) {
        const branch = updatedBranches[i];
        const step1 = await simulateStrategicStep(branch.name, state.seed, initialAgents, []);
        const step2 = await simulateStrategicStep(branch.name, state.seed, initialAgents, [step1]);
        updatedBranches[i] = { ...branch, steps: [step1, step2] };
        
        setState(prev => ({ 
          ...prev, 
          branches: [...updatedBranches],
          globalStability: Math.max(0, 100 - (step2.volatilityIndex * 0.8))
        }));
      }

      // Step 04: 报告生成 (Report Generation)
      setState(prev => ({ ...prev, currentWorkflowStep: 4 }));
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Step 05: 深度互动 (Deep Interaction)
      setState(prev => ({ ...prev, status: 'completed', currentWorkflowStep: 5 }));
      setSelectedStepIdx(1);
    } catch (error) {
      console.error("模拟失败:", error);
      setState(prev => ({ ...prev, status: 'idle', currentWorkflowStep: undefined }));
    }
  };

  const workflowSteps = [
    { id: 1, title: '图谱构建', desc: '现实种子提取 & 记忆注入' },
    { id: 2, title: '环境搭建', desc: '实体关系抽取 & Agent注入' },
    { id: 3, title: '开始模拟', desc: '双平台并行模拟 & 时序更新' },
    { id: 4, title: '报告生成', desc: 'ReportAgent 深度交互分析' },
    { id: 5, title: '深度互动', desc: '模拟世界对话 & 决策博弈' }
  ];

  const handleInjectBlackSwan = async () => {
    if (!blackSwan.trim() || state.status !== 'completed') return;
    
    setState(prev => ({ ...prev, status: 'simulating' }));
    
    try {
      const updatedBranches = [...state.branches];
      const branchIdx = updatedBranches.findIndex(b => b.id === activeBranchId);
      const branch = updatedBranches[branchIdx];
      
      const newStep = await simulateStrategicStep(
        `黑天鹅事件: ${blackSwan}`, 
        state.seed, 
        agents, 
        branch.steps
      );
      
      updatedBranches[branchIdx] = { 
        ...branch, 
        steps: [...branch.steps, newStep],
        divergencePoint: `黑天鹅: ${blackSwan.substring(0, 20)}...`
      };
      
      setState(prev => ({ 
        ...prev, 
        branches: updatedBranches,
        status: 'completed',
        globalStability: Math.max(0, 100 - (newStep.volatilityIndex * 0.9))
      }));
      setSelectedStepIdx(updatedBranches[branchIdx].steps.length - 1);
      setBlackSwan('');
    } catch (error) {
      console.error("黑天鹅注入失败:", error);
      setState(prev => ({ ...prev, status: 'completed' }));
    }
  };

  const reset = () => {
    setState({
      status: 'idle',
      currentWorkflowStep: undefined,
      seed: '',
      branches: [
        { id: 'b1', name: '战略均衡', description: '通过外交和经济手段维持现状。', probability: 0.55, steps: [], divergencePoint: '初始状态' },
        { id: 'b2', name: '脱钩与摩擦', description: '激进的贸易壁垒和技术孤立主义。', probability: 0.35, steps: [], divergencePoint: '政策转向' },
        { id: 'b3', name: '动能冲突', description: '在关键战略区域发生直接或代理人军事冲突。', probability: 0.10, steps: [], divergencePoint: '安全突破' }
      ],
      globalStability: 100,
      topAlphaSignals: []
    });
    setAgents([]);
    setSelectedStepIdx(0);
  };

  // Radar chart data for agent influence
  const radarData = agents.map(a => ({
    subject: a.name,
    A: a.influence,
    fullMark: 100,
  }));

  return (
    <div className="min-h-screen flex flex-col bg-[#010102] text-slate-200 font-sans selection:bg-emerald-500/30">
      {/* Top Navigation / Status Bar */}
      <header className="h-14 border-b border-white/5 flex items-center justify-between px-6 bg-black/90 backdrop-blur-3xl sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-500/10 rounded flex items-center justify-center border border-emerald-500/20">
              <Shield className="w-5 h-5 text-emerald-500" />
            </div>
            <h1 className="font-mono font-black text-sm tracking-[0.4em] text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.3)]">宙斯盾先知 <span className="text-emerald-400">ULTRA</span></h1>
          </div>
          <div className="h-4 w-px bg-white/10" />
          <div className="flex items-center gap-6 text-xs uppercase tracking-widest font-bold">
            <div className="flex items-center gap-2">
              <div className={cn("w-1.5 h-1.5 rounded-full", state.status === 'idle' ? 'bg-slate-700' : 'bg-emerald-500 animate-pulse')} />
              <span className="text-slate-300">引擎状态: {state.status === 'idle' ? '待机' : state.status === 'initializing' ? '初始化' : state.status === 'simulating' ? '推演中' : '完成'}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">全球稳定性:</span>
              <span className={cn(state.globalStability > 70 ? "text-emerald-400" : state.globalStability > 40 ? "text-amber-400" : "text-rose-400")}>
                {state.globalStability.toFixed(1)}%
              </span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-4 text-xs font-mono">
            <div className="flex items-center gap-2">
              <Unlock className="w-3 h-3 text-emerald-400/70" />
              <span className="text-slate-400">上下文:</span>
              <span className="text-emerald-400">2.0M 标记</span>
            </div>
            <div className="flex items-center gap-2">
              <Brain className="w-3 h-3 text-purple-400/70" />
              <span className="text-slate-400">思维模式:</span>
              <span className="text-purple-400 uppercase">深度推理</span>
            </div>
          </div>
          {state.status !== 'idle' && (
            <button onClick={reset} className="p-2 hover:bg-white/10 rounded-lg transition-colors group">
              <RotateCcw className="w-4 h-4 text-slate-400 group-hover:text-white transition-colors" />
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-px bg-white/5 overflow-hidden">
        {/* Left Sidebar: Intelligence Input & Agents */}
        <div className="xl:col-span-3 bg-[#010102] flex flex-col overflow-hidden">
          <div className="p-6 space-y-8 overflow-y-auto">
            {/* Intelligence Injection */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
                  <Zap className="w-3 h-3 text-emerald-400" /> 情报注入
                </h2>
                <div className="px-2 py-0.5 rounded bg-emerald-500/10 text-[10px] text-emerald-500 font-bold uppercase border border-emerald-500/20">Ready</div>
              </div>
              
              <div className="space-y-3">
                <div className="relative group">
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-emerald-500/20 to-purple-500/20 rounded-2xl blur opacity-0 group-hover:opacity-100 transition duration-500"></div>
                  <div className="relative">
                    <div className="flex gap-2 mb-2">
                      <input 
                        type="text"
                        placeholder="输入情报主题 (如: 中东局势, AI 芯片)..."
                        value={intelTopic}
                        onChange={(e) => setIntelTopic(e.target.value)}
                        className="flex-1 bg-white/[0.03] border border-white/10 rounded-xl px-4 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-all placeholder:text-slate-600"
                      />
                      <button 
                        onClick={handleFetchIntelligence}
                        disabled={isFetchingIntel || state.status !== 'idle'}
                        className="px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all disabled:opacity-50"
                      >
                        {isFetchingIntel ? <Loader2 className="w-3 h-3 animate-spin" /> : <Search className="w-3 h-3 text-emerald-400" />}
                      </button>
                    </div>
                    <textarea 
                      value={state.seed}
                      onChange={(e) => setState(prev => ({ ...prev, seed: e.target.value }))}
                      disabled={state.status !== 'idle'}
                      placeholder="在此输入或通过上方搜索获取高价值情报种子..."
                      className="w-full h-32 bg-white/[0.03] border border-white/10 rounded-2xl p-4 text-xs text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-all placeholder:text-slate-600 resize-none leading-relaxed"
                    />
                  </div>
                </div>
                
                <button 
                  onClick={handleStartSimulation}
                  disabled={state.status !== 'idle' || !state.seed.trim()}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-black uppercase tracking-[0.2em] rounded-2xl transition-all shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2 group"
                >
                  {state.status === 'initializing' || state.status === 'simulating' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Play className="w-3 h-3 group-hover:scale-110 transition-transform" />
                      启动先知模拟
                    </>
                  )}
                </button>
              </div>
            </section>

            {/* Strategic Entities */}
            <section className="space-y-4">
              <h2 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
                <Users className="w-3 h-3" /> 战略实体
              </h2>
              <div className="space-y-3">
                {agents.map(agent => (
                  <div key={agent.id} className="p-4 bg-white/[0.03] border border-white/10 rounded-2xl group hover:border-emerald-500/40 transition-all">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{agent.avatar}</span>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-white truncate">{agent.name}</h3>
                          <div className="flex items-center gap-2">
                            <p className="text-xs text-emerald-400 font-mono">
                              {agent.type === 'Sovereign' ? '主权国家' : 
                               agent.type === 'Financial' ? '金融机构' : 
                               agent.type === 'Industrial' ? '工业巨头' : 
                               agent.type === 'Technological' ? '技术力量' :
                               agent.type === 'Energy' ? '能源巨头' :
                               agent.type === 'Logistics' ? '物流枢纽' : '非国家行为体'}
                            </p>
                            <span className="w-1 h-1 rounded-full bg-white/20" />
                            <p className="text-xs text-slate-300 uppercase font-mono truncate">{agent.region}</p>
                          </div>
                        </div>
                      </div>
                      <div className="text-xs font-mono text-slate-300">影响力: {agent.influence}%</div>
                    </div>
                    
                    <div className="mb-3 px-3 py-2 bg-emerald-500/5 border border-emerald-500/10 rounded-xl">
                      <p className="text-[10px] uppercase tracking-widest text-emerald-400 font-black mb-0.5">语境角色</p>
                      <p className="text-xs text-slate-200 leading-tight">{agent.contextualRole}</p>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Layers className="w-2.5 h-2.5 text-slate-300" />
                        <span className="text-xs text-slate-200 font-bold uppercase tracking-wider">{agent.sector}</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {agent.leverage.map((l, i) => (
                          <span key={i} className="px-1.5 py-0.5 bg-white/10 rounded text-[10px] text-slate-200 uppercase">{l}</span>
                        ))}
                      </div>
                      <div className="space-y-1">
                        {agent.objectives.map((obj, i) => (
                          <div key={i} className="flex items-center gap-2 text-xs text-slate-200">
                            <Target className="w-2.5 h-2.5 text-emerald-400/50" />
                            <span className="truncate">{obj}</span>
                          </div>
                        ))}
                      </div>
                      
                      {agent.hiddenTies.length > 0 && (
                        <div className="pt-2 space-y-1">
                          <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">隐秘纽带</p>
                          {agent.hiddenTies.map((tie, i) => (
                            <div key={i} className="flex items-center gap-2 text-[10px] text-slate-400 italic">
                              <Lock className="w-2 h-2 text-slate-600" />
                              <span>{tie}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {state.currentWorkflowStep === 5 && (
                        <div className="pt-3 border-t border-white/5">
                          <button className="w-full py-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-lg text-xs font-black uppercase tracking-widest text-emerald-500 transition-all flex items-center justify-center gap-2">
                            <Terminal className="w-3 h-3" /> 深度战略对话
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {agents.length === 0 && (
                  <div className="py-16 text-center border border-dashed border-white/5 rounded-2xl opacity-10">
                    <Globe className="w-8 h-8 mx-auto mb-2" />
                    <p className="text-xs uppercase tracking-widest">等待神经链路连接</p>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>

        {/* Center: War Room Visualization */}
        <div className="xl:col-span-6 bg-[#010102] border-x border-white/5 flex flex-col overflow-hidden">
          {/* Workflow Stepper */}
          {state.currentWorkflowStep && (
            <div className="p-4 bg-white/[0.01] border-b border-white/5">
              <div className="flex items-center justify-between max-w-2xl mx-auto">
                {workflowSteps.map((step, idx) => (
                  <React.Fragment key={step.id}>
                    <div className="flex flex-col items-center gap-2 relative">
                      <div className={cn(
                        "w-6 h-6 rounded-full flex items-center justify-center text-xs font-black transition-all",
                        state.currentWorkflowStep >= step.id ? "bg-emerald-500 text-black" : "bg-white/10 text-slate-400 border border-white/20"
                      )}>
                        {state.currentWorkflowStep > step.id ? "✓" : step.id}
                      </div>
                      <div className="text-center">
                        <p className={cn(
                          "text-xs font-black uppercase tracking-tighter",
                          state.currentWorkflowStep === step.id ? "text-emerald-400" : "text-slate-400"
                        )}>{step.title}</p>
                      </div>
                      {state.currentWorkflowStep === step.id && (
                        <motion.div 
                          layoutId="active-glow"
                          className="absolute -inset-2 bg-emerald-500/10 blur-xl rounded-full -z-10"
                        />
                      )}
                    </div>
                    {idx < workflowSteps.length - 1 && (
                      <div className={cn(
                        "flex-1 h-px mx-2 mb-4",
                        state.currentWorkflowStep > step.id ? "bg-emerald-500/30" : "bg-white/5"
                      )} />
                    )}
                  </React.Fragment>
                ))}
              </div>
              {state.status !== 'completed' && (
                <div className="mt-4 text-center">
                  <p className="text-xs font-mono text-emerald-500/60 animate-pulse uppercase tracking-widest">
                    {workflowSteps.find(s => s.id === state.currentWorkflowStep)?.desc}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Parallel Branch Navigation */}
          <div className="grid grid-cols-3 gap-px bg-white/5 border-b border-white/5">
            {state.branches.map(branch => (
              <button
                key={branch.id}
                onClick={() => {
                  setActiveBranchId(branch.id);
                  setSelectedStepIdx(branch.steps.length > 0 ? branch.steps.length - 1 : 0);
                }}
                className={cn(
                  "p-5 text-left transition-all relative group",
                  activeBranchId === branch.id ? "bg-emerald-500/[0.04]" : "bg-transparent hover:bg-white/[0.01]"
                )}
              >
                <div className="flex justify-between items-center mb-2">
                  <span className={cn("text-xs font-black uppercase tracking-widest", activeBranchId === branch.id ? "text-emerald-400" : "text-slate-400")}>
                    {branch.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-500">P:{(branch.probability * 100).toFixed(0)}%</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Layers className="w-3 h-3" />
                  <span>分歧点: {branch.divergencePoint}</span>
                </div>
                {activeBranchId === branch.id && <motion.div layoutId="active-tab" className="absolute bottom-0 left-0 w-full h-0.5 bg-emerald-500" />}
              </button>
            ))}
          </div>

          {/* Intelligence Feed */}
          <div className="flex-1 overflow-y-auto p-8 space-y-12">
            {activeBranch?.steps.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center opacity-10 space-y-6">
                <div className="relative">
                  <Cpu className="w-24 h-24 animate-pulse" />
                  <div className="absolute inset-0 bg-emerald-500/20 blur-3xl rounded-full" />
                </div>
                <p className="text-xs uppercase tracking-[0.8em] font-black">神经引擎待机中</p>
              </div>
            ) : (
              <div className="space-y-10">
                {/* Timeline Control */}
                <div className="flex items-center gap-4 px-6 py-3 bg-white/[0.04] border border-white/10 rounded-2xl">
                  <div className="text-xs font-black text-slate-400 uppercase tracking-widest mr-4">时间轴</div>
                  {activeBranch?.steps.map((_, idx) => (
                    <React.Fragment key={idx}>
                      <button
                        onClick={() => setSelectedStepIdx(idx)}
                        className={cn(
                          "w-10 h-10 rounded-xl border flex flex-col items-center justify-center transition-all",
                          selectedStepIdx === idx ? "bg-emerald-500 border-emerald-500 text-black" : "bg-white/10 border-white/20 text-slate-300 hover:border-emerald-500/50"
                        )}
                      >
                        <span className="text-xs font-mono font-bold">T{idx}</span>
                      </button>
                      {idx < activeBranch.steps.length - 1 && <div className="flex-1 h-px bg-white/20" />}
                    </React.Fragment>
                  ))}
                </div>

                {/* Active Intelligence Report */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${activeBranchId}-${selectedStepIdx}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="space-y-10"
                  >
                    {/* Event Header */}
                    <div className="space-y-6">
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest shadow-lg",
                          currentStep?.volatilityIndex > 70 ? "bg-rose-500 text-white shadow-rose-900/40" :
                          currentStep?.volatilityIndex > 40 ? "bg-amber-500 text-black shadow-amber-900/40" :
                          "bg-emerald-500 text-black shadow-emerald-900/40"
                        )}>
                          波动率: {currentStep?.volatilityIndex}
                        </div>
                        <div className="h-4 w-px bg-white/20" />
                        <span className="text-xs font-mono text-slate-400">{currentStep?.timestamp}</span>
                      </div>
                      <h2 className="text-4xl font-black text-white tracking-tighter leading-none drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]">
                        {currentStep?.event}
                      </h2>
                    </div>

                    {/* Deep Reasoning Toggle */}
                    <div className="bg-white/[0.02] border border-white/5 rounded-3xl overflow-hidden">
                      <button 
                        onClick={() => setShowThinking(!showThinking)}
                        className="w-full p-6 flex items-center justify-between hover:bg-white/[0.02] transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <Brain className="w-5 h-5 text-purple-400" />
                          <span className="text-xs font-black uppercase tracking-widest text-slate-300">深度战略推理</span>
                        </div>
                        <div className="text-xs font-mono text-slate-400">
                          {showThinking ? '收起' : '展开'}
                        </div>
                      </button>
                      <AnimatePresence>
                        {showThinking && (
                          <motion.div 
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="px-6 pb-6"
                          >
                            <div className="p-5 bg-purple-500/[0.03] border border-purple-500/10 rounded-2xl">
                              <p className="text-sm text-slate-400 leading-relaxed font-light italic">
                                {currentStep?.deepReasoning}
                              </p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Maneuvers Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {currentStep?.agentManeuvers.map((m, idx) => (
                        <div key={idx} className="p-6 bg-white/[0.02] border border-white/5 rounded-3xl space-y-4 group hover:border-emerald-500/20 transition-all">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-emerald-500 uppercase tracking-widest">{m.agentName}</span>
                            <div className="w-2 h-2 rounded-full bg-emerald-500/20 group-hover:bg-emerald-500 transition-colors" />
                          </div>
                          <div className="space-y-2">
                            <p className="text-sm text-slate-50 font-bold leading-tight">{m.action}</p>
                            <p className="text-xs text-slate-200 leading-relaxed">
                              <span className="text-slate-400 font-bold uppercase mr-2">战略意图:</span>
                              {m.strategicIntent}
                            </p>
                            <div className="pt-2 border-t border-white/10">
                              <p className="text-xs text-emerald-400/90 font-mono">
                                <span className="text-slate-400 font-bold uppercase mr-2">市场反应:</span>
                                {m.marketReaction}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Stability Trend Chart */}
                    <div className="p-8 bg-white/[0.03] border border-white/10 rounded-3xl space-y-6">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-black uppercase tracking-widest text-slate-300">系统稳定性趋势</h3>
                        <div className="flex items-center gap-4 text-xs font-mono">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-emerald-400" />
                            <span className="text-slate-300">稳定性</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-rose-400" />
                            <span className="text-slate-300">波动率</span>
                          </div>
                        </div>
                      </div>
                      <div className="h-48 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={activeBranch?.steps.map((s, i) => ({
                            name: `T${i}`,
                            stability: 100 - s.volatilityIndex,
                            volatility: s.volatilityIndex
                          }))}>
                            <defs>
                              <linearGradient id="colorStability" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                              </linearGradient>
                              <linearGradient id="colorVolatility" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.4}/>
                                <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                            <YAxis hide domain={[0, 100]} />
                            <Tooltip 
                              contentStyle={{ backgroundColor: '#000', border: '1px solid #ffffff20', borderRadius: '12px', fontSize: '12px' }}
                              itemStyle={{ color: '#fff' }}
                            />
                            <Area type="monotone" dataKey="stability" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorStability)" />
                            <Area type="monotone" dataKey="volatility" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#colorVolatility)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Black Swan Injection */}
                    {state.status === 'completed' && (
                      <div className="p-8 bg-rose-500/[0.02] border border-rose-500/10 rounded-3xl space-y-4">
                        <div className="flex items-center gap-3">
                          <AlertTriangle className="w-5 h-5 text-rose-500" />
                          <span className="text-xs font-black uppercase tracking-widest text-rose-500">注入黑天鹅事件</span>
                        </div>
                        <div className="flex gap-4">
                          <input 
                            type="text"
                            value={blackSwan}
                            onChange={(e) => setBlackSwan(e.target.value)}
                            placeholder="例如：'电网遭受突发网络攻击'、'不明原因的卫星失效'..."
                            className="flex-1 bg-white/[0.02] border border-white/5 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-rose-500/30 transition-all"
                          />
                          <button 
                            onClick={handleInjectBlackSwan}
                            disabled={!blackSwan.trim()}
                            className="px-6 py-3 bg-rose-600 hover:bg-rose-500 disabled:opacity-20 text-white text-xs font-black uppercase tracking-widest rounded-xl transition-all"
                          >
                            破坏稳定性
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Deep Interaction Section */}
                    {state.currentWorkflowStep === 5 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <button className="p-8 bg-emerald-500/5 hover:bg-emerald-500/10 border border-emerald-500/10 rounded-[2.5rem] text-left transition-all group">
                          <div className="flex items-center gap-4 mb-4">
                            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                              <Users className="w-6 h-6 text-emerald-500" />
                            </div>
                            <div>
                              <h4 className="text-xs font-black uppercase tracking-widest text-emerald-500">实体深度对话</h4>
                              <p className="text-xs text-slate-500 font-mono">DIRECT ENTITY DIALOGUE</p>
                            </div>
                          </div>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            与模拟世界中的任意一位战略行为体进行实时博弈，探索其底线与潜在共识。
                          </p>
                        </button>
                        <button className="p-8 bg-purple-500/5 hover:bg-purple-500/10 border border-purple-500/10 rounded-[2.5rem] text-left transition-all group">
                          <div className="flex items-center gap-4 mb-4">
                            <div className="w-12 h-12 rounded-2xl bg-purple-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                              <Brain className="w-6 h-6 text-purple-500" />
                            </div>
                            <div>
                              <h4 className="text-xs font-black uppercase tracking-widest text-purple-500">战略博弈咨询</h4>
                              <p className="text-xs text-slate-500 font-mono">STRATEGIC CONSULTATION</p>
                            </div>
                          </div>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            与 ReportAgent 进行深度战略复盘，利用其丰富的工具集解析模拟后的环境。
                          </p>
                        </button>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Alpha Signals & Portfolio Mapping */}
        <div className="xl:col-span-3 bg-[#010102] flex flex-col overflow-hidden">
          <div className="p-6 space-y-8 overflow-y-auto">
            {/* ReportAgent Insights */}
            {state.currentWorkflowStep >= 4 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-black uppercase tracking-[0.2em] text-purple-400 flex items-center gap-2">
                    <Brain className="w-3 h-3" /> ReportAgent 深度洞察
                  </h2>
                  <div className="px-2 py-0.5 rounded bg-purple-500/20 text-xs text-purple-400 font-bold uppercase">Active</div>
                </div>
                <div className="p-5 bg-purple-500/[0.05] border border-purple-500/20 rounded-3xl space-y-4 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                    <Cpu className="w-12 h-12 text-purple-400" />
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed italic relative z-10">
                    "基于多维时序记忆与 GraphRAG 构建的战略图谱，当前局势呈现出高度的非线性特征。建议关注能源价格与地缘政治溢价的解耦点，以及非国家行为体在关键节点的扰动能力。"
                  </p>
                  <div className="flex gap-2 relative z-10">
                    <button className="flex-1 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-black uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-purple-900/40">
                      调取完整报告
                    </button>
                    <button className="p-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl transition-all">
                      <Terminal className="w-3 h-3 text-purple-300" />
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* Alpha Signals */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
                  <BarChart3 className="w-3 h-3 text-rose-400" /> 阿尔法信号
                </h2>
                <div className="flex items-center gap-1">
                  <Filter className="w-3 h-3 text-slate-400" />
                </div>
              </div>

              {/* Filters UI */}
              <div className="grid grid-cols-2 gap-2">
                <select 
                  value={marketFilter}
                  onChange={(e) => setMarketFilter(e.target.value as any)}
                  className="bg-white/[0.04] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-all uppercase font-bold tracking-wider"
                >
                  <option value="All" className="bg-black">所有市场</option>
                  <option value="A-Share" className="bg-black">A股</option>
                  <option value="US-Stock" className="bg-black">美股</option>
                  <option value="Global" className="bg-black">全球宏观</option>
                  <option value="Crypto" className="bg-black">加密货币</option>
                  <option value="Commodities" className="bg-black">大宗商品</option>
                  <option value="Forex" className="bg-black">外汇</option>
                  <option value="Fixed-Income" className="bg-black">债市</option>
                </select>
                <select 
                  value={timeframeFilter}
                  onChange={(e) => setTimeframeFilter(e.target.value as any)}
                  className="bg-white/[0.04] border border-white/10 rounded-lg px-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500/50 transition-all uppercase font-bold tracking-wider"
                >
                  <option value="All" className="bg-black">所有周期</option>
                  <option value="Short" className="bg-black">短期</option>
                  <option value="Medium" className="bg-black">中期</option>
                  <option value="Long" className="bg-black">长期</option>
                </select>
              </div>

              <div className="space-y-4">
                {(() => {
                  const filtered = currentStep?.marketSignals.filter(signal => 
                    (marketFilter === 'All' || signal.market === marketFilter) && 
                    (timeframeFilter === 'All' || signal.timeframe === timeframeFilter)
                  ) || [];

                  if (currentStep && filtered.length === 0) {
                    return (
                      <div className="py-12 text-center border border-dashed border-white/5 rounded-3xl opacity-20">
                        <Search className="w-6 h-6 mx-auto mb-2 text-slate-600" />
                        <p className="text-xs uppercase tracking-widest">未找到匹配的信号</p>
                      </div>
                    );
                  }

                  return filtered.map((signal, idx) => (
                    <div key={idx} className="p-5 bg-white/[0.02] border border-white/5 rounded-3xl group hover:bg-white/[0.04] transition-all relative overflow-hidden">
                    {/* Background Score Indicator */}
                    <div 
                      className={cn("absolute bottom-0 left-0 h-1 transition-all duration-1000", signal.alphaScore > 0 ? "bg-emerald-500" : "bg-rose-500")} 
                      style={{ width: `${Math.abs(signal.alphaScore)}%` }} 
                    />
                    
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-mono text-slate-400 uppercase">
                            {(() => {
                              switch(signal.market) {
                                case 'A-Share': return 'A股';
                                case 'US-Stock': return '美股';
                                case 'Global': return '全球';
                                case 'Crypto': return '加密';
                                case 'Commodities': return '大宗';
                                case 'Forex': return '外汇';
                                case 'Fixed-Income': return '债市';
                                default: return signal.market;
                              }
                            })()}
                          </span>
                          <span className="text-xs font-mono text-slate-500">|</span>
                          <span className="text-xs font-mono text-slate-400 uppercase">{signal.timeframe === 'Short' ? '短期' : signal.timeframe === 'Medium' ? '中期' : '长期'}</span>
                        </div>
                        <h3 className="text-sm font-black text-slate-50 tracking-tight">{signal.asset}</h3>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <div className={cn(
                          "flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-black uppercase shadow-sm",
                          signal.sentiment === 'Bullish' ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/20" : 
                          signal.sentiment === 'Bearish' ? "bg-rose-500/20 text-rose-400 border border-rose-500/20" : 
                          "bg-slate-500/20 text-slate-200 border border-white/10"
                        )}>
                          {signal.sentiment === 'Bullish' ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                          {signal.alphaScore > 0 ? '+' : ''}{signal.alphaScore}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 uppercase tracking-tighter">
                          置信度: {signal.conviction}%
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed italic mb-3">
                      "{signal.logic}"
                    </p>
                    <div className="pt-3 border-t border-white/5 flex items-start gap-2">
                      <AlertTriangle className="w-3 h-3 text-amber-500/70 mt-0.5 shrink-0" />
                      <p className="text-[10px] text-slate-400 leading-tight">
                        <span className="text-amber-500/70 font-bold uppercase tracking-widest mr-1">风险因子:</span>
                        {signal.riskFactor}
                      </p>
                    </div>
                  </div>
                ));
              })()}
                {(!currentStep) && (
                  <div className="py-24 text-center border border-dashed border-white/5 rounded-3xl opacity-10">
                    <Coins className="w-8 h-8 mx-auto mb-2" />
                    <p className="text-xs uppercase tracking-widest">等待阿尔法信号合成</p>
                  </div>
                )}
              </div>
            </section>

            {/* Influence Matrix */}
            <section className="space-y-4">
              <h2 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
                <Cpu className="w-3 h-3 text-blue-400" /> 影响力矩阵
              </h2>
              <div className="h-56 w-full bg-white/[0.02] rounded-3xl border border-white/10 p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                    <PolarGrid stroke="#ffffff10" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <Radar
                      name="影响力"
                      dataKey="A"
                      stroke="#10b981"
                      strokeWidth={2}
                      fill="#10b981"
                      fillOpacity={0.25}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Global Status Bar */}
      <footer className="h-10 border-t border-white/10 flex items-center justify-between px-6 bg-black/90 text-xs text-slate-400 font-mono uppercase tracking-[0.4em]">
        <div className="flex items-center gap-10">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-slate-300">神经链路: 已激活</span>
          </div>
          <div className="flex items-center gap-2">
            <Lock className="w-3 h-3 text-slate-500" />
            <span className="text-slate-400">加密状态: AES-256-GCM</span>
          </div>
          <span className="text-slate-500">并行流: 3</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-slate-500">© 2026 AEGIS STRATEGIC GROUP</span>
          <span className="text-emerald-400/70">机密阿尔法流 // 禁止外部日志记录</span>
        </div>
      </footer>
    </div>
  );
}

