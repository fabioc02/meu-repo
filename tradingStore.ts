'use client';

import { create } from 'zustand';
import { persist, subscribeWithSelector } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

// Definições de tipos
export interface TradingPair {
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
  maxLeverage: number;
  category: 'major' | 'altcoin' | 'defi' | 'meme';
  volatility: 'low' | 'medium' | 'high';
}

export interface TechnicalIndicator {
  name: string;
  value: number;
  signal: 'buy' | 'sell' | 'neutral';
  strength: number; // 0-100
}

export interface Position {
  id: string;
  symbol: string;
  side: 'long' | 'short';
  size: number;
  entryPrice: number;
  currentPrice: number;
  pnl: number;
  leverage: number;
  marginType: 'spot' | 'isolated';
  timestamp: number;
  status: 'open' | 'closed';
}

export interface TradeHistory {
  id: string;
  symbol: string;
  side: 'buy' | 'sell';
  amount: number;
  price: number;
  fee: number;
  pnl: number;
  timestamp: number;
  strategy: string;
}

export interface BotConfig {
  // Configurações básicas
  enabled: boolean;
  mode: 'spot' | 'margin';
  accountPercentage: number;
  minimumTradeAmount: number;
  maxTradesPerDay: number;
  
  // Estratégias de lucro
  takeProfitType: 'percentage' | 'fixed';
  takeProfitValue: number;
  trailingProfitEnabled: boolean;
  trailingProfitPercentage: number;
  
  // Ganho mínimo
  minimumProfitEnabled: boolean;
  minimumProfitValue: number;
  
  // Stop Loss
  stopLossEnabled: boolean;
  stopLossPercentage: number;
  
  // Sistema de empréstimo (margem isolada)
  borrowingMode: 'manual' | 'automatic';
  autoManageBorrows: boolean;
  
  // Acúmulo de BTC
  btcAccumulation: boolean;
  btcTriggerThreshold: number;
  btcTransferAmount: number;
  
  // Indicadores técnicos
  useRSI: boolean;
  rsiPeriod: number;
  rsiOverbought: number;
  rsiOversold: number;
  
  useMACD: boolean;
  macdFast: number;
  macdSlow: number;
  macdSignal: number;
  
  useBollinger: boolean;
  bollingerPeriod: number;
  bollingerStdDev: number;
  
  useEMA: boolean;
  emaPeriod: number;
  
  useSMA: boolean;
  smaPeriod: number;
}

export interface ApiKeys {
  apiKey: string;
  secretKey: string;
  testnet: boolean;
  connected: boolean;
  lastTest: number;
}

export interface MarketData {
  symbol: string;
  price: number;
  change24h: number;
  volume24h: number;
  high24h: number;
  low24h: number;
  timestamp: number;
}

export interface TradingState {
  // Configuração da API
  apiKeys: ApiKeys;
  
  // Dados de mercado
  marketData: Record<string, MarketData>;
  isLiveMode: boolean;
  
  // Pares de trading
  tradingPairs: TradingPair[];
  selectedPair: string;
  
  // Posições e histórico
  positions: Position[];
  tradeHistory: TradeHistory[];
  
  // Balanço da conta
  spotBalance: Record<string, number>;
  marginBalance: Record<string, number>;
  borrowedBalance: Record<string, number>;
  
  // Configuração do bot
  botConfig: BotConfig;
  
  // Indicadores técnicos
  technicalIndicators: Record<string, TechnicalIndicator[]>;
  
  // Estado do bot
  botRunning: boolean;
  lastAnalysis: number;
  analysisLog: string[];
  
  // UI State
  activeTab: string;
  showTutorial: boolean;
  selectedStrategy: string;
}

interface TradingActions {
  // Configuração da API
  setApiKeys: (keys: Partial<ApiKeys>) => void;
  testConnection: () => Promise<boolean>;
  
  // Dados de mercado
  updateMarketData: (symbol: string, data: MarketData) => void;
  
  // Trading
  setSelectedPair: (symbol: string) => void;
  addPosition: (position: Position) => void;
  updatePosition: (id: string, updates: Partial<Position>) => void;
  closePosition: (id: string) => void;
  
  // Bot
  updateBotConfig: (config: Partial<BotConfig>) => void;
  startBot: () => void;
  stopBot: () => void;
  addAnalysisLog: (message: string) => void;
  
