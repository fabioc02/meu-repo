'use client';

export interface TradingCosts {
  tradingFee: number;
  slippage: number;
  networkFee: number;
  borrowingFee?: number;
  totalBuyCosts: number;
  totalSellCosts: number;
  totalCycleCosts: number;
}

export interface TradeValidationResult {
  isViable: boolean;
  reason: string;
  costs: TradingCosts;
  requiredConfidence: number;
  minimumProfitNeeded: number;
  estimatedNetProfit: number;
}

/**
 * Calcula todos os custos de um ciclo completo de trading (compra + venda)
 * Considera taxas, slippage, empréstimos e spread para dar o custo real total
 */
export function calculateCompleteTradingCosts(
  tradeAmount: number,
  symbol: string,
  leverage: number = 1,
  isMargin: boolean = false
): TradingCosts {
  // Taxas realistas da Binance
  const tradingFeeRate = 0.001; // 0.1%
  const slippageRate = 0.0008; // 0.08%
  const spreadRate = 0.0005; // 0.05% (spread bid-ask)
  const networkFee = 0.50; // Taxa fixa de rede
  
  // Calcular custos de compra
  const buyTradingFee = tradeAmount * tradingFeeRate;
  const buySlippage = tradeAmount * slippageRate;
  const buySpread = tradeAmount * spreadRate;
  const totalBuyCosts = buyTradingFee + buySlippage + buySpread + networkFee;

  // Calcular custos de venda futura (geralmente maiores devido ao spread)
  const sellTradingFee = tradeAmount * (tradingFeeRate * 1.1); // Taxa ligeiramente maior na venda
  const sellSlippage = tradeAmount * (slippageRate * 1.2); // Slippage maior na venda
  const sellSpread = tradeAmount * (spreadRate * 1.3); // Spread maior na venda
  const totalSellCosts = sellTradingFee + sellSlippage + sellSpread + networkFee;

  // Taxa de empréstimo para margem
  let borrowingFee = 0;
  if (isMargin && leverage > 1) {
    const borrowedAmount = tradeAmount * (leverage - 1) / leverage;
    const annualBorrowRate = 0.0003; // 0.03% ao dia
    const estimatedHoldingHours = 4; // Estimativa de tempo médio de posição
    borrowingFee = borrowedAmount * annualBorrowRate * (estimatedHoldingHours / 24);
  }

  const totalCycleCosts = totalBuyCosts + totalSellCosts + borrowingFee;

  return {
    tradingFee: buyTradingFee + sellTradingFee,
    slippage: buySlippage + sellSlippage,
    networkFee: networkFee * 2, // Compra + venda
    borrowingFee,
    totalBuyCosts,
    totalSellCosts,
    totalCycleCosts
  };
}

/**
 * Valida se um trade é viável considerando ganho mínimo e todos os custos
 */
export function validateTradeViability(
  tradeAmount: number,
  symbol: string,
  currentConfidence: number,
  minimumProfitValue: number,
  leverage: number = 1,
  isMargin: boolean = false,
  minimumProfitEnabled: boolean = true
): TradeValidationResult {
  const costs = calculateCompleteTradingCosts(tradeAmount, symbol, leverage, isMargin);
  
  // Calcular ganho mínimo necessário em %
  const minimumProfitNeeded = minimumProfitEnabled ? minimumProfitValue : 0;
  const totalCostsPercent = (costs.totalCycleCosts / tradeAmount) * 100;
  
  // Adicionar margem de segurança (50% extra para garantir lucro)
  const requiredConfidence = totalCostsPercent + minimumProfitNeeded + (totalCostsPercent * 0.5);
  
  // Verificar se a confiança da análise é suficiente
  const isViable = currentConfidence >= requiredConfidence;
  
  // Calcular lucro líquido estimado
  const grossProfitPercent = Math.max(0, currentConfidence - totalCostsPercent);
  const estimatedNetProfit = (grossProfitPercent / 100) * tradeAmount;
  
  let reason = '';
  if (!isViable) {
    if (minimumProfitEnabled && currentConfidence < minimumProfitNeeded) {
      reason = `Confiança ${currentConfidence.toFixed(1)}% < Ganho mínimo ${minimumProfitNeeded}%`;
    } else {
      reason = `Confiança ${currentConfidence.toFixed(1)}% < Necessário ${requiredConfidence.toFixed(1)}% (custos: ${totalCostsPercent.toFixed(2)}% + ganho mínimo: ${minimumProfitNeeded}% + margem segurança)`;
    }
  } else {
    reason = `Trade aprovado: Confiança ${currentConfidence.toFixed(1)}% > Necessário ${requiredConfidence.toFixed(1)}%`;
  }

  return {
    isViable,
    reason,
    costs,
    requiredConfidence,
    minimumProfitNeeded,
    estimatedNetProfit
  };
}

/**
 * Gera log educativo detalhado sobre a decisão do trade
 */
export function generateTradeLog(
  symbol: string,
  side: 'buy' | 'sell',
  amount: number,
  validation: TradeValidationResult,
  executed: boolean = false
): string {
  const { costs, isViable, reason, estimatedNetProfit } = validation;
  
  const action = executed ? 'EXECUTOU' : (isViable ? 'APROVADO' : 'REJEITADO');
  const icon = executed ? '💰' : (isViable ? '✅' : '⚠️');
  
  let log = `${icon} Trade ${symbol} ${side.toUpperCase()} ${action}: $${amount.toFixed(2)}\n`;
  log += `📋 ${reason}\n`;
  log += `💸 Custos ciclo completo:\n`;
  log += `   • Compra: $${costs.totalBuyCosts.toFixed(2)} (taxa: $${(costs.tradingFee/2).toFixed(2)} + slip: $${(costs.slippage/2).toFixed(2)})\n`;
  log += `   • Venda: $${costs.totalSellCosts.toFixed(2)} (taxa: $${(costs.tradingFee/2).toFixed(2)} + slip: $${(costs.slippage/2).toFixed(2)})\n`;
  
  if (costs.borrowingFee && costs.borrowingFee > 0) {
    log += `   • Empréstimo: $${costs.borrowingFee.toFixed(2)}\n`;
  }
  
  log += `   • Total: $${costs.totalCycleCosts.toFixed(2)}\n`;
  
  if (executed || isViable) {
    log += `📊 Lucro líquido estimado: $${estimatedNetProfit.toFixed(2)}`;
  }
  
  return log;
}