'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  Activity,
  Target, 
  Info,
  Settings,
  HelpCircle,
  Zap,
  Eye,
  BookOpen,
  AlertTriangle
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, ReferenceLine, Tooltip as RechartsTooltip } from 'recharts';
import { useTradingStore, TRADING_PAIRS } from '@/stores/tradingStore';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface IndicatorData {
  time: string;
  fullTime: Date;
  timestamp: number;
  rsi: number;
  macd: number;
  signal: number;
  bb_upper: number;
  bb_lower: number;
  bb_middle: number;
  ema: number;
  sma: number;
  price: number;
}

export const TechnicalIndicatorsPanel: React.FC = () => {
  const {
    selectedPair,
    setSelectedPair,
    botConfig,
    updateBotConfig,
    marketData,
    technicalIndicators
  } = useTradingStore();

  const [indicatorData, setIndicatorData] = useState<IndicatorData[]>([]);
  const [activeIndicator, setActiveIndicator] = useState('rsi');
  const [showTutorial, setShowTutorial] = useState<string | null>(null);
  const [activeIndicators, setActiveIndicators] = useState<Record<string, boolean>>({
    rsi: true,
    macd: true,
    bollinger: true,
    sma: true
  });

  // Tutorial handling - sem timeout automático, só fecha quando usuário clicar
  const handleShowTutorial = (tutorial: string) => {
    setShowTutorial(tutorial);
  };

  const handleCloseTutorial = () => {
    setShowTutorial(null);
  };

  // Generate chart data with business hours only (1h-23h)
  const generateChartData = () => {
    const data = [];
    
    for (let i = 22; i >= 0; i--) {
      const hour = 23 - i;
      const time = new Date();
      time.setHours(hour, Math.floor(Math.random() * 60), 0, 0);
      
      data.push({
        time: time.toLocaleTimeString('pt-BR', { 
          hour: '2-digit', 
          minute: '2-digit'
        }),
        fullTime: time,
        timestamp: time.getTime(),
        rsi: Math.max(10, Math.min(90, 50 + Math.sin(i * 0.5) * 20 + (Math.random() - 0.5) * 10)),
        macd: Math.sin(i * 0.3) * 5 + (Math.random() - 0.5) * 2,
        signal: Math.sin(i * 0.3 - 0.2) * 5 + (Math.random() - 0.5) * 1,
        bb_upper: 45000 + Math.sin(i * 0.2) * 2000,
        bb_middle: 43000 + Math.sin(i * 0.2) * 1500,
        bb_lower: 41000 + Math.sin(i * 0.2) * 1000,
        ema: 43000 + Math.sin(i * 0.25) * 1000 + (Math.random() - 0.5) * 500,
        sma: 43000 + Math.sin(i * 0.25) * 1000 + (Math.random() - 0.5) * 500,
        price: 43000 + Math.sin(i * 0.2) * 1500 + (Math.random() - 0.5) * 800
      });
    }
    
    return data;
  };

  // Simulação de dados de indicadores técnicos (não atualiza mais a cada 5 segundos)
  useEffect(() => {
    const data = generateChartData();
    setIndicatorData(data);
    
    // Atualizar apenas a cada 30 segundos
    const interval = setInterval(() => {
      const newData = generateChartData();
      setIndicatorData(newData);
    }, 30000);

    return () => clearInterval(interval);
  }, [selectedPair]);

  const currentRSI = indicatorData.length > 0 ? indicatorData[indicatorData.length - 1].rsi : 50;
  const currentMACD = indicatorData.length > 0 ? indicatorData[indicatorData.length - 1].macd : 0;
  const currentSignal = indicatorData.length > 0 ? indicatorData[indicatorData.length - 1].signal : 0;

  const getRSISignal = (rsi: number) => {
    if (rsi < botConfig.rsiOversold) return { signal: 'buy', strength: 'strong', color: 'text-green-400' };
    if (rsi > botConfig.rsiOverbought) return { signal: 'sell', strength: 'strong', color: 'text-red-400' };
    if (rsi < 40) return { signal: 'buy', strength: 'weak', color: 'text-green-300' };
    if (rsi > 60) return { signal: 'sell', strength: 'weak', color: 'text-red-300' };
    return { signal: 'neutral', strength: 'none', color: 'text-slate-400' };
  };

  const getMACDSignal = (macd: number, signal: number) => {
    const diff = macd - signal;
    if (diff > 0.5) return { signal: 'buy', strength: 'strong', color: 'text-green-400' };
    if (diff < -0.5) return { signal: 'sell', strength: 'strong', color: 'text-red-400' };
    if (diff > 0) return { signal: 'buy', strength: 'weak', color: 'text-green-300' };
    if (diff < 0) return { signal: 'sell', strength: 'weak', color: 'text-red-300' };
    return { signal: 'neutral', strength: 'none', color: 'text-slate-400' };
  };

  const rsiSignal = getRSISignal(currentRSI);
  const macdSignal = getMACDSignal(currentMACD, currentSignal);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-800 border border-slate-700 p-3 rounded-lg shadow-lg">
          <p className="text-slate-300">
            {data.fullTime ? data.fullTime.toLocaleTimeString('pt-BR', { 
              hour: '2-digit', 
              minute: '2-digit' 
            }) : label}
          </p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className={`font-medium ${
              entry.name === 'rsi' && entry.value > 70 ? 'text-red-400' :
              entry.name === 'rsi' && entry.value < 30 ? 'text-green-400' :
              entry.name === 'macd' && entry.value > 0 ? 'text-green-400' :
              entry.name === 'macd' && entry.value < 0 ? 'text-red-400' :
              entry.name === 'price' ? 'text-yellow-400' :
              'text-slate-300'
            }`}>
              {entry.name}: {typeof entry.value === 'number' ? entry.value.toFixed(2) : entry.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  // Função para mostrar tutorial das configurações dos sliders
  const getSliderTutorial = (indicator: string, param: string, value: number) => {
    const tutorials = {
      rsi: {
        period: value < 10 ? "Período muito baixo = mais sensível, mais sinais falsos" :
                value > 20 ? "Período alto = menos sensível, sinais mais confiáveis" :
                "Período padrão = equilibrio entre sensibilidade e confiabilidade",
        overbought: value < 70 ? "Nível mais baixo = sinais de venda mais frequentes" :
                   value > 80 ? "Nível mais alto = sinais de venda mais raros mas confiáveis" :
                   "Nível padrão = equilibrio clássico",
        oversold: value < 25 ? "Nível mais baixo = sinais de compra mais raros" :
                 value > 35 ? "Nível mais alto = sinais de compra mais frequentes" :
                 "Nível padrão = equilibrio clássico"
      },
      macd: {
        fast: value < 10 ? "EMA rápida demais = muito sensível" :
              value > 15 ? "EMA lenta demais = sinais atrasados" :
              "Período padrão recomendado",
        slow: value < 25 ? "EMA muito rápida = sinais menos suaves" :
              value > 30 ? "EMA muito lenta = sinais muito atrasados" :
              "Período padrão recomendado",
        signal: value < 8 ? "Linha de sinal muito sensível" :
               value > 12 ? "Linha de sinal muito lenta" :
               "Período padrão recomendado"
      }
    };

    const indicatorTutorials = tutorials[indicator as keyof typeof tutorials];
    if (!indicatorTutorials || typeof indicatorTutorials !== 'object') return "";
    
    return (indicatorTutorials as Record<string, string>)[param] || "";
  };

  const TutorialModal = ({ indicator }: { indicator: string }) => {
    const tutorials = {
      rsi: {
        title: 'RSI - Índice de Força Relativa',
        icon: <Activity className="h-5 w-5 text-purple-400" />,
        content: {
          what: 'O RSI mede se um ativo está sobrecomprado ou sobrevendido, variando de 0 a 100.',
          how: 'Compara ganhos recentes com perdas recentes em um período (normalmente 14 dias).',
          signals: [
            'RSI < 30: Possível sinal de COMPRA (sobrevendido)',
            'RSI > 70: Possível sinal de VENDA (sobrecomprado)',
            'RSI 50: Zona neutra',
            'Divergências: Preço sobe mas RSI desce (bearish) ou vice-versa'
          ],
          tips: [
            'Em mercados em alta, RSI pode ficar acima de 70 por muito tempo',
            'Em mercados em baixa, RSI pode ficar abaixo de 30 por muito tempo',
            'Use junto com outros indicadores para confirmar sinais',
            'Ajuste os períodos conforme o timeframe que você opera'
          ],
          limitations: [
            'Pode dar muitos sinais falsos em mercados laterais',
            'Não funciona bem sozinho em tendências muito fortes',
            'Configuração padrão pode não funcionar para todos os ativos'
          ]
        }
      },
      macd: {
        title: 'MACD - Convergência e Divergência de Médias Móveis',
        icon: <TrendingUp className="h-5 w-5 text-blue-400" />,
        content: {
          what: 'O MACD mostra a relação entre duas médias móveis exponenciais, revelando mudanças de tendência.',
          how: 'MACD = EMA(12) - EMA(26). Uma linha de sinal (EMA de 9 períodos) é plotada sobre o MACD.',
          signals: [
            'MACD cruza acima da linha de sinal: Sinal de COMPRA',
            'MACD cruza abaixo da linha de sinal: Sinal de VENDA',
            'MACD cruza acima de zero: Tendência bullish',
            'MACD cruza abaixo de zero: Tendência bearish'
          ],
          tips: [
            'Funciona melhor em mercados com tendência',
            'Histograma MACD mostra força da tendência',
            'Divergências são sinais importantes de reversão',
            'Use timeframes maiores para sinais mais confiáveis'
          ],
          limitations: [
            'Pode ser lento para detectar reversões rápidas',
            'Gera muitos sinais falsos em mercados laterais',
            'É um indicador atrasado (usa dados passados)'
          ]
        }
      },
      bollinger: {
        title: 'Bandas de Bollinger',
        icon: <BarChart3 className="h-5 w-5 text-green-400" />,
        content: {
          what: 'As Bandas de Bollinger mostram volatilidade e possíveis níveis de suporte/resistência dinâmicos.',
          how: 'Banda superior = SMA + (2 × Desvio Padrão), Banda inferior = SMA - (2 × Desvio Padrão)',
          signals: [
            'Preço toca banda superior: Possível sobrecompra',
            'Preço toca banda inferior: Possível sobrevenda',
            'Bandas se estreitam: Baixa volatilidade, possível breakout',
            'Bandas se alargam: Alta volatilidade, tendência forte'
          ],
          tips: [
            'Use junto com outros indicadores para confirmação',
            'Em tendências fortes, preço pode "caminhar" na banda',
            'Squeeze (bandas estreitas) indica grande movimento próximo',
            'Ajuste o período e desvio padrão conforme necessário'
          ],
          limitations: [
            'Não indica direção, apenas volatilidade',
            'Pode dar sinais falsos em tendências muito fortes',
            'Configuração padrão pode não servir para todos os mercados'
          ]
        }
      },
      ma: {
        title: 'Médias Móveis (SMA e EMA)',
        icon: <Target className="h-5 w-5 text-yellow-400" />,
        content: {
          what: 'Médias móveis suavizam dados de preços para identificar tendências e suporte/resistência.',
          how: 'SMA = média simples dos preços. EMA = média exponencial (dá mais peso aos preços recentes).',
          signals: [
            'Preço acima da média: Tendência de alta',
            'Preço abaixo da média: Tendência de baixa',
            'EMA rápida cruza acima da EMA lenta: Golden Cross (alta)',
            'EMA rápida cruza abaixo da EMA lenta: Death Cross (baixa)'
          ],
          tips: [
            'EMA reage mais rápido que SMA a mudanças de preço',
            'Use múltiplas médias para confirmar tendências',
            'Médias servem como suporte/resistência dinâmicos',
            'Períodos menores = mais sinais, períodos maiores = menos ruído'
          ],
          limitations: [
            'São indicadores atrasados',
            'Podem dar muitos sinais falsos em mercados laterais',
            'Não funcionam bem em mercados muito voláteis'
          ]
        }
      }
    };

    const tutorial = tutorials[indicator as keyof typeof tutorials];

    return (
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="ghost" size="sm" className="gap-2 text-blue-400 hover:text-blue-300">
            <HelpCircle className="h-4 w-4" />
            Tutorial
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-3xl bg-slate-800 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {tutorial.icon}
              {tutorial.title}
            </DialogTitle>
            <DialogDescription className="text-slate-300">
              Tutorial completo sobre como usar este indicador
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 max-h-96 overflow-y-auto">
            <div className="space-y-3">
              <h3 className="font-semibold text-blue-400">O que é?</h3>
              <p className="text-sm text-slate-300">{tutorial.content.what}</p>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-green-400">Como Funciona</h3>
              <p className="text-sm text-slate-300">{tutorial.content.how}</p>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-purple-400">Sinais de Trading</h3>
              <ul className="text-sm text-slate-300 space-y-1">
                {tutorial.content.signals.map((signal, index) => (
                  <li key={index}>• {signal}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-yellow-400">💡 Dicas Práticas</h3>
              <ul className="text-sm text-slate-300 space-y-1">
                {tutorial.content.tips.map((tip, index) => (
                  <li key={index}>• {tip}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-red-400">⚠️ Limitações</h3>
              <ul className="text-sm text-red-200 space-y-1">
                {tutorial.content.limitations.map((limitation, index) => (
                  <li key={index}>• {limitation}</li>
                ))}
              </ul>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-purple-400" />
            Indicadores Técnicos
          </h2>
          <p className="text-slate-400 mt-1">Análise técnica avançada para tomada de decisões</p>
        </div>
      </div>

      {/* Seleção de Indicadores Ativos */}
      <Card className="bg-slate-800/50 border-slate-700">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-blue-400" />
              Indicadores Ativos
            </CardTitle>
            <Badge variant="secondary" className="text-xs">
              {Object.values(activeIndicators).filter(Boolean).length} de 4 ativos
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(activeIndicators).map(([indicator, active]) => (
            <div key={indicator} className="flex items-center space-x-2">
              <input
                type="checkbox"
                id={indicator}
                checked={active}
                onChange={(e) => {
                  setActiveIndicators(prev => ({
                    ...prev,
                    [indicator]: e.target.checked
                  }));
                  // Atualizar configuração do bot também
                  if (indicator === 'rsi') updateBotConfig({ useRSI: e.target.checked });
                  if (indicator === 'macd') updateBotConfig({ useMACD: e.target.checked });
                  if (indicator === 'bollinger') updateBotConfig({ useBollinger: e.target.checked });
                  if (indicator === 'sma') updateBotConfig({ useSMA: e.target.checked });
                }}
                className="w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500"
              />
              <label htmlFor={indicator} className="text-sm text-slate-300 capitalize cursor-pointer">
                {indicator === 'rsi' ? 'RSI' : 
                 indicator === 'macd' ? 'MACD' : 
                 indicator === 'bollinger' ? 'Bollinger Bands' : 
                 'Médias Móveis'}
              </label>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-purple-400" />
                <span className="font-medium">RSI</span>
              </div>
              <Badge variant={rsiSignal.signal === 'buy' ? 'default' : rsiSignal.signal === 'sell' ? 'destructive' : 'secondary'}>
                {rsiSignal.signal.toUpperCase()}
              </Badge>
            </div>
            <div className="mt-2">
              <div className="flex items-center gap-2">
                <span className={`text-2xl font-bold ${rsiSignal.color}`}>{currentRSI.toFixed(1)}</span>
                <Progress value={currentRSI} className="flex-1" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-blue-400" />
                <span className="font-medium">MACD</span>
              </div>
              <Badge variant={macdSignal.signal === 'buy' ? 'default' : macdSignal.signal === 'sell' ? 'destructive' : 'secondary'}>
                {macdSignal.signal.toUpperCase()}
              </Badge>
            </div>
            <div className="mt-2">
              <div className="flex items-center gap-2">
                <span className={`text-lg font-bold ${macdSignal.color}`}>
                  {currentMACD.toFixed(3)}
                </span>
                <span className="text-sm text-slate-400">
                  Signal: {currentSignal.toFixed(3)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-green-400" />
              <span className="font-medium">Consenso Geral</span>
            </div>
            <div className="mt-2">
              <div className="flex items-center gap-2">
                {rsiSignal.signal === macdSignal.signal && rsiSignal.signal !== 'neutral' ? (
                  <Badge variant={rsiSignal.signal === 'buy' ? 'default' : 'destructive'} className="text-xs">
                    <Zap className="h-3 w-3 mr-1" />
                    {rsiSignal.signal.toUpperCase()} FORTE
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="text-xs">
                    SINAIS MISTOS
                  </Badge>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeIndicator} onValueChange={setActiveIndicator} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4 bg-slate-800/50">
          <TabsTrigger value="rsi" disabled={!activeIndicators.rsi}>RSI</TabsTrigger>
          <TabsTrigger value="macd" disabled={!activeIndicators.macd}>MACD</TabsTrigger>
          <TabsTrigger value="bollinger" disabled={!activeIndicators.bollinger}>Bollinger</TabsTrigger>
          <TabsTrigger value="ma" disabled={!activeIndicators.sma}>Médias Móveis</TabsTrigger>
        </TabsList>

        <TabsContent value="rsi" className="space-y-4">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-purple-400" />
                  RSI - Índice de Força Relativa
                </CardTitle>
                <TutorialModal indicator="rsi" />
              </div>
              <CardDescription>
                Identifica condições de sobrecompra e sobrevenda
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={indicatorData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis 
                      dataKey="time" 
                      stroke="#9CA3AF" 
                      tick={false}
                      axisLine={false}
                    />
                    <YAxis domain={[0, 100]} stroke="#9CA3AF" />
                    <RechartsTooltip content={<CustomTooltip />} />
                    <ReferenceLine y={botConfig.rsiOverbought} stroke="#ef4444" strokeDasharray="5 5" />
                    <ReferenceLine y={botConfig.rsiOversold} stroke="#22c55e" strokeDasharray="5 5" />
                    <ReferenceLine y={50} stroke="#6b7280" />
                    <Line type="monotone" dataKey="rsi" stroke="#a855f7" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Período RSI: {botConfig.rsiPeriod}</Label>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="h-4 w-4 text-slate-400" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{getSliderTutorial('rsi', 'period', botConfig.rsiPeriod)}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <Slider
                    value={[botConfig.rsiPeriod]}
                    onValueChange={(value) => updateBotConfig({ rsiPeriod: value[0] })}
                    max={50}
                    min={5}
                    step={1}
                    className="w-full"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Sobrecomprado: {botConfig.rsiOverbought}</Label>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="h-4 w-4 text-slate-400" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{getSliderTutorial('rsi', 'overbought', botConfig.rsiOverbought)}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <Slider
                    value={[botConfig.rsiOverbought]}
                    onValueChange={(value) => updateBotConfig({ rsiOverbought: value[0] })}
                    max={90}
                    min={60}
                    step={5}
                    className="w-full"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Sobrevendido: {botConfig.rsiOversold}</Label>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="h-4 w-4 text-slate-400" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{getSliderTutorial('rsi', 'oversold', botConfig.rsiOversold)}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <Slider
                    value={[botConfig.rsiOversold]}
                    onValueChange={(value) => updateBotConfig({ rsiOversold: value[0] })}
                    max={40}
                    min={10}
                    step={5}
                    className="w-full"
                  />
                </div>
              </div>

              <Alert className={rsiSignal.signal === 'neutral' ? 
                "bg-slate-700/50 border-slate-600" : 
                rsiSignal.signal === 'buy' ? "bg-green-900/20 border-green-500/30" : 
                "bg-red-900/20 border-red-500/30"
              }>
                <Info className="h-4 w-4" />
                <AlertDescription className={rsiSignal.color}>
                  <strong>RSI {currentRSI.toFixed(1)}:</strong> {
                    rsiSignal.signal === 'buy' ? 'Possível oportunidade de compra' :
                    rsiSignal.signal === 'sell' ? 'Possível oportunidade de venda' :
                    'Condição neutra - aguarde sinais mais claros'
                  } ({rsiSignal.strength} strength)
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="macd" className="space-y-4">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-blue-400" />
                  MACD - Convergência e Divergência de Médias
                </CardTitle>
                <TutorialModal indicator="macd" />
              </div>
              <CardDescription>
                Detecta mudanças de tendência através de médias móveis
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={indicatorData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis 
                      dataKey="time" 
                      stroke="#9CA3AF" 
                      tick={false}
                      axisLine={false}
                    />
                    <YAxis stroke="#9CA3AF" />
                    <RechartsTooltip content={<CustomTooltip />} />
                    <ReferenceLine y={0} stroke="#6b7280" />
                    <Line type="monotone" dataKey="macd" stroke="#3b82f6" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="signal" stroke="#f59e0b" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>EMA Rápida: {botConfig.macdFast}</Label>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="h-4 w-4 text-slate-400" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{getSliderTutorial('macd', 'fast', botConfig.macdFast)}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <Slider
                    value={[botConfig.macdFast]}
                    onValueChange={(value) => updateBotConfig({ macdFast: value[0] })}
                    max={20}
                    min={5}
                    step={1}
                    className="w-full"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>EMA Lenta: {botConfig.macdSlow}</Label>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="h-4 w-4 text-slate-400" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{getSliderTutorial('macd', 'slow', botConfig.macdSlow)}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <Slider
                    value={[botConfig.macdSlow]}
                    onValueChange={(value) => updateBotConfig({ macdSlow: value[0] })}
                    max={50}
                    min={15}
                    step={1}
                    className="w-full"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Sinal: {botConfig.macdSignal}</Label>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="h-4 w-4 text-slate-400" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{getSliderTutorial('macd', 'signal', botConfig.macdSignal)}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <Slider
                    value={[botConfig.macdSignal]}
                    onValueChange={(value) => updateBotConfig({ macdSignal: value[0] })}
                    max={20}
                    min={5}
                    step={1}
                    className="w-full"
                  />
                </div>
              </div>

              <Alert className={macdSignal.signal === 'neutral' ? 
                "bg-slate-700/50 border-slate-600" : 
                macdSignal.signal === 'buy' ? "bg-green-900/20 border-green-500/30" : 
                "bg-red-900/20 border-red-500/30"
              }>
                <Info className="h-4 w-4" />
                <AlertDescription className={macdSignal.color}>
                  <strong>MACD {currentMACD.toFixed(3)}:</strong> {
                    macdSignal.signal === 'buy' ? 'MACD acima da linha de sinal - tendência de alta' :
                    macdSignal.signal === 'sell' ? 'MACD abaixo da linha de sinal - tendência de baixa' :
                    'MACD próximo da linha de sinal - aguarde confirmação'
                  } ({macdSignal.strength} strength)
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="bollinger" className="space-y-4">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-green-400" />
                  Bandas de Bollinger
                </CardTitle>
                <TutorialModal indicator="bollinger" />
              </div>
              <CardDescription>
                Mede volatilidade e identifica níveis de suporte/resistência
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={indicatorData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis 
                      dataKey="time" 
                      stroke="#9CA3AF" 
                      tick={false}
                      axisLine={false}
                    />
                    <YAxis stroke="#9CA3AF" />
                    <RechartsTooltip content={<CustomTooltip />} />
                    <Line type="monotone" dataKey="bb_upper" stroke="#ef4444" strokeWidth={1} dot={false} strokeDasharray="2 2" />
                    <Line type="monotone" dataKey="bb_middle" stroke="#6b7280" strokeWidth={1} dot={false} />
                    <Line type="monotone" dataKey="bb_lower" stroke="#22c55e" strokeWidth={1} dot={false} strokeDasharray="2 2" />
                    <Line type="monotone" dataKey="price" stroke="#f59e0b" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Período: {botConfig.bollingerPeriod}</Label>
                  <Slider
                    value={[botConfig.bollingerPeriod]}
                    onValueChange={(value) => updateBotConfig({ bollingerPeriod: value[0] })}
                    max={50}
                    min={10}
                    step={1}
                    className="w-full"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Desvio Padrão: {botConfig.bollingerStdDev}</Label>
                  <Slider
                    value={[botConfig.bollingerStdDev]}
                    onValueChange={(value) => updateBotConfig({ bollingerStdDev: value[0] })}
                    max={3}
                    min={1}
                    step={0.1}
                    className="w-full"
                  />
                </div>
              </div>

              <Alert className="bg-blue-900/20 border-blue-500/30">
                <Info className="h-4 w-4" />
                <AlertDescription className="text-blue-400">
                  <strong>Interpretação:</strong> Quando o preço toca as bandas superiores, pode indicar sobrecompra. 
                  Quando toca as bandas inferiores, pode indicar sobrevenda. Bandas estreitas indicam baixa volatilidade 
                  e possível breakout próximo.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ma" className="space-y-4">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-yellow-400" />
                  Médias Móveis (EMA/SMA)
                </CardTitle>
                <TutorialModal indicator="ma" />
              </div>
              <CardDescription>
                Identifica tendências e níveis de suporte/resistência
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={indicatorData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis 
                      dataKey="time" 
                      stroke="#9CA3AF" 
                      tick={false}
                      axisLine={false}
                    />
                    <YAxis stroke="#9CA3AF" />
                    <RechartsTooltip content={<CustomTooltip />} />
                    <Line type="monotone" dataKey="price" stroke="#f59e0b" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="ema" stroke="#3b82f6" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="sma" stroke="#ef4444" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Período EMA: {botConfig.emaPeriod}</Label>
                  <Slider
                    value={[botConfig.emaPeriod]}
                    onValueChange={(value) => updateBotConfig({ emaPeriod: value[0] })}
                    max={100}
                    min={5}
                    step={1}
                    className="w-full"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Período SMA: {botConfig.smaPeriod}</Label>
                  <Slider
                    value={[botConfig.smaPeriod]}
                    onValueChange={(value) => updateBotConfig({ smaPeriod: value[0] })}
                    max={200}
                    min={5}
                    step={1}
                    className="w-full"
                  />
                </div>
              </div>

              <Alert className="bg-yellow-900/20 border-yellow-500/30">
                <Info className="h-4 w-4" />
                <AlertDescription className="text-yellow-400">
                  <strong>Tendência Atual:</strong> {
                    indicatorData.length > 0 ? (
                      indicatorData[indicatorData.length - 1].price > indicatorData[indicatorData.length - 1].ema ?
                        'Preço acima da EMA - tendência de ALTA' :
                        'Preço abaixo da EMA - tendência de BAIXA'
                    ) : 'Carregando dados...'
                  }
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {!Object.values(activeIndicators).some(Boolean) && (
        <Alert className="bg-orange-900/20 border-orange-500/30">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="text-orange-400">
            Nenhum indicador técnico está ativo. Marque pelo menos um indicador acima para análise.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};