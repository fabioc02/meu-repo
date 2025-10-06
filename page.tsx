'use client';

import React, { useEffect, useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  TrendingUp, 
  Bot, 
  Settings, 
  BarChart3, 
  Wallet, 
  History, 
  BookOpen,
  AlertTriangle,
  Zap,
  Target,
  Shield
} from 'lucide-react';
import { useTradingStore } from '@/stores/tradingStore';
import { binanceService } from '@/services/binanceService';

// Componentes principais
import { ApiConfigurationPanel } from '@/components/trading/ApiConfigurationPanel';
import { SpotTradingPanel } from '@/components/trading/SpotTradingPanel';
import { MarginTradingPanel } from '@/components/trading/MarginTradingPanel';
import { AutonomousBotPanel } from '@/components/trading/AutonomousBotPanel';
import { TechnicalIndicatorsPanel } from '@/components/trading/TechnicalIndicatorsPanel';
import { PortfolioOverview } from '@/components/trading/PortfolioOverview';
import { TradingHistory } from '@/components/trading/TradingHistory';
import { TutorialSystem } from '@/components/trading/TutorialSystem';
import { sdk } from "@farcaster/miniapp-sdk";

const Dashboard: React.FC = () => {
    useEffect(() => {
      const initializeFarcaster = async () => {
        try {
          await new Promise(resolve => setTimeout(resolve, 100));
          if (document.readyState !== 'complete') {
            await new Promise(resolve => {
              if (document.readyState === 'complete') {
                resolve(void 0);
              } else {
                window.addEventListener('load', () => resolve(void 0), { once: true });
              }

            });
          }

          await sdk.actions.ready();
          console.log("Farcaster SDK initialized successfully - app fully loaded");
        } catch (error) {
          console.error('Failed to initialize Farcaster SDK:', error);
          setTimeout(async () => {
            try {
              await sdk.actions.ready();
              console.log('Farcaster SDK initialized on retry');
            } catch (retryError) {
              console.error('Farcaster SDK retry failed:', retryError);
            }

          }, 1000);
        }

      };
      initializeFarcaster();
    }, []);
  const { 
    activeTab, 
    setActiveTab, 
    apiKeys, 
    botRunning, 
    positions, 
    spotBalance,
    marginBalance,
    analysisLog,
    marketData,
    selectedPair
  } = useTradingStore();

  const [priceUpdater, setPriceUpdater] = useState<NodeJS.Timeout | null>(null);

  // Atualização de preços - REAL quando API configurada, simulada quando não
  useEffect(() => {
    const updatePrices = async () => {
      const pairs = ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'ADAUSDT', 'SOLUSDT', 'XRPUSDT', 'DOGEUSDT', 'SOLUSDT'];
      
      if (apiKeys.connected && apiKeys.apiKey) {
        // MODO REAL: Buscar preços reais da Binance
        console.log('🌐 Buscando preços REAIS da Binance...');
        try {
          const priceData = await binanceService.getPrices(pairs);
          const tickerData = await binanceService.get24hrTicker();
          
          priceData.forEach((priceInfo: { symbol: string; price: string }) => {
            const ticker = tickerData.find((t: any) => t.symbol === priceInfo.symbol);
            
            useTradingStore.getState().updateMarketData(priceInfo.symbol, {
              symbol: priceInfo.symbol,
              price: parseFloat(priceInfo.price),
              change24h: ticker ? parseFloat(ticker.priceChangePercent) : 0,
              volume24h: ticker ? parseFloat(ticker.volume) : 0,
              high24h: ticker ? parseFloat(ticker.highPrice) : parseFloat(priceInfo.price),
              low24h: ticker ? parseFloat(ticker.lowPrice) : parseFloat(priceInfo.price),
              timestamp: Date.now()
            });
          });
          
          console.log('✅ Preços reais atualizados da Binance');
        } catch (error) {
          console.error('❌ Erro ao buscar preços reais:', error);
          // Fallback para simulação em caso de erro
          simulatePrices(pairs);
        }
      } else {
        // MODO SIMULADO: Usar preços simulados
        console.log('🔄 Modo simulado: gerando preços fake');
        simulatePrices(pairs);
      }
    };
    
    const simulatePrices = (pairs: string[]) => {
      pairs.forEach(symbol => {
        const basePrice = symbol === 'BTCUSDT' ? 42000 : 
                         symbol === 'ETHUSDT' ? 2500 :
                         symbol === 'BNBUSDT' ? 300 :
                         symbol === 'ADAUSDT' ? 0.45 :
                         symbol === 'XRPUSDT' ? 0.65 :
                         symbol === 'DOGEUSDT' ? 0.08 : 150;
        
        const randomVariation = (Math.random() - 0.5) * 0.02; // ±1%
        const price = basePrice * (1 + randomVariation);
        
        useTradingStore.getState().updateMarketData(symbol, {
          symbol,
          price,
          change24h: Math.random() * 10 - 5, // -5% a +5%
          volume24h: Math.random() * 1000000,
          high24h: price * 1.05,
          low24h: price * 0.95,
          timestamp: Date.now()
        });
      });
    };

    updatePrices(); // Primeira atualização
    const interval = setInterval(updatePrices, apiKeys.connected ? 10000 : 5000); // 10s para real, 5s para simulado
    setPriceUpdater(interval);

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [apiKeys.connected, apiKeys.apiKey]);

  const currentPrice = marketData[selectedPair]?.price || 0;
  const priceChange = marketData[selectedPair]?.change24h || 0;

  const totalPortfolioValue = Object.keys(spotBalance).reduce((total, symbol) => {
    const balance = spotBalance[symbol];
    const price = symbol === 'USDT' ? 1 : (marketData[symbol + 'USDT']?.price || 0);
    return total + (balance * price);
  }, 0);

  const openPositions = positions.filter(p => p.status === 'open').length;
  const totalPnL = positions.reduce((total, pos) => total + pos.pnl, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white p-2 sm:p-4 pt-12 sm:pt-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-4 sm:mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            🚀 Plataforma de Trading Bot - Binance
          </h1>
          <p className="text-slate-300 mt-1 sm:mt-2 text-sm sm:text-base">
            Sistema completo de trading automatizado com indicadores técnicos avançados
          </p>
        </div>

        {/* Status Overview Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 mb-4 sm:mb-6">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Wallet className="h-4 w-4 text-green-400" />
                Portfólio Total
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-400">
                ${totalPortfolioValue.toFixed(2)}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                +{priceChange.toFixed(2)}% 24h
              </p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-blue-400" />
                {selectedPair}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-400">
                ${currentPrice.toFixed(2)}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Preço atual
              </p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Target className="h-4 w-4 text-purple-400" />
                Posições Abertas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-400">
                {openPositions}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                PnL: ${totalPnL.toFixed(2)}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Bot className={`h-4 w-4 ${botRunning ? 'text-green-400' : 'text-red-400'}`} />
                Status do Bot
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Badge variant={botRunning ? "default" : "destructive"} className="text-xs">
                  {botRunning ? 'Ativo' : 'Parado'}
                </Badge>
                {botRunning && <Zap className="h-3 w-3 text-yellow-400 animate-pulse" />}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                {analysisLog.length} análises
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Alert se API não estiver configurada */}
        {!apiKeys.connected && (
          <Card className="mb-6 bg-yellow-900/20 border-yellow-500/30">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-yellow-400" />
                <div>
                  <h3 className="font-semibold text-yellow-400">Configure suas chaves da API</h3>
                  <p className="text-sm text-yellow-200 mt-1">
                    Vá para a aba "Configuração" para conectar sua conta da Binance e começar a operar.
                  </p>
                </div>
                <Button 
                  onClick={() => setActiveTab('config')}
                  variant="outline" 
                  className="ml-auto border-yellow-500 text-yellow-400 hover:bg-yellow-500/10"
                >
                  Configurar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Main Tabs Navigation */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4 sm:space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:grid-cols-8 bg-slate-800/50 border border-slate-700">
            <TabsTrigger value="dashboard" className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 p-2 sm:p-3">
              <BarChart3 className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="text-xs sm:text-sm hidden sm:block">Visão Geral</span>
              <span className="text-xs sm:text-sm sm:hidden">Dashboard</span>
            </TabsTrigger>
            <TabsTrigger value="config" className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 p-2 sm:p-3">
              <Settings className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="text-xs sm:text-sm">Config</span>
            </TabsTrigger>
            <TabsTrigger value="spot" className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 p-2 sm:p-3">
              <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="text-xs sm:text-sm">Spot</span>
            </TabsTrigger>
            <TabsTrigger value="margin" className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 p-2 sm:p-3">
              <Zap className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="text-xs sm:text-sm">Margem</span>
            </TabsTrigger>
            <TabsTrigger value="bot" className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 p-2 sm:p-3">
              <Bot className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="text-xs sm:text-sm">Bot</span>
            </TabsTrigger>
            <TabsTrigger value="indicators" className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 p-2 sm:p-3">
              <BarChart3 className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="text-xs sm:text-sm hidden sm:block">Indicadores</span>
              <span className="text-xs sm:text-sm sm:hidden">Chart</span>
            </TabsTrigger>
            <TabsTrigger value="portfolio" className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 p-2 sm:p-3">
              <Wallet className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="text-xs sm:text-sm hidden sm:block">Portfólio</span>
              <span className="text-xs sm:text-sm sm:hidden">Wallet</span>
            </TabsTrigger>
            <TabsTrigger value="history" className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 p-2 sm:p-3">
              <History className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="text-xs sm:text-sm hidden sm:block">Histórico</span>
              <span className="text-xs sm:text-sm sm:hidden">Hist</span>
            </TabsTrigger>
          </TabsList>

          {/* Tab Contents */}
          <TabsContent value="dashboard">
            <PortfolioOverview />
          </TabsContent>

          <TabsContent value="config">
            <ApiConfigurationPanel />
          </TabsContent>

          <TabsContent value="spot">
            <SpotTradingPanel />
          </TabsContent>

          <TabsContent value="margin">
            <MarginTradingPanel />
          </TabsContent>

          <TabsContent value="bot">
            <AutonomousBotPanel />
          </TabsContent>

          <TabsContent value="indicators">
            <TechnicalIndicatorsPanel />
          </TabsContent>

          <TabsContent value="portfolio">
            <PortfolioOverview />
          </TabsContent>

          <TabsContent value="history">
            <TradingHistory />
          </TabsContent>
        </Tabs>

        {/* Tutorial System */}
        <TutorialSystem />
      </div>
    </div>
  );
};

export default Dashboard;