  // Estratégias pré-definidas
  applyPresetStrategy: (strategy: string) => void;
  
  // UI
  setActiveTab: (tab: string) => void;
  setShowTutorial: (show: boolean) => void;
  
  // Balanço
  updateBalance: (type: 'spot' | 'margin' | 'borrowed', symbol: string, amount: number) => void;
}

// Pares de trading com leverage baseado nas conversas
export const TRADING_PAIRS: TradingPair[] = [
  // Pares principais
  { symbol: 'BTCUSDT', baseAsset: 'BTC', quoteAsset: 'USDT', maxLeverage: 10, category: 'major', volatility: 'low' },
  { symbol: 'ETHUSDT', baseAsset: 'ETH', quoteAsset: 'USDT', maxLeverage: 6, category: 'major', volatility: 'low' },
  { symbol: 'BNBUSDT', baseAsset: 'BNB', quoteAsset: 'USDT', maxLeverage: 10, category: 'major', volatility: 'medium' },
  
  // Altcoins principais
  { symbol: 'ADAUSDT', baseAsset: 'ADA', quoteAsset: 'USDT', maxLeverage: 5, category: 'altcoin', volatility: 'medium' },
  { symbol: 'DOGEUSDT', baseAsset: 'DOGE', quoteAsset: 'USDT', maxLeverage: 5, category: 'meme', volatility: 'high' },
  { symbol: 'SOLUSDT', baseAsset: 'SOL', quoteAsset: 'USDT', maxLeverage: 5, category: 'altcoin', volatility: 'medium' },
  { symbol: 'XRPUSDT', baseAsset: 'XRP', quoteAsset: 'USDT', maxLeverage: 5, category: 'altcoin', volatility: 'medium' },
  { symbol: 'DOTUSDT', baseAsset: 'DOT', quoteAsset: 'USDT', maxLeverage: 5, category: 'altcoin', volatility: 'medium' },
  { symbol: 'LINKUSDT', baseAsset: 'LINK', quoteAsset: 'USDT', maxLeverage: 5, category: 'altcoin', volatility: 'medium' },

  { symbol: 'AVAXUSDT', baseAsset: 'AVAX', quoteAsset: 'USDT', maxLeverage: 5, category: 'altcoin', volatility: 'medium' },
  
  // Novos pares das conversas
  { symbol: 'TRUMPUSDT', baseAsset: 'TRUMP', quoteAsset: 'USDT', maxLeverage: 5, category: 'meme', volatility: 'high' },
  { symbol: '2ZUSDT', baseAsset: '2Z', quoteAsset: 'USDT', maxLeverage: 5, category: 'meme', volatility: 'high' },
  { symbol: 'CAKEUSDT', baseAsset: 'CAKE', quoteAsset: 'USDT', maxLeverage: 5, category: 'defi', volatility: 'medium' },
  { symbol: 'COOKIEUSDT', baseAsset: 'COOKIE', quoteAsset: 'USDT', maxLeverage: 5, category: 'meme', volatility: 'high' },
  { symbol: 'COWUSDT', baseAsset: 'COW', quoteAsset: 'USDT', maxLeverage: 5, category: 'defi', volatility: 'high' },
  { symbol: 'XVGUSDT', baseAsset: 'XVG', quoteAsset: 'USDT', maxLeverage: 5, category: 'altcoin', volatility: 'high' },
  { symbol: 'C98USDT', baseAsset: 'C98', quoteAsset: 'USDT', maxLeverage: 3, category: 'altcoin', volatility: 'high' },
  { symbol: 'XVSUSDT', baseAsset: 'XVS', quoteAsset: 'USDT', maxLeverage: 6, category: 'defi', volatility: 'medium' },
];

