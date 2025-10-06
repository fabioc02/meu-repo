'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { 
  BookOpen, 
  Play, 
  CheckCircle, 
  Star, 
  Lightbulb,
  Shield,
  Target,
  TrendingUp,
  Zap,
  BarChart3,
  DollarSign,
  AlertTriangle,
  Info,
  Award,
  Users,
  Rocket,
  Brain
} from 'lucide-react';
import { useTradingStore } from '@/stores/tradingStore';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface Tutorial {
  id: string;
  title: string;
  description: string;
  level: 'iniciante' | 'intermediario' | 'avancado';
  duration: string;
  icon: React.ReactNode;
  color: string;
  lessons: Array<{
    title: string;
    content: string;
    tips?: string[];
    warnings?: string[];
  }>;
}

const tutorials: Tutorial[] = [
  {
    id: 'getting-started',
    title: 'Primeiros Passos',
    description: 'Aprenda o básico sobre trading de criptomoedas e como usar a plataforma',
    level: 'iniciante',
    duration: '15 min',
    icon: <Rocket className="h-5 w-5" />,
    color: 'text-green-400',
    lessons: [
      {
        title: 'O que é Trading de Criptomoedas?',
        content: 'Trading é a prática de comprar e vender criptomoedas para obter lucro. Você pode comprar quando acha que o preço vai subir (posição longa) ou vender quando acha que vai descer (posição curta).',
        tips: [
          'Comece sempre com valores pequenos',
          'Nunca invista mais do que pode perder',
          'Estude antes de investir'
        ],
        warnings: [
          'Criptomoedas são muito voláteis',
          'Podem haver perdas significativas'
        ]
      },
      {
        title: 'Configurando sua Conta',
        content: 'Para começar a operar, você precisa configurar suas chaves da API da Binance. Vá na aba "Configuração" e siga os passos para criar e configurar suas chaves.',
        tips: [
          'Use sempre a Testnet primeiro',
          'Configure apenas permissões de trading',
          'Nunca compartilhe suas chaves'
        ]
      },
      {
        title: 'Primeiro Trade',
        content: 'Comece com trading spot - é mais simples e seguro. Escolha um par como BTC/USDT, digite uma quantidade pequena e execute sua primeira compra.',
        tips: [
          'Comece com $10-20 para aprender',
          'Use ordens Market para execução rápida',
          'Defina sempre um stop loss'
        ]
      }
    ]
  },
  {
    id: 'technical-analysis',
    title: 'Análise Técnica',
    description: 'Entenda indicadores técnicos e como usá-los para tomar decisões',
    level: 'intermediario',
    duration: '25 min',
    icon: <BarChart3 className="h-5 w-5" />,
    color: 'text-blue-400',
    lessons: [
      {
        title: 'RSI - Índice de Força Relativa',
        content: 'O RSI mede se um ativo está sobrecomprado (>70) ou sobrevendido (<30). É um oscilador que varia de 0 a 100 e ajuda a identificar pontos de entrada e saída.',
        tips: [
          'RSI < 30: possível sinal de compra',
          'RSI > 70: possível sinal de venda',
          'Procure por divergências no RSI'
        ],
        warnings: [
          'RSI pode ficar em zona extrema por muito tempo',
          'Use junto com outros indicadores'
        ]
      },
      {
        title: 'MACD - Convergência e Divergência',
        content: 'O MACD mostra a relação entre duas médias móveis. Quando a linha MACD cruza acima da linha de sinal, pode indicar uma tendência de alta.',
        tips: [
          'Cruzamento MACD > Signal: possível alta',
          'Histograma mostra força da tendência',
          'Funciona melhor em timeframes maiores'
        ]
      },
      {
        title: 'Médias Móveis',
        content: 'Médias móveis suavizam o preço e mostram a direção da tendência. EMA reage mais rápido que SMA a mudanças de preço.',
        tips: [
          'Preço acima da média = tendência de alta',
          'Use combinações como EMA 20 e 50',
          'Golden Cross: EMA curta cruza acima da longa'
        ]
      }
    ]
  },
  {
    id: 'margin-trading',
    title: 'Trading com Margem',
    description: 'Aprenda sobre alavancagem e trading de margem isolada com segurança',
    level: 'avancado',
    duration: '30 min',
    icon: <Zap className="h-5 w-5" />,
    color: 'text-orange-400',
    lessons: [
      {
        title: 'O que é Margem Isolada?',
        content: 'Margem isolada permite usar alavancagem (empréstimo) para amplificar seus lucros e perdas. O risco fica isolado apenas na posição específica.',
        warnings: [
          'Alavancagem amplifica perdas também',
          'Risco de liquidação da posição',
          'Requer experiência em trading'
        ]
      },
      {
        title: 'Calculando Riscos',
        content: 'Antes de abrir uma posição alavancada, calcule o preço de liquidação e o valor máximo que pode perder. Use nossa calculadora integrada.',
        tips: [
          'Nunca arrisque mais que 1-2% do capital total',
          'Comece com alavancagem baixa (2-3x)',
          'Sempre defina stop loss'
        ]
      },
      {
        title: 'Gerenciamento de Posições',
        content: 'Monitore suas posições constantemente. Use trailing profit para maximizar ganhos e stop loss para limitar perdas.',
        tips: [
          'Realize lucros parciais conforme sobe',
          'Ajuste stop loss para o ponto de equilíbrio',
          'Não deixe emoções controlarem as decisões'
        ]
      }
    ]
  },
  {
    id: 'bot-automation',
    title: 'Bot Autônomo',
    description: 'Configure e use o bot de trading automatizado para operar 24/7',
    level: 'intermediario',
    duration: '20 min',
    icon: <Brain className="h-5 w-5" />,
    color: 'text-purple-400',
    lessons: [
      {
        title: 'Configuração do Bot',
        content: 'O bot pode operar automaticamente baseado em indicadores técnicos. Configure a porcentagem da conta, take profit, stop loss e indicadores.',
        tips: [
          'Comece com configurações conservadoras',
          'Teste sempre na Testnet primeiro',
          'Monitore o bot regularmente'
        ]
      },
      {
        title: 'Estratégias Pré-definidas',
        content: 'Use nossas estratégias pré-configuradas: Iniciante (5% conta, $5 lucro), Conservador (10% conta, $10 lucro), até Scalper (20% conta, lucro rápido).',
        tips: [
          'Cada estratégia tem perfil de risco diferente',
          'Adapte conforme sua experiência',
          'Combine com análise manual'
        ]
      },
      {
        title: 'Trailing Profit e Stop Loss',
        content: 'Trailing profit segue o preço quando sobe e vende se cair uma porcentagem. Stop loss protege contra perdas excessivas.',
        tips: [
          'Trailing profit maximiza ganhos em alta',
          'Stop loss é essencial para proteção',
          'Ajuste percentuais conforme volatilidade'
        ]
      }
    ]
  },
  {
    id: 'risk-management',
    title: 'Gerenciamento de Risco',
    description: 'Técnicas essenciais para proteger seu capital e maximizar lucros',
    level: 'intermediario',
    duration: '25 min',
    icon: <Shield className="h-5 w-5" />,
    color: 'text-red-400',
    lessons: [
      {
        title: 'Regra dos 1-2%',
        content: 'Nunca arrisque mais que 1-2% do seu capital total em uma única operação. Isso protege contra perdas catastróficas.',
        tips: [
          'Capital total $1000 = máximo $20 por trade',
          'Use stop loss para limitar perdas',
          'Seja disciplinado com esta regra'
        ]
      },
      {
        title: 'Diversificação',
        content: 'Não coloque todos os ovos na mesma cesta. Opere diferentes pares e estratégias para reduzir riscos.',
        tips: [
          'Opere diferentes criptomoedas',
          'Varie entre spot e margem',
          'Use diferentes timeframes'
        ]
      },
      {
        title: 'Psicologia do Trading',
        content: 'Controle suas emoções. Medo e ganância são os maiores inimigos do trader. Siga seu plano, não suas emoções.',
        tips: [
          'Defina regras claras antes de operar',
          'Aceite perdas como parte do processo',
          'Tome breaks após perdas consecutivas'
        ],
        warnings: [
          'Não persiga perdas com trades maiores',
          'Não deixe FOMO (medo de perder) guiar decisões'
        ]
      }
    ]
  },
  {
    id: 'advanced-strategies',
    title: 'Estratégias Avançadas',
    description: 'Técnicas sofisticadas para traders experientes',
    level: 'avancado',
    duration: '35 min',
    icon: <Target className="h-5 w-5" />,
    color: 'text-cyan-400',
    lessons: [
      {
        title: 'Scalping',
        content: 'Scalping é fazer muitos trades pequenos e rápidos, aproveitando pequenas variações de preço. Requer reflexos rápidos e disciplina.',
        tips: [
          'Use timeframes de 1-5 minutos',
          'Lucros pequenos mas consistentes',
          'Requer muito tempo e atenção'
        ],
        warnings: [
          'Taxas podem consumir lucros',
          'Estresse alto',
          'Não recomendado para iniciantes'
        ]
      },
      {
        title: 'Swing Trading',
        content: 'Swing trading captura movimentos de médio prazo (dias a semanas). Baseia-se em análise técnica e fundamental.',
        tips: [
          'Use timeframes de 4h a 1d',
          'Menos estressante que scalping',
          'Requer paciência'
        ]
      },
      {
        title: 'Arbitragem',
        content: 'Arbitragem explora diferenças de preço entre exchanges. Compra barato em uma exchange e vende caro em outra.',
        tips: [
          'Requer capital em múltiplas exchanges',
          'Lucros pequenos mas garantidos',
          'Cuidado com taxas de transferência'
        ]
      }
    ]
  }
];

