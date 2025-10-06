'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid,
  BarChart,
  Bar
} from 'recharts';
import { 
  Wallet, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Target,
  AlertTriangle,
  Zap,
  Shield,
  Activity,
  BarChart3,
  Timer,
  Award
} from 'lucide-react';
import { useTradingStore } from '@/stores/tradingStore';
import { binanceService } from '@/services/binanceService';
import { formatDistance } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const PortfolioOverview: React.FC = () => {
  const {
    spotBalance,
    marginBalance,
    borrowedBalance,
    positions,
    tradeHistory,
    marketData,
    botRunning,
    analysisLog,
    apiKeys,
    isLiveMode
  } = useTradingStore();
  
  const [realBalanceLoaded, setRealBalanceLoaded] = useState(false);
  
  // Carregar saldos reais da Binance quando em modo live
  useEffect(() => {
    const loadRealBalances = async () => {
      if (isLiveMode && apiKeys.connected && !realBalanceLoaded) {
        try {
          console.log('💰 Carregando saldos REAIS da Binance...');
          
          // Buscar saldo spot
          const accountInfo = await binanceService.getAccountInfo();
          accountInfo.balances.forEach((balance: any) => {
            const amount = parseFloat(balance.free) + parseFloat(balance.locked);
            if (amount > 0) {
              useTradingStore.getState().updateBalance('spot', balance.asset, amount);
            }
          });
          
          // Buscar saldo de margem
          try {
            const marginInfo = await binanceService.getMarginAccountInfo();
            marginInfo.userAssets.forEach((asset: any) => {
              const totalBalance = parseFloat(asset.free) + parseFloat(asset.locked);
              const borrowed = parseFloat(asset.borrowed);
              
              if (totalBalance > 0) {
                useTradingStore.getState().updateBalance('margin', asset.asset, totalBalance);
              }
              if (borrowed > 0) {
                useTradingStore.getState().updateBalance('borrowed', asset.asset, borrowed);
              }
            });
          } catch (marginError) {
            console.log('⚠️ Erro ao buscar saldos de margem:', marginError);
          }
          
          setRealBalanceLoaded(true);
          console.log('✅ Saldos reais carregados da Binance!');
        } catch (error) {
          console.error('❌ Erro ao carregar saldos reais:', error);
        }
      }
    };
    
    loadRealBalances();
  }, [isLiveMode, apiKeys.connected, realBalanceLoaded]);

  const [timeframe, setTimeframe] = useState<'1d' | '7d' | '30d'>('7d');

  // Cálculos de portfólio
  const portfolioData = useMemo(() => {
    const spotValue = Object.keys(spotBalance).reduce((total, symbol) => {
      const balance = spotBalance[symbol];
      const price = symbol === 'USDT' ? 1 : (marketData[symbol + 'USDT']?.price || 0);
      return total + (balance * price);
    }, 0);

    const marginValue = Object.keys(marginBalance).reduce((total, symbol) => {
      const balance = marginBalance[symbol];
      const price = symbol === 'USDT' ? 1 : (marketData[symbol + 'USDT']?.price || 0);
      return total + (balance * price);
    }, 0);

    const borrowedValue = Object.keys(borrowedBalance).reduce((total, symbol) => {
      const balance = borrowedBalance[symbol];
      const price = symbol === 'USDT' ? 1 : (marketData[symbol + 'USDT']?.price || 0);
      return total + (balance * price);
    }, 0);

    const openPositionsValue = positions
      .filter(p => p.status === 'open')
      .reduce((total, pos) => total + (pos.size * pos.currentPrice), 0);

    const totalPnL = positions.reduce((total, pos) => total + pos.pnl, 0);
    const totalValue = spotValue + marginValue - borrowedValue + openPositionsValue;

    return {
      spotValue,
      marginValue,
      borrowedValue,
      openPositionsValue,
      totalValue,
      totalPnL
    };
  }, [spotBalance, marginBalance, borrowedBalance, positions, marketData]);

  // Distribuição de ativos para gráfico de pizza
  const assetDistribution = useMemo(() => {
    const distribution: Array<{ name: string; value: number; color: string }> = [];
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#84cc16', '#f97316'];
    let colorIndex = 0;

    // Spot assets
    Object.keys(spotBalance).forEach(symbol => {
      const balance = spotBalance[symbol];
      const price = symbol === 'USDT' ? 1 : (marketData[symbol + 'USDT']?.price || 0);
      const value = balance * price;
      
      if (value > 1) { // Apenas valores acima de $1
        distribution.push({
          name: `${symbol} (Spot)`,
          value,
          color: colors[colorIndex % colors.length]
        });
        colorIndex++;
      }
    });

    // Margin assets
    Object.keys(marginBalance).forEach(symbol => {
      const balance = marginBalance[symbol];
      const price = symbol === 'USDT' ? 1 : (marketData[symbol + 'USDT']?.price || 0);
      const value = balance * price;
      
      if (value > 1) {
        distribution.push({
          name: `${symbol} (Margin)`,
          value,
          color: colors[colorIndex % colors.length]
        });
        colorIndex++;
      }
    });

    return distribution.sort((a, b) => b.value - a.value);
  }, [spotBalance, marginBalance, marketData]);

  // Dados de performance simulados
  const performanceData = useMemo(() => {
    const data = [];
    const days = timeframe === '1d' ? 24 : timeframe === '7d' ? 168 : 720; // horas
    const interval = timeframe === '1d' ? 1 : timeframe === '7d' ? 4 : 24; // horas
    
    for (let i = 0; i < days; i += interval) {
      const timestamp = Date.now() - (days - i) * 60 * 60 * 1000;
      const baseValue = portfolioData.totalValue;
      const variation = Math.sin(i * 0.1) * (baseValue * 0.05) + (Math.random() - 0.5) * (baseValue * 0.02);
      
      data.push({
        time: timeframe === '1d' ? 
          new Date(timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) :
          new Date(timestamp).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }),
        value: baseValue + variation,
        timestamp
      });
    }
    
    return data;
  }, [timeframe, portfolioData.totalValue]);

  // Estatísticas de trading
  const tradingStats = useMemo(() => {
    const totalTrades = tradeHistory.length;
    const winningTrades = tradeHistory.filter(t => t.pnl > 0).length;
    const losingTrades = tradeHistory.filter(t => t.pnl < 0).length;
    const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;
    
    const totalFees = tradeHistory.reduce((total, t) => total + t.fee, 0);
    const averagePnL = totalTrades > 0 ? tradeHistory.reduce((total, t) => total + t.pnl, 0) / totalTrades : 0;
    
    const bestTrade = tradeHistory.reduce((best, t) => t.pnl > best ? t.pnl : best, 0);
    const worstTrade = tradeHistory.reduce((worst, t) => t.pnl < worst ? t.pnl : worst, 0);

    return {
      totalTrades,
      winningTrades,
      losingTrades,
      winRate,
      totalFees,
      averagePnL,
      bestTrade,
      worstTrade
    };
  }, [tradeHistory]);

  // Posições abertas
  const openPositions = positions.filter(p => p.status === 'open');
  
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-800 border border-slate-700 p-3 rounded-lg shadow-lg">
          <p className="text-slate-300">{label}</p>
          <p className="text-green-400 font-medium">
            Valor: ${payload[0].value.toFixed(2)}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6 px-2 sm:px-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
            <Wallet className="h-5 w-5 sm:h-6 sm:w-6 text-green-400" />
            Visão Geral do Portfólio
          </h2>
          <p className="text-slate-400 mt-1 text-sm sm:text-base">Acompanhe sua performance e distribuição de ativos</p>
        </div>
      </div>

      {/* Cards de Resumo - Responsivo */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
        <Card className="bg-gradient-to-br from-green-900/20 to-emerald-900/20 border-green-500/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-green-400" />
              <span className="font-medium">Valor Total</span>
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold text-green-400">
                ${portfolioData.totalValue.toFixed(2)}
              </span>
              <p className="text-xs text-green-300 mt-1">
                Incluindo posições abertas
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-900/20 to-cyan-900/20 border-blue-500/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-blue-400" />
              <span className="font-medium">PnL Total</span>
            </div>
            <div className="mt-2">
              <span className={`text-2xl font-bold ${portfolioData.totalPnL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {portfolioData.totalPnL >= 0 ? '+' : ''}${portfolioData.totalPnL.toFixed(2)}
              </span>
              <p className="text-xs text-slate-400 mt-1">
                Lucros e perdas realizados/não realizados
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-900/20 to-pink-900/20 border-purple-500/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-purple-400" />
              <span className="font-medium">Posições Abertas</span>
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold text-purple-400">
                {openPositions.length}
              </span>
              <p className="text-xs text-slate-400 mt-1">
                ${portfolioData.openPositionsValue.toFixed(2)} em posições
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-900/20 to-red-900/20 border-orange-500/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-orange-400" />
              <span className="font-medium">Taxa de Vitória</span>
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold text-orange-400">
                {tradingStats.winRate.toFixed(1)}%
              </span>
              <p className="text-xs text-slate-400 mt-1">
                {tradingStats.winningTrades} de {tradingStats.totalTrades} trades
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Gráfico de Performance */}
        <Card className="lg:col-span-2 bg-slate-800/50 border-slate-700">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-blue-400" />
                Performance do Portfólio
              </CardTitle>
              <div className="flex gap-2">
                {(['1d', '7d', '30d'] as const).map(period => (
                  <Button
                    key={period}
                    variant={timeframe === period ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setTimeframe(period)}
                  >
                    {period}
                  </Button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={performanceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="time" stroke="#9CA3AF" tick={{ fontSize: 12 }} />
                  <YAxis stroke="#9CA3AF" tick={{ fontSize: 12 }} />
                  <Line 
                    type="monotone" 
                    dataKey="value" 
                    stroke="#3b82f6" 
                    strokeWidth={2} 
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Distribuição de Ativos */}
        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-green-400" />
              Distribuição de Ativos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={assetDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                    label={(entry) => `${entry.name.split(' ')[0]}`}
                  >
                    {assetDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 mt-4">
              {assetDistribution.slice(0, 5).map((asset, index) => (
                <div key={index} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: asset.color }}
                    ></div>
                    <span className="text-slate-300">{asset.name}</span>
                  </div>
                  <span className="font-mono">${asset.value.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="positions" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 bg-slate-800/50">
          <TabsTrigger value="positions">Posições Abertas</TabsTrigger>
          <TabsTrigger value="balance">Detalhes do Saldo</TabsTrigger>
          <TabsTrigger value="stats">Estatísticas</TabsTrigger>
        </TabsList>

        <TabsContent value="positions" className="space-y-4">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-orange-400" />
                Posições em Aberto ({openPositions.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {openPositions.length > 0 ? (
                <div className="space-y-3">
                  {openPositions.map(position => (
                    <div key={position.id} className="p-4 bg-slate-700/50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <Badge variant={position.side === 'long' ? 'default' : 'destructive'} className={
                           position.side === 'long' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'
                         }>
                            {position.side.toUpperCase()}
                          </Badge>
                          <span className="font-medium">{position.symbol}</span>
                          {position.leverage > 1 && (
                            <Badge variant="secondary" className="text-xs">
                              {position.leverage}x
                            </Badge>
                          )}
                        </div>
                        <div className="text-right">
                          <div className={`font-mono ${position.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {position.pnl >= 0 ? '+' : ''}${position.pnl.toFixed(2)}
                          </div>
                          <div className="text-xs text-slate-400">
                            {((position.pnl / (position.size * position.entryPrice)) * 100).toFixed(2)}%
                          </div>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-slate-400">Tamanho:</span>
                          <div className="font-mono">{position.size.toFixed(6)}</div>
                        </div>
                        <div>
                          <span className="text-slate-400">Preço Entrada:</span>
                          <div className="font-mono">${position.entryPrice.toFixed(2)}</div>
                        </div>
                        <div>
                          <span className="text-slate-400">Preço Atual:</span>
                          <div className="font-mono">${position.currentPrice.toFixed(2)}</div>
                        </div>
                        <div>
                          <span className="text-slate-400">Duração:</span>
                          <div className="text-xs">
                            {formatDistance(position.timestamp, Date.now(), { 
                              addSuffix: true, 
                              locale: ptBR 
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-400">
                  <Target className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>Nenhuma posição aberta</p>
                  <p className="text-sm">Suas posições aparecerão aqui quando você abrir trades</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="balance" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wallet className="h-5 w-5 text-blue-400" />
                  Conta Spot
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {Object.keys(spotBalance).map(symbol => {
                  const balance = spotBalance[symbol];
                  const price = symbol === 'USDT' ? 1 : (marketData[symbol + 'USDT']?.price || 0);
                  const value = balance * price;
                  
                  if (balance <= 0) return null;
                  
                  return (
                    <div key={symbol} className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{symbol}</span>
                        {symbol !== 'USDT' && (
                          <span className="text-xs text-slate-400">
                            ${price.toFixed(2)}
                          </span>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="font-mono">{balance.toFixed(6)}</div>
                        <div className="text-xs text-slate-400">≈ ${value.toFixed(2)}</div>
                      </div>
                    </div>
                  );
                })}
                
                <div className="border-t border-slate-600 pt-3 mt-3">
                  <div className="flex justify-between items-center font-medium">
                    <span>Total Spot:</span>
                    <span className="text-blue-400">${portfolioData.spotValue.toFixed(2)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-orange-400" />
                  Conta Margem
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {Object.keys(marginBalance).length > 0 ? (
                  Object.keys(marginBalance).map(symbol => {
                    const balance = marginBalance[symbol];
                    const borrowed = borrowedBalance[symbol] || 0;
                    const price = symbol === 'USDT' ? 1 : (marketData[symbol + 'USDT']?.price || 0);
                    const value = balance * price;
                    const borrowedValue = borrowed * price;
                    
                    if (balance <= 0 && borrowed <= 0) return null;
                    
                    return (
                      <div key={symbol} className="space-y-1">
                        <div className="flex justify-between items-center">
                          <span className="font-medium">{symbol}</span>
                          <div className="text-right">
                            <div className="font-mono">{balance.toFixed(6)}</div>
                            <div className="text-xs text-slate-400">≈ ${value.toFixed(2)}</div>
                          </div>
                        </div>
                        {borrowed > 0 && (
                          <div className="flex justify-between items-center text-sm text-red-400">
                            <span>Emprestado:</span>
                            <div className="text-right">
                              <div className="font-mono">-{borrowed.toFixed(6)}</div>
                              <div className="text-xs">≈ -${borrowedValue.toFixed(2)}</div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-4 text-slate-400">
                    <p className="text-sm">Nenhum ativo na conta margem</p>
                  </div>
                )}
                
                <div className="border-t border-slate-600 pt-3 mt-3">
                  <div className="flex justify-between items-center font-medium">
                    <span>Total Margem:</span>
                    <span className="text-orange-400">${portfolioData.marginValue.toFixed(2)}</span>
                  </div>
                  {portfolioData.borrowedValue > 0 && (
                    <div className="flex justify-between items-center text-sm text-red-400">
                      <span>Total Emprestado:</span>
                      <span>-${portfolioData.borrowedValue.toFixed(2)}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="stats" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-blue-400" />
                  <span className="font-medium">Total de Trades</span>
                </div>
                <div className="mt-2">
                  <span className="text-2xl font-bold text-blue-400">
                    {tradingStats.totalTrades}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-green-400" />
                  <span className="font-medium">Taxa de Vitória</span>
                </div>
                <div className="mt-2">
                  <span className="text-2xl font-bold text-green-400">
                    {tradingStats.winRate.toFixed(1)}%
                  </span>
                  <Progress value={tradingStats.winRate} className="mt-1" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-purple-400" />
                  <span className="font-medium">Melhor Trade</span>
                </div>
                <div className="mt-2">
                  <span className="text-2xl font-bold text-green-400">
                    +${tradingStats.bestTrade.toFixed(2)}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2">
                  <TrendingDown className="h-5 w-5 text-red-400" />
                  <span className="font-medium">Pior Trade</span>
                </div>
                <div className="mt-2">
                  <span className="text-2xl font-bold text-red-400">
                    ${tradingStats.worstTrade.toFixed(2)}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Timer className="h-5 w-5 text-green-400" />
                Estatísticas Detalhadas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="space-y-3">
                  <h4 className="font-medium text-slate-300">Performance</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">PnL Médio:</span>
                      <span className={`font-mono ${tradingStats.averagePnL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        ${tradingStats.averagePnL.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Trades Vencedores:</span>
                      <span className="font-mono text-green-400">{tradingStats.winningTrades}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Trades Perdedores:</span>
                      <span className="font-mono text-red-400">{tradingStats.losingTrades}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="font-medium text-slate-300">Custos</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Taxas Totais:</span>
                      <span className="font-mono text-orange-400">${tradingStats.totalFees.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Taxa Média:</span>
                      <span className="font-mono text-orange-400">
                        ${tradingStats.totalTrades > 0 ? (tradingStats.totalFees / tradingStats.totalTrades).toFixed(2) : '0.00'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="font-medium text-slate-300">Status do Bot</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Status:</span>
                      <Badge variant={botRunning ? "default" : "destructive"} className="text-xs">
                        {botRunning ? 'ATIVO' : 'PARADO'}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Análises:</span>
                      <span className="font-mono text-blue-400">{analysisLog.length}</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};