// Estratégias pré-definidas baseadas nas conversas
export const PRESET_STRATEGIES: Record<string, Partial<BotConfig>> = {
  iniciante: {
    accountPercentage: 5,
    takeProfitType: 'fixed',
    takeProfitValue: 5,
    stopLossEnabled: true,
    stopLossPercentage: 1,
    maxTradesPerDay: 10,
    btcAccumulation: true,
    btcTriggerThreshold: 50,
    btcTransferAmount: 20,
    trailingProfitEnabled: false,
  },
  conservador: {
    accountPercentage: 10,
    takeProfitType: 'fixed',
    takeProfitValue: 10,
    stopLossEnabled: true,
    stopLossPercentage: 2,
    maxTradesPerDay: 15,
    btcAccumulation: true,
    btcTriggerThreshold: 100,
    btcTransferAmount: 30,
    trailingProfitEnabled: false,
  },
  equilibrado: {
    accountPercentage: 15,
    takeProfitType: 'percentage',
    takeProfitValue: 3,
    stopLossEnabled: true,
    stopLossPercentage: 2,
    maxTradesPerDay: 25,
    trailingProfitEnabled: true,
    trailingProfitPercentage: 0.5,
    btcAccumulation: false,
  },
  agressivo: {
    accountPercentage: 25,
    takeProfitType: 'fixed',
    takeProfitValue: 25,
    stopLossEnabled: true,
    stopLossPercentage: 3,
    maxTradesPerDay: 40,
    trailingProfitEnabled: true,
    trailingProfitPercentage: 0.3,
    btcAccumulation: false,
  },
  scalper: {
    accountPercentage: 20,
    takeProfitType: 'percentage',
    takeProfitValue: 1,
    stopLossEnabled: true,
    stopLossPercentage: 0.5,
    maxTradesPerDay: 60,
    trailingProfitEnabled: true,
    trailingProfitPercentage: 0.2,
    btcAccumulation: false,
  },
};

// Estado inicial
const initialBotConfig: BotConfig = {
  enabled: false,
  mode: 'spot',
  accountPercentage: 10,
  minimumTradeAmount: 5,
  maxTradesPerDay: 20,
  
  takeProfitType: 'fixed',
  takeProfitValue: 10,
  trailingProfitEnabled: false,
  trailingProfitPercentage: 0.5,
  
  minimumProfitEnabled: false,
  minimumProfitValue: 1,
  
  stopLossEnabled: true,
  stopLossPercentage: 2,
  
  borrowingMode: 'manual',
  autoManageBorrows: false,
  
  btcAccumulation: false,
  btcTriggerThreshold: 50,
  btcTransferAmount: 20,
  
  useRSI: true,
  rsiPeriod: 14,
  rsiOverbought: 70,
  rsiOversold: 30,
  
  useMACD: true,
  macdFast: 12,
  macdSlow: 26,
  macdSignal: 9,
  
  useBollinger: true,
  bollingerPeriod: 20,
  bollingerStdDev: 2,
  
  useEMA: true,
  emaPeriod: 21,
  
  useSMA: true,
  smaPeriod: 50,
};

type TradingStore = TradingState & TradingActions;

