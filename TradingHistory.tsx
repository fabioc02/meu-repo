'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  History, 
  Download, 
  Filter, 
  TrendingUp, 
  TrendingDown, 
  BarChart3,
  Calendar,
  DollarSign,
  Target,
  Award,
  AlertTriangle
} from 'lucide-react';
import { useTradingStore } from '@/stores/tradingStore';
import { formatDistance } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

export const TradingHistory: React.FC = () => {
  const { tradeHistory, positions } = useTradingStore();

  const [filterSymbol, setFilterSymbol] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [timeFilter, setTimeFilter] = useState<string>('all');

  // Histórico combinado (trades executados + posições)
  const combinedHistory = useMemo(() => {
    const history = [
      // Trades do histórico
      ...tradeHistory.map(trade => ({
        id: trade.id,
        type: 'trade' as const,
        symbol: trade.symbol,
        side: trade.side,
        amount: trade.amount,
        price: trade.price,
        fee: trade.fee,
        pnl: trade.pnl,
        timestamp: trade.timestamp,
        strategy: trade.strategy,
        status: 'completed' as const
      })),
      // Posições abertas e fechadas
      ...positions.map(position => ({
        id: position.id,
        type: 'position' as const,
        symbol: position.symbol,
        side: position.side === 'long' ? 'buy' : 'sell',
        amount: position.size,
        price: position.entryPrice,
        fee: position.size * position.entryPrice * 0.001, // Taxa estimada
        pnl: position.pnl,
        timestamp: position.timestamp,
        strategy: `${position.marginType} ${position.leverage}x`,
        status: position.status,
        leverage: position.leverage,
        currentPrice: position.currentPrice
      }))
    ];

    return history.sort((a, b) => b.timestamp - a.timestamp);
  }, [tradeHistory, positions]);

  // Aplicar filtros
  const filteredHistory = useMemo(() => {
    let filtered = combinedHistory;

    if (filterSymbol !== 'all') {
      filtered = filtered.filter(item => item.symbol === filterSymbol);
    }

    if (filterType !== 'all') {
      filtered = filtered.filter(item => item.type === filterType);
    }

    if (filterStatus !== 'all') {
      filtered = filtered.filter(item => item.status === filterStatus);
    }

    if (searchTerm) {
      filtered = filtered.filter(item => 
        item.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.strategy.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filtro de tempo
    const now = Date.now();
    if (timeFilter !== 'all') {
      const timeRanges = {
        '1d': 24 * 60 * 60 * 1000,
        '7d': 7 * 24 * 60 * 60 * 1000,
        '30d': 30 * 24 * 60 * 60 * 1000
      };
      const range = timeRanges[timeFilter as keyof typeof timeRanges];
      if (range) {
        filtered = filtered.filter(item => now - item.timestamp <= range);
      }
    }

    return filtered;
  }, [combinedHistory, filterSymbol, filterType, filterStatus, searchTerm, timeFilter]);

  // Estatísticas
  const statistics = useMemo(() => {
    const totalTrades = filteredHistory.filter(h => h.type === 'trade').length;
    const totalPositions = filteredHistory.filter(h => h.type === 'position').length;
    
    const totalPnL = filteredHistory.reduce((sum, item) => sum + item.pnl, 0);
    const totalFees = filteredHistory.reduce((sum, item) => sum + item.fee, 0);
    
    const winningTrades = filteredHistory.filter(item => item.pnl > 0).length;
    const losingTrades = filteredHistory.filter(item => item.pnl < 0).length;
    const winRate = totalTrades > 0 ? (winningTrades / (winningTrades + losingTrades)) * 100 : 0;
    
    const bestTrade = filteredHistory.reduce((best, item) => Math.max(best, item.pnl), 0);
    const worstTrade = filteredHistory.reduce((worst, item) => Math.min(worst, item.pnl), 0);
    
    return {
      totalTrades: totalTrades + totalPositions,
      totalPnL,
      totalFees,
      winningTrades,
      losingTrades,
      winRate,
      bestTrade,
      worstTrade
    };
  }, [filteredHistory]);

  // Dados para gráficos
  const symbolDistribution = useMemo(() => {
    const distribution: Record<string, { count: number; pnl: number; volume: number }> = {};
    
    filteredHistory.forEach(item => {
      if (!distribution[item.symbol]) {
        distribution[item.symbol] = { count: 0, pnl: 0, volume: 0 };
      }
      distribution[item.symbol].count++;
      distribution[item.symbol].pnl += item.pnl;
      distribution[item.symbol].volume += item.amount * item.price;
    });

    return Object.keys(distribution).map(symbol => ({
      symbol,
      ...distribution[symbol]
    })).sort((a, b) => b.volume - a.volume);
  }, [filteredHistory]);

  const monthlyData = useMemo(() => {
    const monthly: Record<string, { pnl: number; trades: number; fees: number }> = {};
    
    filteredHistory.forEach(item => {
      const month = new Date(item.timestamp).toISOString().slice(0, 7); // YYYY-MM
      if (!monthly[month]) {
        monthly[month] = { pnl: 0, trades: 0, fees: 0 };
      }
      monthly[month].pnl += item.pnl;
      monthly[month].trades++;
      monthly[month].fees += item.fee;
    });

    return Object.keys(monthly)
      .sort()
      .map(month => ({
        month,
        ...monthly[month],
        monthName: new Date(month + '-01').toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }),
        fill: monthly[month].pnl >= 0 ? '#10b981' : '#ef4444' // Adicionar cor baseada no PnL
      }));
  }, [filteredHistory]);

  const exportToCSV = () => {
    const headers = ['Data', 'Tipo', 'Símbolo', 'Lado', 'Quantidade', 'Preço', 'Taxa', 'PnL', 'Estratégia', 'Status'];
    const rows = filteredHistory.map(item => [
      new Date(item.timestamp).toLocaleDateString('pt-BR'),
      item.type,
      item.symbol,
      item.side,
      item.amount.toFixed(6),
      item.price.toFixed(2),
      item.fee.toFixed(2),
      item.pnl.toFixed(2),
      item.strategy,
      item.status
    ]);

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `trading_history_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const uniqueSymbols = [...new Set(combinedHistory.map(item => item.symbol))].sort();
  const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <History className="h-6 w-6 text-blue-400" />
            Histórico de Trading
          </h2>
          <p className="text-slate-400 mt-1">Acompanhe suas operações e analyze sua performance</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={exportToCSV} className="gap-2">
            <Download className="h-4 w-4" />
            Exportar CSV
          </Button>
        </div>
      </div>

      {/* Cards de Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-900/20 to-cyan-900/20 border-blue-500/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-blue-400" />
              <span className="font-medium">Total de Operações</span>
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold text-blue-400">
                {statistics.totalTrades}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-900/20 to-emerald-900/20 border-green-500/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-green-400" />
              <span className="font-medium">PnL Total</span>
            </div>
            <div className="mt-2">
              <span className={`text-2xl font-bold ${statistics.totalPnL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {statistics.totalPnL >= 0 ? '+' : ''}${statistics.totalPnL.toFixed(2)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-900/20 to-pink-900/20 border-purple-500/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-purple-400" />
              <span className="font-medium">Taxa de Vitória</span>
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold text-purple-400">
                {statistics.winRate.toFixed(1)}%
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-900/20 to-red-900/20 border-orange-500/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-orange-400" />
              <span className="font-medium">Taxas Pagas</span>
            </div>
            <div className="mt-2">
              <span className="text-2xl font-bold text-orange-400">
                ${statistics.totalFees.toFixed(2)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card className="bg-slate-800/50 border-slate-700">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-purple-400" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Símbolo</label>
              <Select value={filterSymbol} onValueChange={setFilterSymbol}>
                <SelectTrigger className="bg-slate-700 border-slate-600">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="all">Todos</SelectItem>
                  {uniqueSymbols.map(symbol => (
                    <SelectItem key={symbol} value={symbol}>{symbol}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Tipo</label>
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="bg-slate-700 border-slate-600">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="trade">Trades</SelectItem>
                  <SelectItem value="position">Posições</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="bg-slate-700 border-slate-600">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="open">Aberto</SelectItem>
                  <SelectItem value="closed">Fechado</SelectItem>
                  <SelectItem value="completed">Completo</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Período</label>
              <Select value={timeFilter} onValueChange={setTimeFilter}>
                <SelectTrigger className="bg-slate-700 border-slate-600">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="1d">Último dia</SelectItem>
                  <SelectItem value="7d">Última semana</SelectItem>
                  <SelectItem value="30d">Último mês</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Busca</label>
              <Input
                placeholder="Buscar símbolo..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-slate-700 border-slate-600"
              />
            </div>

            <div className="flex items-end">
              <Button
                variant="outline"
                onClick={() => {
                  setFilterSymbol('all');
                  setFilterType('all');
                  setFilterStatus('all');
                  setSearchTerm('');
                  setTimeFilter('all');
                }}
                className="w-full"
              >
                Limpar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="list" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 bg-slate-800/50">
          <TabsTrigger value="list">Lista de Operações</TabsTrigger>
          <TabsTrigger value="analytics">Análises</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="space-y-4">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <CardTitle>Operações ({filteredHistory.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {filteredHistory.length > 0 ? (
                <div className="space-y-3">
                  {filteredHistory.map(item => (
                    <div key={item.id} className="p-4 bg-slate-700/50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <Badge variant={item.type === 'trade' ? 'default' : 'secondary'}>
                            {item.type.toUpperCase()}
                          </Badge>
                          <Badge variant={item.side === 'buy' ? 'default' : 'destructive'}>
                            {item.side.toUpperCase()}
                          </Badge>
                          <span className="font-medium">{item.symbol}</span>
                          {'leverage' in item && item.leverage && item.leverage > 1 && (
                            <Badge variant="destructive" className="text-xs">
                              {item.leverage}x
                            </Badge>
                          )}
                          <Badge 
                            variant={item.status === 'open' ? 'default' : 
                                   item.status === 'closed' ? 'secondary' : 'outline'}
                            className="text-xs"
                          >
                            {item.status.toUpperCase()}
                          </Badge>
                        </div>
                        <div className="text-right">
                          <div className={`font-mono font-bold ${item.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {item.pnl >= 0 ? '+' : ''}${item.pnl.toFixed(2)}
                          </div>
                          <div className="text-xs text-slate-400">
                            {formatDistance(item.timestamp, Date.now(), { 
                              addSuffix: true, 
                              locale: ptBR 
                            })}
                          </div>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                        <div>
                          <span className="text-slate-400">Quantidade:</span>
                          <div className="font-mono">{item.amount.toFixed(6)}</div>
                        </div>
                        <div>
                          <span className="text-slate-400">Preço:</span>
                          <div className="font-mono">${item.price.toFixed(2)}</div>
                        </div>
                        {'currentPrice' in item && item.currentPrice && (
                          <div>
                            <span className="text-slate-400">Preço Atual:</span>
                            <div className="font-mono">${item.currentPrice.toFixed(2)}</div>
                          </div>
                        )}
                        <div>
                          <span className="text-slate-400">Taxa:</span>
                          <div className="font-mono text-orange-400">${item.fee.toFixed(2)}</div>
                        </div>
                        <div>
                          <span className="text-slate-400">Estratégia:</span>
                          <div className="text-xs">{item.strategy}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-400">
                  <History className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>Nenhuma operação encontrada</p>
                  <p className="text-sm">Suas operações aparecerão aqui após executar trades</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-blue-400" />
                  Distribuição por Símbolo
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={symbolDistribution.slice(0, 6)}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="volume"
                        label={(entry) => entry.symbol}
                      >
                        {symbolDistribution.slice(0, 6).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2 mt-4">
                  {symbolDistribution.slice(0, 5).map((item, index) => (
                    <div key={item.symbol} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: colors[index % colors.length] }}
                        ></div>
                        <span className="text-slate-300">{item.symbol}</span>
                      </div>
                      <div className="text-right">
                        <div className="font-mono">${item.volume.toFixed(0)}</div>
                        <div className={`text-xs ${item.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {item.pnl >= 0 ? '+' : ''}${item.pnl.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-green-400" />
                  Performance Mensal
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="monthName" stroke="#9CA3AF" />
                      <YAxis stroke="#9CA3AF" />
                      <Bar 
                        dataKey="pnl" 
                        radius={[2, 2, 0, 0]}
                      >
                        {monthlyData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.pnl >= 0 ? '#10b981' : '#ef4444'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-green-400" />
                  <span className="font-medium">Melhor Trade</span>
                </div>
                <div className="mt-2">
                  <span className="text-2xl font-bold text-green-400">
                    +${statistics.bestTrade.toFixed(2)}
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
                    ${statistics.worstTrade.toFixed(2)}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-blue-400" />
                  <span className="font-medium">Trades Vencedores</span>
                </div>
                <div className="mt-2">
                  <span className="text-2xl font-bold text-green-400">
                    {statistics.winningTrades}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-400" />
                  <span className="font-medium">Trades Perdedores</span>
                </div>
                <div className="mt-2">
                  <span className="text-2xl font-bold text-red-400">
                    {statistics.losingTrades}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <CardTitle>Análise Detalhada</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-3">
                  <h4 className="font-medium text-slate-300">Resumo Geral</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Total de Operações:</span>
                      <span className="font-mono">{statistics.totalTrades}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">PnL Médio:</span>
                      <span className={`font-mono ${statistics.totalTrades > 0 ? 
                        (statistics.totalPnL / statistics.totalTrades) >= 0 ? 'text-green-400' : 'text-red-400' : 
                        'text-slate-400'}`}>
                        ${statistics.totalTrades > 0 ? (statistics.totalPnL / statistics.totalTrades).toFixed(2) : '0.00'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Volume Total:</span>
                      <span className="font-mono">
                        ${filteredHistory.reduce((sum, item) => sum + (item.amount * item.price), 0).toFixed(0)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="font-medium text-slate-300">Performance</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Win Rate:</span>
                      <span className="font-mono text-purple-400">{statistics.winRate.toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Profit Factor:</span>
                      <span className="font-mono text-blue-400">
                        {statistics.losingTrades > 0 ? 
                          (Math.abs(filteredHistory.filter(h => h.pnl > 0).reduce((sum, h) => sum + h.pnl, 0)) / 
                           Math.abs(filteredHistory.filter(h => h.pnl < 0).reduce((sum, h) => sum + h.pnl, 0))).toFixed(2) : 
                          '∞'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Maior Sequência:</span>
                      <span className="font-mono text-green-400">-</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="font-medium text-slate-300">Custos</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Taxas Totais:</span>
                      <span className="font-mono text-orange-400">${statistics.totalFees.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Taxa Média:</span>
                      <span className="font-mono text-orange-400">
                        ${statistics.totalTrades > 0 ? (statistics.totalFees / statistics.totalTrades).toFixed(2) : '0.00'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">% do PnL:</span>
                      <span className="font-mono text-orange-400">
                        {statistics.totalPnL > 0 ? ((statistics.totalFees / statistics.totalPnL) * 100).toFixed(1) : '0'}%
                      </span>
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