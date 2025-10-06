'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Bot, 
  Play, 
  Pause, 
  TrendingUp, 
  DollarSign, 
  Target, 
  Shield,
  Zap,
  BarChart3,
  AlertTriangle,
  Info,
  HelpCircle,
  Settings,
  Activity,
  Coins,
  Timer,
  PieChart
} from 'lucide-react';
import { useTradingStore } from '@/stores/tradingStore';
import { binanceService } from '@/services/binanceService';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface BotAnalysis {
  symbol: string;
  confidence: number;
  direction: 'buy' | 'sell';
  reasoning: string[];
  rsi: number;
  macd: number;
  trend: string;
  volume: number;
}

export const AutonomousBotPanel: React.FC = () => {
  const {
    botRunning,
    startBot,
    stopBot,
    botConfig,
    updateBotConfig,
    applyPresetStrategy,
    selectedStrategy,
    tradingPairs,
    selectedPair,
    setSelectedPair,
    analysisLog,
    addAnalysisLog,
    apiKeys,
    spotBalance,
    marginBalance,
    positions,
    isLiveMode
  } = useTradingStore();

  const [currentAnalysis, setCurrentAnalysis] = useState<BotAnalysis[]>([]);
  const [analysisInterval, setAnalysisInterval] = useState<NodeJS.Timeout | null>(null);
  const [dailyTrades, setDailyTrades] = useState(0);
  const [dailyPnL, setDailyPnL] = useState(0);

  // Simulação de análise de mercado
  const analyzeMarket = () => {
    const analysis: BotAnalysis[] = tradingPairs.slice(0, 8).map(pair => {
      const rsi = 30 + Math.random() * 40; // RSI entre 30-70
      const macd = (Math.random() - 0.5) * 2; // MACD entre -1 e 1
      const volume = Math.random() * 100;
      
      let confidence = 0;
      let direction: 'buy' | 'sell' = 'buy';
      const reasoning: string[] = [];

      // Análise RSI
      if (rsi < 35) {
        confidence += 25;
        reasoning.push('RSI indicando oversold');
      } else if (rsi > 65) {
        confidence += 25;
        direction = 'sell';
        reasoning.push('RSI indicando overbought');
      }

      // Análise MACD
      if (macd > 0.1) {
        confidence += 20;
        reasoning.push('MACD positivo (tendência alta)');
      } else if (macd < -0.1) {
        confidence += 20;
        direction = 'sell';
        reasoning.push('MACD negativo (tendência baixa)');
      }

      // Análise de volume
      if (volume > 70) {
        confidence += 15;
        reasoning.push('Volume alto confirmando movimento');
      }

      // Volatilidade baseada no par
      if (pair.volatility === 'high') {
        confidence += 10;
        reasoning.push('Alta volatilidade favorável para scalping');
      }

      return {
        symbol: pair.symbol,
        confidence: Math.min(confidence, 85), // Máximo 85% de confiança
        direction,
        reasoning,
        rsi,
        macd,
        trend: confidence > 60 ? 'Strong' : confidence > 40 ? 'Moderate' : 'Weak',
        volume
      };
    });

    setCurrentAnalysis(analysis.sort((a, b) => b.confidence - a.confidence));
    addAnalysisLog(`Análise completa de ${analysis.length} pares realizada`);

    // Simular execução de trade se bot ativo
    if (botRunning && analysis[0].confidence > 60) {
      const bestPair = analysis[0];
      const message = `🎯 Oportunidade detectada: ${bestPair.symbol} (${bestPair.confidence}% confiança) - ${bestPair.direction.toUpperCase()}`;
      addAnalysisLog(message);
      
      // Simular trade (em produção seria executado via API)
      executeAutomaticTrade(bestPair);
    }
  };

  // Função para calcular taxas e custos com máxima precisão (ANTES DA VENDA)
  const calculateTradingCosts = (amount: number, pair: string, leverage: number = 1, operation: 'buy' | 'sell' = 'buy') => {
    // Taxas realistas da Binance
    const tradingFee = amount * 0.001; // 0.1% taxa de trading
    const slippage = amount * 0.0008; // 0.08% slippage estimado 
    
    // Taxa de empréstimo para margem (maior para vendas devido ao tempo de holding)
    const borrowFeeRate = operation === 'sell' ? 0.0005 : 0.0003; // Taxa maior para vendas
    const borrowFee = botConfig.mode === 'margin' ? (amount * leverage * borrowFeeRate) : 0;
    
    // Taxa de rede variável baseada na congestão (simulada)
    const networkFee = Math.random() > 0.5 ? 0.5 : 1.0; // Entre $0.5 e $1.0
    
    // Taxa de spread (diferença bid/ask) - importante para vendas
    const spreadFee = operation === 'sell' ? (amount * 0.0003) : (amount * 0.0001);
    
    return {
      tradingFee,
      slippage,
      borrowFee,
      networkFee,
      spreadFee,
      totalCosts: tradingFee + slippage + borrowFee + networkFee + spreadFee
    };
  };

  const executeAutomaticTrade = (analysis: BotAnalysis) => {
    const balance = botConfig.mode === 'spot' ? spotBalance.USDT : marginBalance.USDT;
    const tradeAmount = (balance * botConfig.accountPercentage) / 100;
    
    // 🚨 CÁLCULO CRÍTICO: Custos tanto para COMPRA quanto para VENDA futura
    const buyCosts = calculateTradingCosts(tradeAmount, analysis.symbol, 1, 'buy');
    const sellCosts = calculateTradingCosts(tradeAmount, analysis.symbol, 1, 'sell');
    const totalRoundTripCosts = buyCosts.totalCosts + sellCosts.totalCosts;
    
    const netAmount = tradeAmount - buyCosts.totalCosts;

    // ✅ VALIDAÇÃO APRIMORADA: Ganho mínimo considerando TODOS os custos
    if (botConfig.minimumProfitEnabled) {
      const pairData = tradingPairs.find(p => p.symbol === analysis.symbol);
      const leverage = botConfig.mode === 'margin' ? (pairData?.maxLeverage || 1) : 1;
      
      // Recalcular custos com leverage real
      const buyWithLeverage = calculateTradingCosts(tradeAmount, analysis.symbol, leverage, 'buy');
      const sellWithLeverage = calculateTradingCosts(tradeAmount, analysis.symbol, leverage, 'sell');
      const totalCycleBytes = buyWithLeverage.totalCosts + sellWithLeverage.totalCosts;
      
      const minProfitAfterAllCosts = botConfig.minimumProfitValue + totalCycleBytes;
      const requiredProfitPercentage = (minProfitAfterAllCosts / tradeAmount) * 100;
      
      // Bot só executa se confiança for MUITO maior que o necessário
      if (analysis.confidence < (requiredProfitPercentage * 2)) {
        addAnalysisLog(`⚠️ Trade ${analysis.symbol} REJEITADO: Ganho mínimo ${botConfig.minimumProfitValue} USDT requer ${requiredProfitPercentage.toFixed(1)}% mas confiança é apenas ${analysis.confidence}%`);
        addAnalysisLog(`📋 Custos totais ciclo completo: Compra ${buyWithLeverage.totalCosts.toFixed(3)} + Venda ${sellWithLeverage.totalCosts.toFixed(3)} = $${totalCycleBytes.toFixed(3)}`);
        return;
      }
      
      addAnalysisLog(`✅ Trade ${analysis.symbol} APROVADO: Confiança ${analysis.confidence}% > Mínimo ${requiredProfitPercentage.toFixed(1)}% + margem de segurança`);
      addAnalysisLog(`💡 Leverage: ${leverage}x | Lucro líquido estimado: $${(tradeAmount * (analysis.confidence / 100) * 0.02 - totalCycleBytes).toFixed(3)}`);
    }

    if (netAmount >= botConfig.minimumTradeAmount && dailyTrades < botConfig.maxTradesPerDay) {
      addAnalysisLog(`💰 EXECUTANDO TRADE: ${analysis.symbol} - $${tradeAmount.toFixed(2)} (${analysis.direction.toUpperCase()})`);
      addAnalysisLog(`📋 Custos detalhados - Compra: Taxa ${buyCosts.tradingFee.toFixed(3)}, Slippage ${buyCosts.slippage.toFixed(3)}, Spread ${buyCosts.spreadFee.toFixed(3)}`);
      addAnalysisLog(`📋 Custos detalhados - Venda futura: Taxa ${sellCosts.tradingFee.toFixed(3)}, Slippage ${sellCosts.slippage.toFixed(3)}, Spread ${sellCosts.spreadFee.toFixed(3)}`);
      
      setDailyTrades(prev => prev + 1);
      
      // PnL mais realista considerando ciclo completo
      const baseProfit = tradeAmount * (analysis.confidence / 100) * 0.02;
      const estimatedPnL = baseProfit - totalRoundTripCosts;
      setDailyPnL(prev => prev + estimatedPnL);
      
      addAnalysisLog(`📊 PnL FINAL: $${estimatedPnL.toFixed(3)} (Lucro bruto: $${baseProfit.toFixed(3)} - Custos ciclo: $${totalRoundTripCosts.toFixed(3)})`);
      
      // Adicionar posição simulada ao portfólio
      const simulatedPosition = {
        id: `bot_${Date.now()}`,
        symbol: analysis.symbol,
        side: analysis.direction === 'buy' ? 'long' as const : 'short' as const,
        size: netAmount / 42000, // Simulando compra de cripto
        entryPrice: 42000, // Preço simulado
        currentPrice: 42000,
        pnl: 0, // Será atualizado depois
        leverage: botConfig.mode === 'margin' ? (tradingPairs.find(p => p.symbol === analysis.symbol)?.maxLeverage || 1) : 1,
        marginType: botConfig.mode as 'spot' | 'isolated',
        timestamp: Date.now(),
        status: 'open' as const
      };
      
      // Adicionar posição ao store
      useTradingStore.getState().addPosition(simulatedPosition);
      
    } else {
      addAnalysisLog(`⚠️ Trade NÃO executado: ${netAmount < botConfig.minimumTradeAmount ? 'Saldo líquido insuficiente' : 'Limite diário atingido'}`);
    }
  };

  useEffect(() => {
    if (botRunning) {
      analyzeMarket(); // Análise inicial
      const interval = setInterval(analyzeMarket, 30000); // A cada 30 segundos
      setAnalysisInterval(interval);
    } else {
      if (analysisInterval) {
        clearInterval(analysisInterval);
        setAnalysisInterval(null);
      }
    }

    return () => {
      if (analysisInterval) {
        clearInterval(analysisInterval);
      }
    };
  }, [botRunning, botConfig]);

  const handleStartBot = () => {
    if (!apiKeys.connected) {
      addAnalysisLog('❌ Configure as chaves da API antes de iniciar o bot');
      return;
    }
    startBot();
    setDailyTrades(0);
    setDailyPnL(0);
  };

  const PresetStrategiesModal = () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Settings className="h-4 w-4" />
          Estratégias Predefinidas
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl bg-slate-800 border-slate-700 text-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PieChart className="h-5 w-5 text-purple-400" />
            Estratégias Predefinidas
          </DialogTitle>
          <DialogDescription className="text-slate-300">
            Configurações otimizadas para diferentes perfis de trader
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-96 overflow-y-auto">
          {/* Iniciante */}
          <Card className="bg-slate-700/50 border-slate-600 cursor-pointer hover:bg-slate-700/70 transition-colors"
                onClick={() => applyPresetStrategy('iniciante')}>
            <CardHeader className="pb-3">
              <CardTitle className="text-green-400 text-sm flex items-center gap-2">
                <Shield className="h-4 w-4" />
                INICIANTE
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-300">Porcentagem da conta:</span>
                <span className="text-green-400">5%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Take Profit:</span>
                <span className="text-green-400">$5 fixo</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Stop Loss:</span>
                <span className="text-green-400">1%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Trades/dia:</span>
                <span className="text-green-400">10</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Acúmulo BTC:</span>
                <span className="text-green-400">✅</span>
              </div>
              <p className="text-slate-400 text-xs mt-2">
                Ideal para começar com segurança e aprender
              </p>
            </CardContent>
          </Card>

          {/* Conservador */}
          <Card className="bg-slate-700/50 border-slate-600 cursor-pointer hover:bg-slate-700/70 transition-colors"
                onClick={() => applyPresetStrategy('conservador')}>
            <CardHeader className="pb-3">
              <CardTitle className="text-blue-400 text-sm flex items-center gap-2">
                <Shield className="h-4 w-4" />
                CONSERVADOR
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-300">Porcentagem da conta:</span>
                <span className="text-blue-400">10%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Take Profit:</span>
                <span className="text-blue-400">$10 fixo</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Stop Loss:</span>
                <span className="text-blue-400">2%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Trades/dia:</span>
                <span className="text-blue-400">15</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Acúmulo BTC:</span>
                <span className="text-blue-400">✅</span>
              </div>
              <p className="text-slate-400 text-xs mt-2">
                Foco em preservação de capital com crescimento estável
              </p>
            </CardContent>
          </Card>

          {/* Equilibrado */}
          <Card className="bg-slate-700/50 border-slate-600 cursor-pointer hover:bg-slate-700/70 transition-colors"
                onClick={() => applyPresetStrategy('equilibrado')}>
            <CardHeader className="pb-3">
              <CardTitle className="text-yellow-400 text-sm flex items-center gap-2">
                <Target className="h-4 w-4" />
                EQUILIBRADO
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-300">Porcentagem da conta:</span>
                <span className="text-yellow-400">15%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Take Profit:</span>
                <span className="text-yellow-400">3%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Trailing Profit:</span>
                <span className="text-yellow-400">0.5%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Stop Loss:</span>
                <span className="text-yellow-400">2%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Trades/dia:</span>
                <span className="text-yellow-400">25</span>
              </div>
              <p className="text-slate-400 text-xs mt-2">
                Balanço entre risco e retorno com trailing profit
              </p>
            </CardContent>
          </Card>

          {/* Agressivo */}
          <Card className="bg-slate-700/50 border-slate-600 cursor-pointer hover:bg-slate-700/70 transition-colors"
                onClick={() => applyPresetStrategy('agressivo')}>
            <CardHeader className="pb-3">
              <CardTitle className="text-orange-400 text-sm flex items-center gap-2">
                <Zap className="h-4 w-4" />
                AGRESSIVO
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-300">Porcentagem da conta:</span>
                <span className="text-orange-400">25%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Take Profit:</span>
                <span className="text-orange-400">$25 fixo</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Trailing Profit:</span>
                <span className="text-orange-400">0.3%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Stop Loss:</span>
                <span className="text-orange-400">3%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Trades/dia:</span>
                <span className="text-orange-400">40</span>
              </div>
              <p className="text-slate-400 text-xs mt-2">
                Alto risco, alto retorno para traders experientes
              </p>
            </CardContent>
          </Card>

          {/* Scalper */}
          <Card className="bg-slate-700/50 border-slate-600 cursor-pointer hover:bg-slate-700/70 transition-colors col-span-1 md:col-span-2"
                onClick={() => applyPresetStrategy('scalper')}>
            <CardHeader className="pb-3">
              <CardTitle className="text-red-400 text-sm flex items-center gap-2">
                <Activity className="h-4 w-4" />
                SCALPER
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4 text-xs">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-300">Porcentagem da conta:</span>
                  <span className="text-red-400">20%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Take Profit:</span>
                  <span className="text-red-400">1%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Trailing Profit:</span>
                  <span className="text-red-400">0.2%</span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-300">Stop Loss:</span>
                  <span className="text-red-400">0.5%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Trades/dia:</span>
                  <span className="text-red-400">60</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Velocidade:</span>
                  <span className="text-red-400">Máxima</span>
                </div>
              </div>
              <p className="text-slate-400 text-xs col-span-2 mt-2">
                Para traders experientes: muitos trades pequenos e rápidos
              </p>
            </CardContent>
          </Card>
        </div>
        
        {selectedStrategy && (
          <Alert className="bg-green-900/20 border-green-500/30">
            <Info className="h-4 w-4" />
            <AlertDescription className="text-green-400">
              Estratégia "{selectedStrategy}" aplicada com sucesso!
            </AlertDescription>
          </Alert>
        )}
      </DialogContent>
    </Dialog>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Bot className={`h-6 w-6 ${botRunning ? 'text-green-400' : 'text-slate-400'}`} />
            Bot de Trading Autônomo
            {botRunning && <Zap className="h-5 w-5 text-yellow-400 animate-pulse" />}
          </h2>
          <p className="text-slate-400 mt-1">Sistema inteligente de trading automatizado</p>
        </div>
        <div className="flex gap-3">
          <PresetStrategiesModal />
          {botRunning ? (
            <Button
              onClick={stopBot}
              variant="destructive"
              className="gap-2"
            >
              <Pause className="h-4 w-4" />
              Parar Bot
            </Button>
          ) : (
            <Button
              onClick={handleStartBot}
              disabled={!apiKeys.connected}
              className="gap-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
            >
              <Play className="h-4 w-4" />
              Iniciar Bot
            </Button>
          )}
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Bot className={`h-5 w-5 ${botRunning ? 'text-green-400' : 'text-red-400'}`} />
              <span className="font-medium">Status</span>
            </div>
            <div className="mt-2">
              <Badge variant={botRunning ? "default" : "destructive"} className="text-xs">
                {botRunning ? 'ATIVO' : 'PARADO'}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Timer className="h-5 w-5 text-blue-400" />
              <span className="font-medium">Trades Hoje</span>
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold text-blue-400">{dailyTrades}</span>
              <span className="text-slate-400">/{botConfig.maxTradesPerDay}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-green-400" />
              <span className="font-medium">PnL Hoje</span>
            </div>
            <div className="mt-2">
              <span className={`text-2xl font-bold ${dailyPnL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                ${dailyPnL.toFixed(2)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-purple-400" />
              <span className="font-medium">Análises</span>
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold text-purple-400">{analysisLog.length}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="config" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 bg-slate-800/50">
          <TabsTrigger value="config">Configuração</TabsTrigger>
          <TabsTrigger value="analysis">Análise em Tempo Real</TabsTrigger>
          <TabsTrigger value="logs">Log de Atividades</TabsTrigger>
        </TabsList>

        <TabsContent value="config" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Configurações Básicas */}
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5 text-blue-400" />
                  Configurações Básicas
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Status do Modo Live */}
                {isLiveMode && (
                  <Alert className="bg-green-900/20 border-green-500/30 mb-4">
                    <Zap className="h-4 w-4" />
                    <AlertDescription className="text-green-400">
                      <strong>MODO LIVE ATIVO:</strong> Conectado às APIs reais da Binance
                    </AlertDescription>
                  </Alert>
                )}
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Modo de Trading</Label>
                    <Select 
                      value={botConfig.mode} 
                      onValueChange={(value: 'spot' | 'margin') => updateBotConfig({ mode: value })}
                    >
                      <SelectTrigger className="bg-slate-700 border-slate-600">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-700 border-slate-600">
                        <SelectItem value="spot">Spot Trading</SelectItem>
                        <SelectItem value="margin">Margem Isolada</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Sistema de Empréstimo</Label>
                    <Select 
                      value={botConfig.borrowingMode} 
                      onValueChange={(value: 'manual' | 'automatic') => updateBotConfig({ borrowingMode: value })}
                      disabled={botConfig.mode !== 'margin'}
                    >
                      <SelectTrigger className="bg-slate-700 border-slate-600">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-700 border-slate-600">
                        <SelectItem value="manual">Manual (já alavancado)</SelectItem>
                        <SelectItem value="automatic">Automático (bot pega empréstimo)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Porcentagem da Conta: {botConfig.accountPercentage}%</Label>
                  <Slider
                    value={[botConfig.accountPercentage]}
                    onValueChange={(value) => updateBotConfig({ accountPercentage: value[0] })}
                    max={50}
                    min={1}
                    step={1}
                    className="w-full"
                  />
                  <p className="text-xs text-slate-400">
                    Quantidade do saldo que o bot pode usar por trade
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Máximo de Trades por Dia: {botConfig.maxTradesPerDay}</Label>
                  <Slider
                    value={[botConfig.maxTradesPerDay]}
                    onValueChange={(value) => updateBotConfig({ maxTradesPerDay: value[0] })}
                    max={100}
                    min={5}
                    step={5}
                    className="w-full"
                  />
                </div>

                <div className="flex items-center justify-between p-3 bg-slate-700/50 rounded">
                  <div>
                    <Label className="font-medium">Ganho Mínimo</Label>
                    <p className="text-xs text-slate-400">Só executa trades que atendam ao lucro mínimo (após taxas)</p>
                  </div>
                  <Switch
                    checked={botConfig.minimumProfitEnabled}
                    onCheckedChange={(checked) => updateBotConfig({ minimumProfitEnabled: checked })}
                  />
                </div>

                {botConfig.minimumProfitEnabled && (
                  <div className="space-y-2">
                    <Label>Lucro Mínimo: ${botConfig.minimumProfitValue}</Label>
                    <Slider
                      value={[botConfig.minimumProfitValue]}
                      onValueChange={(value) => updateBotConfig({ minimumProfitValue: value[0] })}
                      max={50}
                      min={0.5}
                      step={0.5}
                      className="w-full"
                    />
                    <p className="text-xs text-slate-400">
                      Valor mínimo de lucro líquido em USDT (já descontando taxas e slippage)
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-between p-3 bg-slate-700/50 rounded">
                  <div>
                    <Label className="font-medium">Acúmulo de BTC</Label>
                    <p className="text-xs text-slate-400">Transferir parte dos lucros para spot e acumular BTC</p>
                  </div>
                  <Switch
                    checked={botConfig.btcAccumulation}
                    onCheckedChange={(checked) => updateBotConfig({ btcAccumulation: checked })}
                  />
                </div>

                {botConfig.btcAccumulation && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Threshold para Ativar: ${botConfig.btcTriggerThreshold}</Label>
                      <Slider
                        value={[botConfig.btcTriggerThreshold]}
                        onValueChange={(value) => updateBotConfig({ btcTriggerThreshold: value[0] })}
                        max={500}
                        min={20}
                        step={10}
                        className="w-full"
                      />
                      <p className="text-xs text-slate-400">
                        Quando margem isolada atingir esse valor, ativa o sistema de acúmulo
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label>Valor a Transferir: ${botConfig.btcTransferAmount}</Label>
                      <Slider
                        value={[botConfig.btcTransferAmount]}
                        onValueChange={(value) => updateBotConfig({ btcTransferAmount: value[0] })}
                        max={200}
                        min={5}
                        step={5}
                        className="w-full"
                      />
                      <p className="text-xs text-slate-400">
                        Valor fixo em USDT que será transferido para spot e usado para comprar BTC
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Take Profit e Stop Loss */}
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-green-400" />
                  Take Profit & Stop Loss
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <Label>Tipo de Take Profit</Label>
                      <Select 
                        value={botConfig.takeProfitType} 
                        onValueChange={(value: 'percentage' | 'fixed') => updateBotConfig({ takeProfitType: value })}
                      >
                        <SelectTrigger className="bg-slate-700 border-slate-600">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-700 border-slate-600">
                          <SelectItem value="percentage">Porcentagem (%)</SelectItem>
                          <SelectItem value="fixed">Valor Fixo ($)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>
                      Take Profit: {botConfig.takeProfitType === 'percentage' ? 
                        `${botConfig.takeProfitValue}%` : 
                        `$${botConfig.takeProfitValue}`}
                    </Label>
                    <Slider
                      value={[botConfig.takeProfitValue]}
                      onValueChange={(value) => updateBotConfig({ takeProfitValue: value[0] })}
                      max={botConfig.takeProfitType === 'percentage' ? 20 : 100}
                      min={botConfig.takeProfitType === 'percentage' ? 0.5 : 1}
                      step={botConfig.takeProfitType === 'percentage' ? 0.1 : 1}
                      className="w-full"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-slate-700/50 rounded">
                  <div>
                    <Label className="font-medium">Trailing Profit</Label>
                    <p className="text-xs text-slate-400">Maximiza lucros em tendências de alta</p>
                  </div>
                  <Switch
                    checked={botConfig.trailingProfitEnabled}
                    onCheckedChange={(checked) => updateBotConfig({ trailingProfitEnabled: checked })}
                  />
                </div>

                {botConfig.trailingProfitEnabled && (
                  <div className="space-y-2">
                    <Label>Trailing Profit: {botConfig.trailingProfitPercentage}%</Label>
                    <Slider
                      value={[botConfig.trailingProfitPercentage]}
                      onValueChange={(value) => updateBotConfig({ trailingProfitPercentage: value[0] })}
                      max={2}
                      min={0.1}
                      step={0.1}
                      className="w-full"
                    />
                    <p className="text-xs text-slate-400">
                      Bot vende se o preço cair essa porcentagem do topo
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-between p-3 bg-slate-700/50 rounded">
                  <div>
                    <Label className="font-medium">Stop Loss</Label>
                    <p className="text-xs text-slate-400">Proteção contra perdas excessivas</p>
                  </div>
                  <Switch
                    checked={botConfig.stopLossEnabled}
                    onCheckedChange={(checked) => updateBotConfig({ stopLossEnabled: checked })}
                  />
                </div>

                {botConfig.stopLossEnabled && (
                  <div className="space-y-2">
                    <Label>Stop Loss: {botConfig.stopLossPercentage}%</Label>
                    <Slider
                      value={[botConfig.stopLossPercentage]}
                      onValueChange={(value) => updateBotConfig({ stopLossPercentage: value[0] })}
                      max={10}
                      min={0.5}
                      step={0.1}
                      className="w-full"
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="analysis" className="space-y-4">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-purple-400" />
                Análise de Mercado em Tempo Real
                {botRunning && <Badge variant="default" className="text-xs">ATIVO</Badge>}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {currentAnalysis.length > 0 ? (
                <div className="space-y-3">
                  {currentAnalysis.map((analysis, index) => (
                    <div key={analysis.symbol} className="p-4 bg-slate-700/50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <Badge variant={index === 0 ? "default" : "secondary"} className="text-xs">
                            #{index + 1}
                          </Badge>
                          <span className="font-medium">{analysis.symbol}</span>
                          <Badge 
                            variant={analysis.direction === 'buy' ? 'default' : 'destructive'}
                            className="text-xs"
                          >
                            {analysis.direction.toUpperCase()}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2">
                          <Progress value={analysis.confidence} className="w-24" />
                          <span className="text-sm font-medium">{analysis.confidence}%</span>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4 text-sm mb-2">
                        <div>
                          <span className="text-slate-400">RSI:</span>
                          <span className="ml-1 font-medium">{analysis.rsi.toFixed(1)}</span>
                        </div>
                        <div>
                          <span className="text-slate-400">MACD:</span>
                          <span className="ml-1 font-medium">{analysis.macd.toFixed(3)}</span>
                        </div>
                        <div>
                          <span className="text-slate-400">Trend:</span>
                          <span className="ml-1 font-medium">{analysis.trend}</span>
                        </div>
                      </div>
                      
                      <div className="text-xs text-slate-300">
                        <strong>Razões:</strong> {analysis.reasoning.join(', ')}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-400">
                  <BarChart3 className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>Nenhuma análise disponível</p>
                  <p className="text-sm">Inicie o bot para ver análises em tempo real</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-green-400" />
                Log de Atividades
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="max-h-96 overflow-y-auto space-y-2">
                {analysisLog.length > 0 ? (
                  analysisLog.map((log, index) => (
                    <div key={index} className="text-sm p-2 bg-slate-700/30 rounded text-slate-300">
                      {log}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-slate-400">
                    <Activity className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>Nenhuma atividade registrada</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {!apiKeys.connected && (
        <Alert className="bg-yellow-900/20 border-yellow-500/30">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="text-yellow-200">
            Configure suas chaves da API na aba "Configuração" para ativar o bot de trading autônomo.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};