'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { 
  Zap, 
  TrendingUp, 
  TrendingDown, 
  Shield, 
  Target, 
  DollarSign,
  AlertTriangle,
  Info,
  Calculator,
  HelpCircle,
  Flame,
  Lock
} from 'lucide-react';
import { useTradingStore, TRADING_PAIRS } from '@/stores/tradingStore';
import { binanceService } from '@/services/binanceService';
import { validateTradeViability, generateTradeLog, type TradeValidationResult } from '@/utils/tradingValidation';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

export const MarginTradingPanel: React.FC = () => {
  const {
    selectedPair,
    setSelectedPair,
    marginBalance,
    borrowedBalance,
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
  const [leverage, setLeverage] = useState([3]);
  const [autoManageBorrow, setAutoManageBorrow] = useState(botConfig.borrowingMode === 'automatic');
  const [isLoading, setIsLoading] = useState(false);
  const [orderResult, setOrderResult] = useState<string | null>(null);
  const [validationResult, setValidationResult] = useState<TradeValidationResult | null>(null);

  const selectedPairInfo = TRADING_PAIRS.find(p => p.symbol === selectedPair);
  const currentPrice = marketData[selectedPair]?.price || 0;
  const priceChange = marketData[selectedPair]?.change24h || 0;
  const maxLeverage = selectedPairInfo ? binanceService.getMaxLeverage(selectedPair) : 3;
  
  const usdtBalance = marginBalance.USDT || 0;
  const baseAssetBalance = selectedPairInfo ? (marginBalance[selectedPairInfo.baseAsset] || 0) : 0;
  const borrowedAmount = selectedPairInfo ? (borrowedBalance[selectedPairInfo.baseAsset] || 0) : 0;

  const leverageValue = leverage[0];
  const positionSize = parseFloat(quantity || '0') * leverageValue;
  const requiredMargin = positionSize / leverageValue;
  const liquidationPrice = orderSide === 'buy' 
    ? currentPrice * (1 - 0.8 / leverageValue) // Aproximação
    : currentPrice * (1 + 0.8 / leverageValue);

  const estimatedCost = parseFloat(quantity || '0') * (orderType === 'market' ? currentPrice : parseFloat(price || '0'));
  const estimatedFees = binanceService.calculateFees(estimatedCost, selectedPair);
  
  // Validar viabilidade do trade margem em tempo real
  useEffect(() => {
    if (estimatedCost > 0 && botConfig.minimumProfitEnabled) {
      // Simular confiança da análise (considerando volatilidade maior na margem)
      const baseConfidence = 65;
      const leveragePenalty = (leverageValue - 1) * 2; // Penalidade por alavancagem
      const currentConfidence = baseConfidence - leveragePenalty + (Math.random() * 25 - 12);
      
      const validation = validateTradeViability(
        estimatedCost,
        selectedPair,
        Math.max(20, currentConfidence), // Mínimo 20%
        botConfig.minimumProfitValue,
        leverageValue,
        true, // é margem
        botConfig.minimumProfitEnabled
      );
      
      setValidationResult(validation);
    } else {
      setValidationResult(null);
    }
  }, [estimatedCost, selectedPair, leverageValue, botConfig.minimumProfitEnabled, botConfig.minimumProfitValue]);

  useEffect(() => {
    if (orderType === 'market' && currentPrice > 0) {
      setPrice(currentPrice.toFixed(2));
    }
  }, [orderType, currentPrice]);

  useEffect(() => {
    if (selectedPairInfo) {
      const maxLev = binanceService.getMaxLeverage(selectedPair);
      if (leverage[0] > maxLev) {
        setLeverage([maxLev]);
      }
    }
  }, [selectedPair, selectedPairInfo, leverage]);

  const handleBorrowAsset = async (asset: string, amount: number) => {
    if (!apiKeys.connected) {
      addAnalysisLog('❌ Configure as chaves da API primeiro');
      return false;
    }

    try {
      const result = await binanceService.borrowAsset(asset, amount, selectedPair);
      addAnalysisLog(`💰 Empréstimo realizado: ${amount} ${asset} no par ${selectedPair}`);
      return true;
    } catch (error) {
      addAnalysisLog(`❌ Erro ao pegar empréstimo: ${error}`);
      return false;
    }
  };

  const handleRepayBorrow = async (asset: string, amount: number) => {
    if (!apiKeys.connected) return false;

    try {
      const result = await binanceService.repayBorrow(asset, amount, selectedPair);
      addAnalysisLog(`💸 Empréstimo pago: ${amount} ${asset} no par ${selectedPair}`);
      return true;
    } catch (error) {
      addAnalysisLog(`❌ Erro ao pagar empréstimo: ${error}`);
      return false;
    }
  };

  const handleExecuteMarginOrder = async () => {
    if (!apiKeys.connected) {
      setOrderResult('❌ Configure as chaves da API primeiro');
      return;
    }

    if (!quantity || parseFloat(quantity) <= 0) {
      setOrderResult('❌ Digite uma quantidade válida');
      return;
    }

    if (requiredMargin > usdtBalance && orderSide === 'buy') {
      if (autoManageBorrow) {
        // Bot gerencia empréstimo automaticamente
        const borrowAmount = requiredMargin - usdtBalance + 10; // +10 USDT de margem
        addAnalysisLog(`🤖 Bot pegando empréstimo: ${borrowAmount.toFixed(2)} USDT`);
        
        const borrowSuccess = await handleBorrowAsset('USDT', borrowAmount);
        if (!borrowSuccess) {
          setOrderResult('❌ Falha ao pegar empréstimo automático');
          return;
        }
      } else {
        setOrderResult('❌ Margem insuficiente. Use o modo automático ou adicione fundos.');
        return;
      }
    }

    if (estimatedCost < 5) {
      setOrderResult('❌ Valor mínimo da Binance: $5.00');
      return;
    }

    // VALIDAÇÃO COMPLETA DE CUSTOS MARGEM - considerando empréstimo e alavancagem
    if (botConfig.minimumProfitEnabled) {
      const validation = await binanceService.validateTradeBeforeExecution(
        selectedPair,
        orderSide.toUpperCase() as 'BUY' | 'SELL',
        estimatedCost,
        botConfig.minimumProfitValue,
        true, // ativar validação
        leverageValue, // alavancagem
        true // é margem
      );
      
      if (!validation.isValid) {
        const rejectLog = `⚠️ Trade MARGEM ${selectedPair} ${orderSide.toUpperCase()} ${leverageValue}x REJEITADO: ${validation.reason}`;
        setOrderResult(`❌ ${validation.reason}`);
        addAnalysisLog(rejectLog);
        console.log(rejectLog);
        return;
      }
      
      // Log de aprovação com detalhes da alavancagem
      const approveLog = `✅ Trade MARGEM ${selectedPair} ${orderSide.toUpperCase()} ${leverageValue}x APROVADO: Lucro estimado $${validation.estimatedProfit.toFixed(2)}`;
      addAnalysisLog(approveLog);
      console.log(approveLog);
    }

    setIsLoading(true);
    setOrderResult(null);

    try {
      const orderPrice = orderType === 'limit' ? parseFloat(price) : undefined;
      
      const result = await binanceService.createMarginOrder(
        selectedPair,
        orderSide.toUpperCase() as 'BUY' | 'SELL',
        orderType.toUpperCase() as 'MARKET' | 'LIMIT',
        parseFloat(quantity),
        orderPrice,
        true // margem isolada
      );

      // Adicionar posição alavancada
      addPosition({
        id: `margin_${Date.now()}`,
        symbol: selectedPair,
        side: orderSide === 'buy' ? 'long' : 'short',
        size: parseFloat(quantity),
        entryPrice: parseFloat(result.price || price || currentPrice.toString()),
        currentPrice: currentPrice,
        pnl: 0,
        leverage: leverageValue,
        marginType: 'isolated',
        timestamp: Date.now(),
        status: 'open'
      });

      // Gerar log educativo detalhado para margem
      if (validationResult) {
        const detailedLog = generateTradeLog(
          selectedPair,
          orderSide,
          estimatedCost,
          validationResult,
          true // executado
        );
        addAnalysisLog(`${detailedLog}\n🔥 Alavancagem: ${leverageValue}x | Liquidação: $${liquidationPrice.toFixed(2)}`);
        console.log('💰 TRADE MARGEM EXECUTADO:', detailedLog);
      }
      
      const message = `✅ Ordem margem executada: ${orderSide.toUpperCase()} ${quantity} ${selectedPair} ${leverageValue}x a $${result.price || price}`;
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

  const TutorialModal = () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <HelpCircle className="h-4 w-4" />
          Tutorial Margem
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl bg-slate-800 border-slate-700 text-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-orange-400" />
            Trading de Margem Isolada - Tutorial Completo
          </DialogTitle>
          <DialogDescription className="text-slate-300">
            Aprenda como funciona o trading com margem isolada e alavancagem
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 max-h-96 overflow-y-auto">
          <div className="space-y-3">
            <h3 className="font-semibold text-orange-400">O que é Margem Isolada?</h3>
            <p className="text-sm text-slate-300">
              Na margem isolada você pode usar <strong>alavancagem</strong> (empréstimo) para amplificar 
              seus lucros (e perdas). O risco fica isolado apenas na posição específica, não afetando 
              outros trades.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-blue-400">Como Funciona a Alavancagem</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="bg-slate-700 p-3 rounded">
                <p className="font-medium text-green-400">Exemplo - Long BTC 5x:</p>
                <p className="text-sm text-slate-300">
                  • Você tem: $100<br/>
                  • Alavancagem: 5x<br/>
                  • Posição total: $500<br/>
                  • Se BTC subir 2%, você ganha $10 (10%)<br/>
                  • Se BTC cair 2%, você perde $10 (10%)
                </p>
              </div>
              <div className="bg-slate-700 p-3 rounded">
                <p className="font-medium text-red-400">Liquidação:</p>
                <p className="text-sm text-slate-300">
                  • Acontece quando suas perdas se aproximam da margem<br/>
                  • BTC 5x: liquidação ≈ -16% do preço de entrada<br/>
                  • Posição é fechada automaticamente
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-purple-400">Sistema de Empréstimo</h3>
            <div className="space-y-2">
              <div className="bg-slate-700 p-3 rounded">
                <p className="font-medium text-blue-400">Modo Manual</p>
                <p className="text-sm text-slate-300">
                  • Você já fez o empréstimo manualmente na Binance<br/>
                  • Bot usa o capital já alavancado disponível<br/>
                  • Controle total sobre o empréstimo
                </p>
              </div>
              <div className="bg-slate-700 p-3 rounded">
                <p className="font-medium text-green-400">Modo Automático</p>
                <p className="text-sm text-slate-300">
                  • Bot pega empréstimo automaticamente conforme necessário<br/>
                  • Gerencia pagamentos ao trocar de ativo<br/>
                  • Mais conveniente para trading automatizado
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-yellow-400">Alavancagem por Par</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="bg-yellow-900/20 p-2 rounded">
                <p className="font-medium">BTC/ETH: até 10x/6x</p>
                <p className="text-slate-300">Pares mais estáveis</p>
              </div>
              <div className="bg-yellow-900/20 p-2 rounded">
                <p className="font-medium">Altcoins: 3-5x</p>
                <p className="text-slate-300">Mais voláteis, menor leverage</p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-red-400">⚠️ Riscos Importantes</h3>
            <div className="bg-red-900/20 border border-red-500/30 p-3 rounded">
              <ul className="text-sm text-red-100 space-y-1">
                <li>• <strong>Liquidação:</strong> Perda total da margem se preço se mover contra você</li>
                <li>• <strong>Juros:</strong> Empréstimos têm taxa de juros (normalmente baixa)</li>
                <li>• <strong>Volatilidade:</strong> Movimentos pequenos têm impacto grande</li>
                <li>• <strong>Overtrading:</strong> Facilidade de operar pode levar a trades excessivos</li>
              </ul>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-green-400">💡 Dicas de Segurança</h3>
            <div className="space-y-2 text-sm text-slate-300">
              <p>• <strong>Comece devagar:</strong> Use alavancagem baixa (2-3x) no início</p>
              <p>• <strong>Stop Loss:</strong> Sempre defina um limite de perda</p>
              <p>• <strong>Take Profit:</strong> Realize lucros parciais conforme sobe</p>
              <p>• <strong>Gerenciamento de risco:</strong> Nunca arrisque mais que 1-2% do capital total</p>
              <p>• <strong>Trailing Profit:</strong> Use para maximizar ganhos em tendências</p>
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
            <Zap className="h-6 w-6 text-orange-400" />
            Trading de Margem Isolada
            <Badge variant="destructive" className="text-xs">ALTO RISCO</Badge>
          </h2>
          <p className="text-slate-400 mt-1">Trade com alavancagem para amplificar lucros e perdas</p>
        </div>
        <TutorialModal />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulário de Ordem */}
        <div className="lg:col-span-2">
          <Card className="bg-slate-800/50 border-slate-700 border-orange-400/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-orange-400" />
                Nova Ordem Margem Isolada
                <Badge variant="destructive" className="text-xs">
                  <Flame className="h-3 w-3 mr-1" />
                  ALAVANCADA
                </Badge>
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
                      {TRADING_PAIRS.filter(pair => binanceService.supportsIsolatedMargin(pair.symbol)).map(pair => (
                        <SelectItem key={pair.symbol} value={pair.symbol}>
                          {pair.symbol} (máx {binanceService.getMaxLeverage(pair.symbol)}x)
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

              {/* Sistema de Empréstimo */}
              <div className="p-4 bg-slate-700/30 rounded-lg border border-slate-600">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4 text-blue-400" />
                    <Label className="font-medium">Sistema de Empréstimo</Label>
                  </div>
                  <Switch
                    checked={autoManageBorrow}
                    onCheckedChange={setAutoManageBorrow}
                  />
                </div>
                <div className="text-sm text-slate-300">
                  {autoManageBorrow ? (
                    <p className="text-green-400">🤖 <strong>Automático:</strong> Bot gerencia empréstimos automaticamente</p>
                  ) : (
                    <p className="text-blue-400">✋ <strong>Manual:</strong> Você já alavancou na Binance manualmente</p>
                  )}
                </div>
              </div>

              {/* Alavancagem */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Alavancagem: {leverageValue}x</Label>
                  <Badge 
                    variant={leverageValue <= 3 ? "default" : leverageValue <= 6 ? "secondary" : "destructive"}
                    className="text-xs"
                  >
                    {leverageValue <= 3 ? 'Conservador' : leverageValue <= 6 ? 'Moderado' : 'Agressivo'}
                  </Badge>
                </div>
                <Slider
                  value={leverage}
                  onValueChange={setLeverage}
                  max={maxLeverage}
                  min={1}
                  step={1}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-slate-400">
                  <span>1x (Sem alavancagem)</span>
                  <span>{maxLeverage}x (Máximo para {selectedPair})</span>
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
                  <Label>Direção</Label>
                  <div className="flex gap-2">
                    <Button
                      variant={orderSide === 'buy' ? 'default' : 'outline'}
                      onClick={() => setOrderSide('buy')}
                      className="flex-1 text-green-400 border-green-400"
                    >
                      <TrendingUp className="h-4 w-4 mr-1" />
                      Long
                    </Button>
                    <Button
                      variant={orderSide === 'sell' ? 'destructive' : 'outline'}
                      onClick={() => setOrderSide('sell')}
                      className="flex-1"
                    >
                      <TrendingDown className="h-4 w-4 mr-1" />
                      Short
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
                <Label>Quantidade {selectedPairInfo?.baseAsset}</Label>
                <Input
                  type="number"
                  step="0.000001"
                  placeholder="Digite a quantidade"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="bg-slate-700 border-slate-600"
                />
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Margem disponível: ${usdtBalance.toFixed(2)} USDT</span>
                  <span>Emprestado: ${borrowedAmount.toFixed(6)}</span>
                </div>
              </div>

              {/* Calculadora de Posição */}
              {quantity && parseFloat(quantity) > 0 && (
                <div className="p-4 bg-gradient-to-r from-orange-900/20 to-red-900/20 rounded-lg space-y-3">
                  <h4 className="font-medium text-orange-400 flex items-center gap-2">
                    <Calculator className="h-4 w-4" />
                    Calculadora de Posição
                  </h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Tamanho da posição:</span>
                        <span className="font-mono">${positionSize.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Margem necessária:</span>
                        <span className="font-mono">${requiredMargin.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Taxa estimada:</span>
                        <span className="font-mono">${estimatedFees.tradingFee.toFixed(2)}</span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Alavancagem:</span>
                        <span className="font-mono text-orange-400">{leverageValue}x</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Preço liquidação:</span>
                        <span className="font-mono text-red-400">${liquidationPrice.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Risco máximo:</span>
                        <span className="font-mono text-red-400">${requiredMargin.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                  
                  {liquidationPrice > 0 && (
                    <Alert className="bg-red-900/20 border-red-500/30">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription className="text-red-400">
                        <strong>Atenção:</strong> Sua posição será liquidada se o preço {orderSide === 'buy' ? 'cair' : 'subir'} para ${liquidationPrice.toFixed(2)} 
                        ({((Math.abs(liquidationPrice - currentPrice) / currentPrice) * 100).toFixed(1)}% de movimento)
                      </AlertDescription>
                    </Alert>
                  )}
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
                onClick={handleExecuteMarginOrder}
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
                    {orderSide === 'buy' ? 'Long' : 'Short'} {selectedPairInfo?.baseAsset} {leverageValue}x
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
                <Shield className="h-5 w-5 text-blue-400" />
                Conta Margem Isolada
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">USDT (Margem)</span>
                <span className="font-mono text-lg">${usdtBalance.toFixed(2)}</span>
              </div>
              {borrowedAmount > 0 && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Emprestado</span>
                  <span className="font-mono text-red-400">-${borrowedAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="border-t border-slate-600 pt-2">
                <div className="flex justify-between items-center">
                  <span className="text-slate-300">Margem Livre</span>
                  <span className="font-mono text-green-400">
                    ${(usdtBalance - borrowedAmount).toFixed(2)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700 border-orange-400/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-orange-400" />
                Informações de Risco
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {selectedPairInfo && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Alavancagem Máx:</span>
                    <Badge variant="destructive" className="text-xs">
                      {maxLeverage}x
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
                    <span className="text-slate-400">Empréstimo Automático:</span>
                    <Badge variant={autoManageBorrow ? "default" : "secondary"} className="text-xs">
                      {autoManageBorrow ? 'SIM' : 'NÃO'}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Categoria:</span>
                    <Badge variant="secondary" className="text-xs">
                      {selectedPairInfo.category.toUpperCase()}
                    </Badge>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {!apiKeys.connected && (
            <Alert className="bg-yellow-900/20 border-yellow-500/30">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="text-yellow-200">
                Configure sua API na aba "Configuração" para trading com margem.
              </AlertDescription>
            </Alert>
          )}

          {leverageValue > 5 && (
            <Alert className="bg-red-900/20 border-red-500/30">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="text-red-400">
                <strong>Alto Risco:</strong> Alavancagem {leverageValue}x pode resultar em perdas significativas. 
                Use apenas se for experiente.
              </AlertDescription>
            </Alert>
          )}
        </div>
      </div>
    </div>
  );
};