export const useTradingStore = create<TradingStore>()(
  subscribeWithSelector(
    persist(
      immer((set, get) => ({
        // Estado inicial
        apiKeys: {
          apiKey: '',
          secretKey: '',
          testnet: true,
          connected: false,
          lastTest: 0,
        },
        
        marketData: {},
        isLiveMode: false,
        tradingPairs: TRADING_PAIRS,
        selectedPair: 'BTCUSDT',
        positions: [],
        tradeHistory: [],
        spotBalance: { USDT: 1000, BTC: 0, ETH: 0 },
        marginBalance: { USDT: 0 },
        borrowedBalance: {},
        botConfig: initialBotConfig,
        technicalIndicators: {},
        botRunning: false,
        lastAnalysis: 0,
        analysisLog: [],
        activeTab: 'dashboard',
        showTutorial: false,
        selectedStrategy: '',

        // Actions
        setApiKeys: (keys) => set((state) => {
          Object.assign(state.apiKeys, keys);
          
          // Automaticamente muda para live mode quando chaves são configuradas E conectadas
          if (keys.connected !== undefined) {
            state.isLiveMode = keys.connected;
            if (keys.connected) {
              console.log('🚀 MODO LIVE ATIVADO pela configuração das chaves!');
            }
          }
          
          // Ativa live mode quando chaves válidas são definidas
          if (keys.apiKey && keys.secretKey && keys.apiKey.length > 20 && keys.secretKey.length > 20) {
            // Só ativa live mode se também estiver marcado como conectado
            if (state.apiKeys.connected) {
              state.isLiveMode = true;
              console.log('🚀 MODO LIVE MANTIDO - chaves válidas e conectado!');
            }
          }
        }),

        testConnection: async () => {
          const { apiKeys } = get();
          try {
            console.log('🧪 Testando conexão real com a Binance...');
            
            if (!apiKeys.apiKey || !apiKeys.secretKey) {
              console.log('❌ Chaves API não fornecidas');
              return false;
            }

            // Configurar o serviço com as chaves
            const binanceService = await import('@/services/binanceService');
            binanceService.binanceService.setApiKeys({
              apiKey: apiKeys.apiKey,
              secretKey: apiKeys.secretKey,
              testnet: apiKeys.testnet
            });

            // Testar conexão real
            const result = await binanceService.binanceService.testConnection();
            
            if (result) {
              // Tentar buscar informações da conta para validar permissões
              try {
                await binanceService.binanceService.getAccountInfo();
                console.log('✅ Conexão validada - conta acessível');
              } catch (error) {
                console.log('⚠️ Conexão OK mas erro ao acessar conta:', error);
              }
              
              set((state) => {
                state.apiKeys.connected = true;
                state.apiKeys.lastTest = Date.now();
                // AUTOMATICAMENTE muda para live mode quando conecta com sucesso
                state.isLiveMode = true;
              });
              
              console.log('🚀 MODO LIVE ATIVADO - Usando APIs reais da Binance!');
              return true;
            } else {
              console.log('❌ Falha no teste de conexão');
              set((state) => {
                state.apiKeys.connected = false;
                state.isLiveMode = false;
              });
              return false;
            }
          } catch (error) {
            console.error('❌ Erro no teste de conexão:', error);
            set((state) => {
              state.apiKeys.connected = false;
              state.isLiveMode = false;
            });
            return false;
          }
        },

        updateMarketData: (symbol, data) => set((state) => {
          state.marketData[symbol] = data;
        }),

        setSelectedPair: (symbol) => set((state) => {
          state.selectedPair = symbol;
        }),

        addPosition: (position) => set((state) => {
          state.positions.push(position);
        }),

        updatePosition: (id, updates) => set((state) => {
          const index = state.positions.findIndex(p => p.id === id);
          if (index !== -1) {
            Object.assign(state.positions[index], updates);
          }
        }),

        closePosition: (id) => set((state) => {
          const index = state.positions.findIndex(p => p.id === id);
          if (index !== -1) {
            state.positions[index].status = 'closed';
          }
        }),

        updateBotConfig: (config) => set((state) => {
          Object.assign(state.botConfig, config);
        }),

        startBot: () => set((state) => {
          state.botRunning = true;
          state.analysisLog.push(`🚀 Bot iniciado em ${new Date().toLocaleString()}`);
        }),

        stopBot: () => set((state) => {
          state.botRunning = false;
          state.analysisLog.push(`⏹️ Bot parado em ${new Date().toLocaleString()}`);
        }),

        addAnalysisLog: (message) => set((state) => {
          state.analysisLog.unshift(`${new Date().toLocaleString()}: ${message}`);
          if (state.analysisLog.length > 100) {
            state.analysisLog = state.analysisLog.slice(0, 100);
          }
        }),

        applyPresetStrategy: (strategy) => set((state) => {
          const preset = PRESET_STRATEGIES[strategy];
          if (preset) {
            Object.assign(state.botConfig, preset);
            state.selectedStrategy = strategy;
          }
        }),

        setActiveTab: (tab) => set((state) => {
          state.activeTab = tab;
        }),

        setShowTutorial: (show) => set((state) => {
          state.showTutorial = show;
        }),

        updateBalance: (type, symbol, amount) => set((state) => {
          if (type === 'spot') {
            state.spotBalance[symbol] = amount;
          } else if (type === 'margin') {
            state.marginBalance[symbol] = amount;
          } else if (type === 'borrowed') {
            state.borrowedBalance[symbol] = amount;
          }
        }),
      })),
      {
        name: 'trading-store',
        partialize: (state) => ({
          apiKeys: state.apiKeys,
          botConfig: state.botConfig,
          selectedPair: state.selectedPair,
          activeTab: state.activeTab,
          positions: state.positions,
          tradeHistory: state.tradeHistory,
          spotBalance: state.spotBalance,
          marginBalance: state.marginBalance,
          borrowedBalance: state.borrowedBalance,
        }),
      }
    )
  )
);