export const TutorialSystem: React.FC = () => {
  const { showTutorial, setShowTutorial } = useTradingStore();
  const [selectedTutorial, setSelectedTutorial] = useState<Tutorial | null>(null);
  const [currentLesson, setCurrentLesson] = useState(0);
  const [completedTutorials, setCompletedTutorials] = useState<string[]>([]);

  const handleCompleteTutorial = (tutorialId: string) => {
    if (!completedTutorials.includes(tutorialId)) {
      setCompletedTutorials(prev => [...prev, tutorialId]);
    }
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'iniciante': return 'bg-green-500';
      case 'intermediario': return 'bg-yellow-500';
      case 'avancado': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getLevelText = (level: string) => {
    switch (level) {
      case 'iniciante': return 'Iniciante';
      case 'intermediario': return 'Intermediário';
      case 'avancado': return 'Avançado';
      default: return 'Iniciante';
    }
  };

  const TutorialModal = ({ tutorial }: { tutorial: Tutorial }) => {
    const [isOpen, setIsOpen] = useState(false);
    
    return (
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button 
            variant="outline" 
            size="sm" 
            className="w-full"
            onClick={() => {
              setSelectedTutorial(tutorial);
              setIsOpen(true);
            }}
          >
            <Play className="h-4 w-4 mr-2" />
            Iniciar Tutorial
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-4xl bg-slate-800 border-slate-700 text-white max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {tutorial.icon}
              {tutorial.title}
            </DialogTitle>
            <DialogDescription className="text-slate-300">
              {tutorial.description}
            </DialogDescription>
          </DialogHeader>
        
        <div className="space-y-4">
          {/* Progress */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-400">
              Lição {currentLesson + 1} de {tutorial.lessons.length}
            </span>
            <Progress 
              value={((currentLesson + 1) / tutorial.lessons.length) * 100} 
              className="flex-1" 
            />
          </div>

          {/* Current Lesson */}
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-white">
              {tutorial.lessons[currentLesson].title}
            </h3>
            
            <div className="text-slate-300 leading-relaxed">
              {tutorial.lessons[currentLesson].content}
            </div>

            {tutorial.lessons[currentLesson].tips && (
              <div className="bg-blue-900/20 border border-blue-500/30 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Lightbulb className="h-4 w-4 text-blue-400" />
                  <span className="font-medium text-blue-400">Dicas Importantes</span>
                </div>
                <ul className="space-y-1 text-sm text-blue-100">
                  {tutorial.lessons[currentLesson].tips!.map((tip, index) => (
                    <li key={index}>• {tip}</li>
                  ))}
                </ul>
              </div>
            )}

            {tutorial.lessons[currentLesson].warnings && (
              <div className="bg-red-900/20 border border-red-500/30 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="h-4 w-4 text-red-400" />
                  <span className="font-medium text-red-400">Atenção</span>
                </div>
                <ul className="space-y-1 text-sm text-red-100">
                  {tutorial.lessons[currentLesson].warnings!.map((warning, index) => (
                    <li key={index}>• {warning}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Navigation */}
          <div className="flex justify-between items-center pt-4 border-t border-slate-700">
            <Button
              variant="outline"
              onClick={() => setCurrentLesson(Math.max(0, currentLesson - 1))}
              disabled={currentLesson === 0}
            >
              Anterior
            </Button>
            
            <div className="text-sm text-slate-400">
              {tutorial.duration} • {getLevelText(tutorial.level)}
            </div>
            
            {currentLesson < tutorial.lessons.length - 1 ? (
              <Button
                onClick={() => setCurrentLesson(currentLesson + 1)}
                className="bg-blue-600 hover:bg-blue-700"
              >
                Próxima
              </Button>
            ) : (
              <Button
                onClick={() => {
                  handleCompleteTutorial(tutorial.id);
                  setCurrentLesson(0);
                  setIsOpen(false); // Fechar o tutorial apenas quando concluído
                }}
                className="bg-green-600 hover:bg-green-700"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Concluir
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
    );
  };

  if (!showTutorial) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="bg-slate-800 border-slate-700 w-full max-w-6xl max-h-[90vh] overflow-y-auto">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-2xl">
                <BookOpen className="h-6 w-6 text-blue-400" />
                Centro de Aprendizado
              </CardTitle>
              <CardDescription className="text-slate-300 mt-2">
                Aprenda trading de criptomoedas desde o básico até técnicas avançadas
              </CardDescription>
            </div>
            <Button variant="outline" onClick={() => setShowTutorial(false)}>
              Fechar
            </Button>
          </div>
        </CardHeader>
        
        <CardContent>
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <Card className="bg-slate-700/50 border-slate-600">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-yellow-400" />
                  <span className="font-medium">Tutoriais Completos</span>
                </div>
                <div className="mt-2">
                  <span className="text-2xl font-bold text-yellow-400">
                    {completedTutorials.length}
                  </span>
                  <span className="text-slate-400">/{tutorials.length}</span>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-700/50 border-slate-600">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-400" />
                  <span className="font-medium">Nível Atual</span>
                </div>
                <div className="mt-2">
                  <Badge variant="secondary">
                    {completedTutorials.length === 0 ? 'Iniciante' :
                     completedTutorials.length <= 2 ? 'Básico' :
                     completedTutorials.length <= 4 ? 'Intermediário' : 'Avançado'}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-700/50 border-slate-600">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2">
                  <Star className="h-5 w-5 text-purple-400" />
                  <span className="font-medium">Progresso</span>
                </div>
                <div className="mt-2">
                  <Progress value={(completedTutorials.length / tutorials.length) * 100} />
                  <span className="text-xs text-slate-400 mt-1">
                    {Math.round((completedTutorials.length / tutorials.length) * 100)}% completo
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-700/50 border-slate-600">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-green-400" />
                  <span className="font-medium">Próximo Objetivo</span>
                </div>
                <div className="mt-2">
                  <span className="text-sm text-green-400">
                    {completedTutorials.length === tutorials.length ? 
                      'Todos concluídos!' :
                      'Concluir mais tutoriais'
                    }
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="all" className="space-y-4">
            <TabsList className="grid w-full grid-cols-4 bg-slate-700/50">
              <TabsTrigger value="all">Todos</TabsTrigger>
              <TabsTrigger value="iniciante">Iniciante</TabsTrigger>
              <TabsTrigger value="intermediario">Intermediário</TabsTrigger>
              <TabsTrigger value="avancado">Avançado</TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {tutorials.map(tutorial => (
                  <Card key={tutorial.id} className="bg-slate-700/50 border-slate-600 hover:border-slate-500 transition-colors">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between mb-2">
                        <div className={`${tutorial.color} flex items-center gap-2`}>
                          {tutorial.icon}
                          <span className="font-medium">{tutorial.title}</span>
                        </div>
                        {completedTutorials.includes(tutorial.id) && (
                          <CheckCircle className="h-5 w-5 text-green-400" />
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={`${getLevelColor(tutorial.level)} text-white text-xs`}>
                          {getLevelText(tutorial.level)}
                        </Badge>
                        <span className="text-xs text-slate-400">{tutorial.duration}</span>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-sm text-slate-300">{tutorial.description}</p>
                      <div className="text-xs text-slate-400">
                        {tutorial.lessons.length} lições
                      </div>
                      <TutorialModal tutorial={tutorial} />
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            {['iniciante', 'intermediario', 'avancado'].map(level => (
              <TabsContent key={level} value={level} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {tutorials.filter(t => t.level === level).map(tutorial => (
                    <Card key={tutorial.id} className="bg-slate-700/50 border-slate-600 hover:border-slate-500 transition-colors">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between mb-2">
                          <div className={`${tutorial.color} flex items-center gap-2`}>
                            {tutorial.icon}
                            <span className="font-medium">{tutorial.title}</span>
                          </div>
                          {completedTutorials.includes(tutorial.id) && (
                            <CheckCircle className="h-5 w-5 text-green-400" />
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={`${getLevelColor(tutorial.level)} text-white text-xs`}>
                            {getLevelText(tutorial.level)}
                          </Badge>
                          <span className="text-xs text-slate-400">{tutorial.duration}</span>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <p className="text-sm text-slate-300">{tutorial.description}</p>
                        <div className="text-xs text-slate-400">
                          {tutorial.lessons.length} lições
                        </div>
                        <TutorialModal tutorial={tutorial} />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};