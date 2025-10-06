'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  Target, 
  DollarSign,
  AlertTriangle,
  Info,
  Clock,
  BarChart3,
  Zap,
  HelpCircle
} from 'lucide-react';
import { useTradingStore, TRADING_PAIRS } from '@/stores/tradingStore';
import { binanceService } from '@/services/binanceService';
import { validateTradeViability, generateTradeLog, type TradeValidationResult } from '@/utils/tradingValidation';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

export const SpotTradingPanel: React.FC = () => {
  const {
    selectedPair,
    setSelectedPair,
    spotBalance,
    marketData,
    apiKeys,
    addAnalysisLog,
    addPosition,
    botConfig
  } = useTradingStore();

  const [orderType, setOrderType] = useState<'market' | 'limit'>('market');
  const [orderSide, setOrderSide] = useState<'buy' | 'sell'>('buy');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [orderResult, setOrderResult] = useState<string | null>(null);
  const [validationResult, setValidationResult] = useState<TradeValidationResult | null>(null);

  const selectedPairInfo = TRADING_PAIRS.find(p => p.symbol === selectedPair);
  const currentPrice = marketData[selectedPair]?.price || 0;
  const priceChange = marketData[selectedPair]?.change24h || 0;
  const usdtBalance = spotBalance.USDT || 0;
  const baseAssetBalance = selectedPairInfo ? (spotBalance[selectedPairInfo.baseAsset] || 0) : 0;

  const maxBuyQuantity = orderType === 'market' 
    ? currentPrice > 0 ? (usdtBalance / currentPrice) : 0
    : parseFloat(price) > 0 ? (usdtBalance / parseFloat(price)) : 0;

  const maxSellQuantity = baseAssetBalance;

  const estimatedCost = parseFloat(quantity || '0') * (orderType === 'market' ? currentPrice : parseFloat(price || '0'));
  const estimatedFees = binanceService.calculateFees(estimatedCost, selectedPair);
  
  // Validar viabilidade do trade em tempo real
  useEffect(() => {
    if (estimatedCost > 0 && botConfig.minimumProfitEnabled) {
      // Simular confiança da análise (em sistema real viria dos indicadores)
      const currentConfidence = 70 + (Math.random() * 20 - 10); // 60-80% simulado
      
      const validation = validateTradeViability(
        estimatedCost,
        selectedPair,
        currentConfidence,
        botConfig.minimumProfitValue,
        1, // spot = sem alavancagem
        false, // não é margem
        botConfig.minimumProfitEnabled
      );
      
      setValidationResult(validation);
    } else {
      setValidationResult(null);
    }
  }, [estimatedCost, selectedPair, botConfig.minimumProfitEnabled, botConfig.minimumProfitValue]);

  useEffect(() => {
    if (orderType === 'market' && currentPrice > 0) {
      setPrice(currentPrice.toFixed(2));
    }
  }, [orderType, currentPrice]);

  const handleExecuteOrder = async () => {
    if (!apiKeys.connected) {
      setOrderResult('❌ Configure as chaves da API primeiro');
      return;
    }

    if (!quantity || parseFloat(quantity) <= 0) {
      setOrderResult('❌ Digite uma quantidade válida');
      return;
    }

    if (orderSide === 'buy' && estimatedCost > usdtBalance) {
      setOrderResult('❌ Saldo insuficiente de USDT');
      return;
    }

    if (orderSide === 'sell' && parseFloat(quantity) > baseAssetBalance) {
      setOrderResult('❌ Saldo insuficiente do ativo');
      return;
    }

    if (estimatedCost < 5) {
      setOrderResult('❌ Valor mínimo da Binance: $5.00');
      return;
    }

    // VALIDAÇÃO COMPLETA DE CUSTOS - não opera no prejuízo
    if (botConfig.minimumProfitEnabled) {
      const validation = await binanceService.validateTradeBeforeExecution(
        selectedPair,
        orderSide.toUpperCase() as 'BUY' | 'SELL',
        estimatedCost,
        botConfig.minimumProfitValue,
        true, // ativar validação
        1, // spot = sem alavancagem
        false // não é margem
      );
      
      if (!validation.isValid) {
        const rejectLog = `⚠️ Trade SPOT ${selectedPair} ${orderSide.toUpperCase()} REJEITADO: ${validation.reason}`;
        setOrderResult(`❌ ${validation.reason}`);
        addAnalysisLog(rejectLog);
        console.log(rejectLog);
        return;
      }
      
      // Log de aprovação
      const approveLog = `✅ Trade SPOT ${selectedPair} ${orderSide.toUpperCase()} APROVADO: Lucro estimado $${validation.estimatedProfit.toFixed(2)}`;
      addAnalysisLog(approveLog);
      console.log(approveLog);
    }

    setIsLoading(true);
    setOrderResult(null);

    try {
      const orderPrice = orderType === 'limit' ? parseFloat(price) : undefined;
      
      const result = await binanceService.createSpotOrder(
        selectedPair,
        orderSide.toUpperCase() as 'BUY' | 'SELL',
        orderType.toUpperCase() as 'MARKET' | 'LIMIT',
        parseFloat(quantity),
        orderPrice
      );

      // Simular atualização de posição
      addPosition({
        id: `spot_${Date.now()}`,
        symbol: selectedPair,
        side: orderSide === 'buy' ? 'long' : 'short',
        size: parseFloat(quantity),
        entryPrice: parseFloat(result.price || price || currentPrice.toString()),
        currentPrice: currentPrice,
        pnl: 0,
        leverage: 1,
        marginType: 'spot',
        timestamp: Date.now(),
        status: 'open'
      });

      // Gerar log educativo detalhado
      if (validationResult) {
        const detailedLog = generateTradeLog(
          selectedPair,
          orderSide,
          estimatedCost,
          validationResult,
          true // executado
        );
        addAnalysisLog(detailedLog);
        console.log('💰 TRADE SPOT EXECUTADO:', detailedLog);
      }
      
      const message = `✅ Ordem spot executada: ${orderSide.toUpperCase()} ${quantity} ${selectedPair} a $${result.price || price}`;
      setOrderResult(message);

      // Limpar formulário
      setQuantity('');
      if (orderType === 'limit') setPrice('');

    } catch (error) {
      const errorMessage = `❌ Erro ao executar ordem: ${error}`;
      setOrderResult(errorMessage);
      addAnalysisLog(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMaxQuantity = () => {
    const maxQty = orderSide === 'buy' ? maxBuyQuantity : maxSellQuantity;
    if (maxQty > 0) {
      // Reservar um pouco para taxas
      const adjustedQty = orderSide === 'buy' ? maxQty * 0.999 : maxQty;
      setQuantity(adjustedQty.toFixed(6));
    }
  };

  const TutorialModal = () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <HelpCircle className="h-4 w-4" />
          Tutorial Spot
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl bg-slate-800 border-slate-700 text-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-green-400" />
            Trading Spot - Tutorial Completo
          </DialogTitle>
          <DialogDescription className="text-slate-300">
            Aprenda como funciona o trading spot na Binance
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 max-h-96 overflow-y-auto">
          <div className="space-y-3">
            <h3 className="font-semibold text-green-400">O que é Trading Spot?</h3>
            <p className="text-sm text-slate-300">
              No trading spot você compra e vende criptomoedas usando seus próprios recursos, 
              sem alavancagem. É a forma mais simples e segura de negociar.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-blue-400">Tipos de Ordem</h3>
            <div className="space-y-2">
              <div className="bg-slate-700 p-3 rounded">
                <p className="font-medium text-blue-400">Market Order (Mercado)</p>
                <p className="text-sm text-slate-300">
                  • Executa imediatamente ao preço atual<br/>
                  • Garantia de execução<br/>
                  • Pode ter slippage em mercados voláteis
                </p>
              </div>
              <div className="bg-slate-700 p-3 rounded">
                <p className="font-medium text-blue-400">Limit Order (Limite)</p>
                <p className="text-sm text-slate-300">
                  • Executa apenas no preço especificado ou melhor<br/>
                  • Controle total do preço<br/>
                  • Pode não ser executada se preço não for atingido
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-yellow-400">Taxas e Custos</h3>
            <div className="bg-yellow-900/20 border border-yellow-500/30 p-3 rounded">
              <ul className="text-sm text-yellow-100 space-y-1">
                <li>• <strong>Taxa de Trading:</strong> 0.1% (pode ser menor com BNB)</li>
                <li>• <strong>Valor Mínimo:</strong> $5.00 USD por ordem</li>
                <li>• <strong>Slippage:</strong> Varia conforme liquidez do par</li>
              </ul>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-purple-400">Dicas Importantes</h3>
            <div className="space-y-2 text-sm text-slate-300">
              <p>• <strong>Sempre verifique o saldo</strong> antes de fazer uma ordem</p>
              <p>• <strong>Use ordens limit</strong> em mercados voláteis para controlar o preço</p>
              <p>• <strong>Considere as taxas</strong> no seu cálculo de lucro</p>
              <p>• <strong>Comece com valores pequenos</strong> para aprender</p>
              <p>• <strong>Diversifique</strong> seus investimentos entre diferentes ativos</p>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-red-400">⚠️ Cuidados</h3>
            <div className="bg-red-900/20 border border-red-500/30 p-3 rounded">
              <ul className="text-sm text-red-100 space-y-1">
                <li>• Nunca invista mais do que pode perder</li>
                <li>• Mercado de crypto é altamente volátil</li>
                <li>• Faça sua própria pesquisa (DYOR)</li>
                <li>• Não tome decisões por emoção</li>
              </ul>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <TrendingUp className="h-6 w-6 text-green-400" />
            Trading Spot
          </h2>
          <p className="text-slate-400 mt-1">Compre e venda criptomoedas com seus próprios recursos</p>
        </div>
        <TutorialModal />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulário de Ordem */}
        <div className="lg:col-span-2">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-purple-400" />
                Nova Ordem Spot
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Seleção de Par */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Par de Trading</Label>
                  <Select value={selectedPair} onValueChange={setSelectedPair}>
                    <SelectTrigger className="bg-slate-700 border-slate-600">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-700 border-slate-600">
                      {TRADING_PAIRS.map(pair => (
                        <SelectItem key={pair.symbol} value={pair.symbol}>
                          {pair.symbol}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Preço Atual</Label>
                  <div className="flex items-center gap-2 p-3 bg-slate-700 rounded">
                    <span className="font-mono text-lg">${currentPrice.toFixed(2)}</span>
                    <Badge 
                      variant={priceChange >= 0 ? "default" : "destructive"} 
                      className="text-xs"
                    >
                      {priceChange >= 0 ? '+' : ''}{priceChange.toFixed(2)}%
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Tipo de Ordem e Lado */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Tipo de Ordem</Label>
                  <Select value={orderType} onValueChange={(value: 'market' | 'limit') => setOrderType(value)}>
                    <SelectTrigger className="bg-slate-700 border-slate-600">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-700 border-slate-600">
                      <SelectItem value="market">Market (Mercado)</SelectItem>
                      <SelectItem value="limit">Limit (Limite)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Lado</Label>
                  <div className="flex gap-2">
                    <Button
                      variant={orderSide === 'buy' ? 'default' : 'outline'}
                      onClick={() => setOrderSide('buy')}
                      className="flex-1 text-green-400 border-green-400"
                    >
                      <TrendingUp className="h-4 w-4 mr-1" />
                      Comprar
                    </Button>
                    <Button
                      variant={orderSide === 'sell' ? 'destructive' : 'outline'}
                      onClick={() => setOrderSide('sell')}
                      className="flex-1"
                    >
                      <TrendingDown className="h-4 w-4 mr-1" />
                      Vender
                    </Button>
                  </div>
                </div>
              </div>

              {/* Preço (se limite) */}
              {orderType === 'limit' && (
                <div className="space-y-2">
                  <Label>Preço por Unidade ($)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="Digite o preço desejado"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="bg-slate-700 border-slate-600"
                  />
                </div>
              )}

              {/* Quantidade */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Quantidade {selectedPairInfo?.baseAsset}</Label>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleMaxQuantity}
                    className="text-blue-400 hover:text-blue-300"
                  >
                    Máximo
                  </Button>
                </div>
                <Input
                  type="number"
                  step="0.000001"
                  placeholder="Digite a quantidade"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="bg-slate-700 border-slate-600"
                />
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Disponível: {orderSide === 'buy' ? 
                    `$${usdtBalance.toFixed(2)} USDT` : 
                    `${baseAssetBalance.toFixed(6)} ${selectedPairInfo?.baseAsset}`
                  }</span>
                  <span>Máx: {orderSide === 'buy' ? 
                    `${maxBuyQuantity.toFixed(6)}` : 
                    `${maxSellQuantity.toFixed(6)}`
                  }</span>
                </div>
              </div>

              {/* Resumo da Ordem */}
              {quantity && parseFloat(quantity) > 0 && (
                <div className="p-4 bg-slate-700/50 rounded-lg space-y-2">
                  <h4 className="font-medium text-slate-200">Resumo da Ordem</h4>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Valor Total:</span>
                      <span className="font-mono">${estimatedCost.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Taxa Estimada:</span>
                      <span className="font-mono">${estimatedFees.tradingFee.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Slippage Est.:</span>
                      <span className="font-mono">${estimatedFees.slippage.toFixed(2)}</span>
                    </div>
                    <div className="border-t border-slate-600 pt-1 mt-2">
                      <div className="flex justify-between font-medium">
                        <span>Total {orderSide === 'buy' ? 'a pagar' : 'a receber'}:</span>
                        <span className="font-mono">
                          ${(estimatedCost + (orderSide === 'buy' ? estimatedFees.tradingFee + estimatedFees.slippage : 0)).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Resultado */}
              {orderResult && (
                <Alert className={orderResult.includes('✅') ? 
                  "bg-green-900/20 border-green-500/30" : 
                  "bg-red-900/20 border-red-500/30"
                }>
                  <AlertDescription className={orderResult.includes('✅') ? "text-green-400" : "text-red-400"}>
                    {orderResult}
                  </AlertDescription>
                </Alert>
              )}

              {/* Botão Executar */}
              <Button
                onClick={handleExecuteOrder}
                disabled={isLoading || !quantity || !apiKeys.connected || estimatedCost < 5}
                className={`w-full ${orderSide === 'buy' ? 
                  'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700' :
                  'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700'
                }`}
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 animate-spin" />
                    Executando...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    {orderSide === 'buy' ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                    {orderSide === 'buy' ? 'Comprar' : 'Vender'} {selectedPairInfo?.baseAsset}
                  </div>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Informações da Conta */}
        <div className="space-y-4">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-blue-400" />
                Saldo Spot
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">USDT</span>
                <span className="font-mono text-lg">${usdtBalance.toFixed(2)}</span>
              </div>
              {selectedPairInfo && baseAssetBalance > 0 && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">{selectedPairInfo.baseAsset}</span>
                  <span className="font-mono">{baseAssetBalance.toFixed(6)}</span>
                </div>
              )}
              <div className="border-t border-slate-600 pt-2 mt-2">
                <div className="flex justify-between items-center">
                  <span className="text-slate-300 font-medium">Total Estimado</span>
                  <span className="font-mono text-lg text-green-400">
                    ${(usdtBalance + (baseAssetBalance * currentPrice)).toFixed(2)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-purple-400" />
                Informações do Par
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {selectedPairInfo && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Categoria:</span>
                    <Badge variant="secondary" className="text-xs">
                      {selectedPairInfo.category.toUpperCase()}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Volatilidade:</span>
                    <Badge 
                      variant={selectedPairInfo.volatility === 'high' ? 'destructive' : 
                               selectedPairInfo.volatility === 'medium' ? 'default' : 'secondary'}
                      className="text-xs"
                    >
                      {selectedPairInfo.volatility.toUpperCase()}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Variação 24h:</span>
                    <span className={`font-mono ${priceChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {priceChange >= 0 ? '+' : ''}{priceChange.toFixed(2)}%
                    </span>
                  </div>
                  {marketData[selectedPair] && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Volume 24h:</span>
                        <span className="font-mono text-sm">
                          ${(marketData[selectedPair].volume24h / 1000000).toFixed(2)}M
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Máxima 24h:</span>
                        <span className="font-mono text-green-400">
                          ${marketData[selectedPair].high24h?.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Mínima 24h:</span>
                        <span className="font-mono text-red-400">
                          ${marketData[selectedPair].low24h?.toFixed(2)}
                        </span>
                      </div>
                    </>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          {!apiKeys.connected && (
            <Alert className="bg-yellow-900/20 border-yellow-500/30">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="text-yellow-200">
                Configure sua API na aba "Configuração" para fazer trades reais.
              </AlertDescription>
            </Alert>
          )}
        </div>
      </div>
    </div>
  );
};