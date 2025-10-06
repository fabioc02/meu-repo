# 🏗️ **ARQUITETURA TÉCNICA - BINANCE TRADING BOT**

> **Documentação detalhada da arquitetura, componentes e fluxos de dados da plataforma de trading automatizado.**

---

## 🎯 **VISÃO GERAL DA ARQUITETURA**

### **📊 Diagrama de Alto Nível**
```
┌─────────────────────────────────────────────────────────────────┐
│                    🌐 FRONTEND (Next.js)                       │
├─────────────────────────────────────────────────────────────────┤
│  📱 Components    🎯 Pages    🗃️ Stores    🔧 Services         │
│  ├── Trading     ├── Home     ├── Zustand  ├── Binance        │
│  ├── UI          └── Config   └── Persist  ├── Validation     │
│  └── Charts                               └── Logger         │
└─────────────────────────────────────────────────────────────────┘
                                │
                    🌐 HTTP/WebSocket
                                │
┌─────────────────────────────────────────────────────────────────┐
│                     🔧 API LAYER (Next.js)                     │
├─────────────────────────────────────────────────────────────────┤
│  🚪 Routes        🛡️ Middleware    💾 Storage    🔐 Security   │
│  ├── /api/proxy  ├── CORS         ├── .env      ├── Crypto    │
│  ├── /api/config ├── Rate Limit   ├── localStorage ├── Validation │
│  └── /api/health └── Auth         └── Memory     └── Sanitize  │
└─────────────────────────────────────────────────────────────────┘
                                │
                         🌐 HTTPS/WSS
                                │
┌─────────────────────────────────────────────────────────────────┐
│                   🏦 EXTERNAL SERVICES                         │
├─────────────────────────────────────────────────────────────────┤
│  📈 Binance API   📊 Price Feeds   📋 Market Data             │
│  ├── Spot        ├── Real-time     ├── 24h Stats              │
│  ├── Margin      ├── Historical    ├── Order Book             │
│  └── Account     └── WebSocket     └── Trade History          │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🧩 **COMPONENTES PRINCIPAIS**

### **⚛️ Frontend Architecture (React/Next.js)**

#### **📱 Componentes por Categoria**
```typescript
src/components/
├── 📊 trading/                    # Componentes específicos de trading
│   ├── AutonomousBotPanel.tsx     # Bot de trading automatizado
│   ├── SpotTradingPanel.tsx       # Interface de trading spot
│   ├── MarginTradingPanel.tsx     # Interface de trading margem
│   ├── PortfolioOverview.tsx      # Dashboard do portfólio
│   ├── TechnicalIndicatorsPanel.tsx # Configuração de indicadores
│   ├── TradingHistory.tsx         # Histórico de trades
│   ├── ApiConfigurationPanel.tsx  # Configuração de chaves API
│   └── TutorialSystem.tsx         # Sistema de tutoriais
├── 🎨 ui/                         # Componentes UI reutilizáveis (shadcn)
│   ├── button.tsx                 # Botões estilizados
│   ├── card.tsx                   # Cards e containers
│   ├── dialog.tsx                 # Modais e dialogs
│   ├── tabs.tsx                   # Sistema de tabs
│   └── chart.tsx                  # Componentes de gráfico
└── 🔧 common/                     # Componentes compartilhados
    ├── Header.tsx                 # Cabeçalho da aplicação
    ├── Sidebar.tsx                # Navegação lateral
    └── LoadingSpinner.tsx         # Indicadores de loading
```

#### **🗃️ Estado Global (Zustand)**
```typescript
// src/stores/tradingStore.ts - Estrutura principal
interface TradingState {
  // 🔑 Configuração da API
  apiKeys: {
    apiKey: string;
    secretKey: string;
    testnet: boolean;
    connected: boolean;
  };
  
  // 📊 Dados de Mercado
  marketData: Record<string, MarketData>;
  isLiveMode: boolean;
  
  // 💹 Trading
  tradingPairs: TradingPair[];
  positions: Position[];
  tradeHistory: TradeHistory[];
  
  // 💰 Balanços
  spotBalance: Record<string, number>;
  marginBalance: Record<string, number>;
  borrowedBalance: Record<string, number>;
  
  // 🤖 Configuração do Bot
  botConfig: BotConfig;
  botRunning: boolean;
  analysisLog: string[];
  
  // 📈 Indicadores Técnicos
  technicalIndicators: Record<string, TechnicalIndicator[]>;
}
```

### **🔧 Backend Architecture (Next.js API)**

#### **🚪 API Routes Structure**
```typescript
src/app/api/
├── 🌐 proxy/route.ts              # Proxy para APIs externas
│   ├── POST /api/proxy            # Encaminha requisições para Binance
│   ├── Headers: CORS, Security    # Configurações de segurança
│   └── Rate Limiting              # Controle de taxa de requisições
├── ⚙️ config/route.ts             # Gerenciamento de configurações
│   ├── POST /api/config           # Salvar chaves API (criptografadas)
│   ├── GET /api/config            # Verificar status de configuração
│   ├── PUT /api/config            # Atualizar configurações
│   └── DELETE /api/config         # Remover chaves API
├── 🏥 health/route.ts             # Health check
│   └── GET /api/health            # Status da aplicação
└── 📝 logger/route.ts             # Sistema de logs
    ├── POST /api/logger           # Enviar logs do frontend
    └── GET /api/logger            # Recuperar logs (admin)
```

### **🏦 Services Layer**

#### **💱 Binance Service**
```typescript
// src/services/binanceService.ts
class BinanceService {
  // 🔐 Autenticação
  private apiKeys: BinanceApiKeys;
  private baseUrl: string;
  
  // 📊 Métodos de Mercado
  async getPrices(symbols: string[]): Promise<PriceData[]>;
  async get24hrTicker(symbol: string): Promise<TickerData>;
  
  // 💹 Métodos de Trading
  async createSpotOrder(params: SpotOrderParams): Promise<OrderResponse>;
  async createMarginOrder(params: MarginOrderParams): Promise<OrderResponse>;
  
  // 💰 Métodos de Conta
  async getAccountInfo(): Promise<AccountInfo>;
  async getMarginAccountInfo(): Promise<MarginAccountInfo>;
  
  // 🏦 Empréstimos (Margem)
  async borrowAsset(asset: string, amount: number): Promise<BorrowResponse>;
  async repayBorrow(asset: string, amount: number): Promise<RepayResponse>;
  
  // 🛡️ Validação
  async validateTradeBeforeExecution(params: TradeParams): Promise<ValidationResult>;
}
```

#### **🛡️ Trading Validation**
```typescript
// src/utils/tradingValidation.ts
export function validateTradeViability(
  tradeAmount: number,
  symbol: string,
  currentConfidence: number,
  minimumProfitValue: number,
  leverage: number,
  isMargin: boolean,
  minimumProfitEnabled: boolean
): TradeValidationResult {
  // 💰 Calcula custos completos do ciclo de trading
  const costs = calculateCompleteTradingCosts(tradeAmount, symbol, leverage, isMargin);
  
  // 📊 Determina se o trade é viável
  const isViable = currentConfidence >= requiredConfidence;
  
  // 📝 Gera logs educativos
  return { isViable, reason, costs, estimatedProfit };
}
```

---

## 🔄 **FLUXOS DE DADOS**

### **📊 Fluxo de Dados de Mercado**
```mermaid
graph TD
    A[🕐 Timer 10s] --> B[📡 Fetch Prices]
    B --> C{🔑 API Keys?}
    C -->|✅ Sim| D[🌐 Binance API]
    C -->|❌ Não| E[🎭 Mock Data]
    D --> F[📊 Update Store]
    E --> F
    F --> G[⚛️ React Re-render]
    G --> H[📈 Update Charts]
    G --> I[💰 Update Balances]
```

### **🤖 Fluxo do Bot Autônomo**
```mermaid
graph TD
    A[▶️ Start Bot] --> B[⚙️ Load Config]
    B --> C[🕐 Analysis Timer 30s]
    C --> D[📊 Get Market Data]
    D --> E[📈 Calculate Indicators]
    E --> F[🎯 Generate Signals]
    F --> G{🛡️ Validate Trade?}
    G -->|✅ Approved| H[💹 Execute Trade]
    G -->|❌ Rejected| I[📝 Log Rejection]
    H --> J[📋 Update Portfolio]
    I --> C
    J --> C
```

### **🔐 Fluxo de Configuração de API**
```mermaid
graph TD
    A[👤 User Input Keys] --> B[🔍 Validate Format]
    B --> C[🧪 Test Connection]
    C --> D{✅ Valid?}
    D -->|✅ Yes| E[🔐 Encrypt Keys]
    D -->|❌ No| F[❌ Show Error]
    E --> G[💾 Save to Server]
    G --> H[🚀 Enable Live Mode]
    H --> I[📊 Load Real Data]
```

### **💹 Fluxo de Execução de Trade**
```mermaid
graph TD
    A[📝 Trade Request] --> B[🛡️ Validate Input]
    B --> C[💰 Calculate Costs]
    C --> D[📊 Check Balance]
    D --> E{✅ Sufficient?}
    E -->|❌ No| F[❌ Reject Trade]
    E -->|✅ Yes| G[🧮 Validate Profitability]
    G --> H{💎 Profitable?}
    H -->|❌ No| I[⚠️ Log Rejection]
    H -->|✅ Yes| J[🌐 Send to Binance]
    J --> K[📋 Update Portfolio]
    K --> L[📝 Log Success]
```

---

## 🗄️ **GERENCIAMENTO DE ESTADO**

### **🗃️ Estado Global com Zustand**
```typescript
// Principais stores e suas responsabilidades
const tradingStore = create<TradingState>()(
  subscribeWithSelector(
    persist(
      immer((set, get) => ({
        // 🔄 Estado reativo com immer para imutabilidade
        // 💾 Persistência automática com localStorage
        // 🔔 Subscriptions para mudanças específicas
      })),
      {
        name: 'trading-store',
        partialize: (state) => ({
          // Só persiste dados importantes, não temporários
          apiKeys: state.apiKeys,
          botConfig: state.botConfig,
          positions: state.positions,
          // Não persiste: marketData, logs, estados temporários
        })
      }
    )
  )
);
```

### **📱 Estado Local dos Componentes**
```typescript
// Padrão para componentes com estado local
function TradingPanel() {
  // 🌐 Estado global (compartilhado)
  const { marketData, executeTradeAction } = useTradingStore();
  
  // 🏠 Estado local (específico do componente)
  const [amount, setAmount] = useState<string>('');
  const [selectedPair, setSelectedPair] = useState<string>('BTCUSDT');
  const [loading, setLoading] = useState<boolean>(false);
  
  // 🔄 Efeitos para sincronização
  useEffect(() => {
    // Lógica de side effects
  }, [dependency]);
}
```

---

## 🛡️ **ARQUITETURA DE SEGURANÇA**

### **🔐 Camadas de Segurança**
```
┌─────────────────────────────────────────────────┐
│               🛡️ FRONTEND SECURITY              │
├─────────────────────────────────────────────────┤
│ • Input Validation                              │
│ • XSS Protection                                │
│ • HTTPS Only                                    │
│ • No Sensitive Data in LocalStorage            │
└─────────────────────────────────────────────────┘
                        │
┌─────────────────────────────────────────────────┐
│                🔒 API SECURITY                  │
├─────────────────────────────────────────────────┤
│ • CORS Configuration                            │
│ • Rate Limiting                                 │
│ • Request Sanitization                          │
│ • Error Handling (no info leak)                │
└─────────────────────────────────────────────────┘
                        │
┌─────────────────────────────────────────────────┐
│              🗝️ DATA SECURITY                  │
├─────────────────────────────────────────────────┤
│ • AES-192 Encryption for API Keys              │
│ • No Keys in Frontend Code                     │
│ • Secure Server Storage                        │
│ • Audit Logs                                   │
└─────────────────────────────────────────────────┘
```

### **🔒 Criptografia de Chaves API**
```typescript
// Processo de criptografia/descriptografia
import CryptoJS from 'crypto-js';

class SecurityService {
  private static ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-key';
  
  static encryptApiKey(apiKey: string): string {
    return CryptoJS.AES.encrypt(apiKey, this.ENCRYPTION_KEY).toString();
  }
  
  static decryptApiKey(encryptedKey: string): string {
    const bytes = CryptoJS.AES.decrypt(encryptedKey, this.ENCRYPTION_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
  }
}
```

---

## 📊 **PERFORMANCE E OTIMIZAÇÃO**

### **⚡ Estratégias de Performance**

#### **🎯 React Optimizations**
```typescript
// Memoização de componentes caros
const TradingChart = memo(({ data, symbol }: Props) => {
  const chartData = useMemo(() => 
    processChartData(data), [data]
  );
  
  return <Chart data={chartData} />;
});

// Debouncing para inputs
const [searchTerm, setSearchTerm] = useState('');
const debouncedSearch = useDebounce(searchTerm, 300);

// Virtual scrolling para listas grandes
const VirtualizedTradeHistory = ({ trades }: Props) => {
  return (
    <FixedSizeList
      height={400}
      itemCount={trades.length}
      itemSize={50}
    >
      {TradeRow}
    </FixedSizeList>
  );
};
```

#### **🚀 Next.js Optimizations**
```typescript
// ISR para páginas estáticas
export async function getStaticProps() {
  return {
    props: { /* data */ },
    revalidate: 60 // Revalidate every minute
  };
}

// Code splitting automático
const LazyComponent = dynamic(() => import('./HeavyComponent'), {
  loading: () => <p>Loading...</p>,
  ssr: false
});

// Image optimization
import Image from 'next/image';
<Image
  src="/trading-chart.png"
  width={800}
  height={400}
  priority={true}
  alt="Trading Chart"
/>
```

#### **🗄️ Data Fetching Strategies**
```typescript
// SWR para cache inteligente de dados
const { data, error } = useSWR(
  `/api/market-data/${symbol}`,
  fetcher,
  {
    refreshInterval: 10000, // 10 segundos
    dedupingInterval: 5000, // 5 segundos
    errorRetryCount: 3
  }
);

// React Query para mutations
const mutation = useMutation({
  mutationFn: executeTrade,
  onSuccess: () => {
    queryClient.invalidateQueries(['portfolio']);
  },
  onError: (error) => {
    toast.error(`Trade failed: ${error.message}`);
  }
});
```

---

## 🔗 **INTEGRAÇÕES EXTERNAS**

### **🏦 Binance API Integration**
```typescript
// Estrutura da integração com Binance
interface BinanceIntegration {
  // 📊 Market Data Endpoints
  pricing: {
    spot: '/v3/ticker/price',
    margin: '/v1/margin/priceIndex',
    daily: '/v3/ticker/24hr'
  };
  
  // 💹 Trading Endpoints
  trading: {
    spotOrder: '/v3/order',
    marginOrder: '/v1/margin/order',
    cancelOrder: '/v3/order'
  };
  
  // 💰 Account Endpoints
  account: {
    info: '/v3/account',
    marginInfo: '/v1/margin/account',
    borrowHistory: '/v1/margin/loan'
  };
  
  // 🌊 WebSocket Streams
  websocket: {
    individual: 'wss://stream.binance.com:9443/ws/<symbol>@ticker',
    combined: 'wss://stream.binance.com:9443/stream'
  };
}
```

### **📈 Technical Analysis Integration**
```typescript
// Integração com TA-Lib para indicadores técnicos
import { RSI, MACD, BollingerBands, EMA, SMA } from 'talib-web';

class TechnicalAnalysisService {
  async calculateRSI(prices: number[], period: number = 14): Promise<number[]> {
    return await RSI(prices, period);
  }
  
  async calculateMACD(
    prices: number[],
    fastPeriod: number = 12,
    slowPeriod: number = 26,
    signalPeriod: number = 9
  ): Promise<MACDResult> {
    return await MACD(prices, fastPeriod, slowPeriod, signalPeriod);
  }
  
  async calculateBollingerBands(
    prices: number[],
    period: number = 20,
    stdDev: number = 2
  ): Promise<BollingerResult> {
    return await BollingerBands(prices, period, stdDev);
  }
}
```

---

## 🔄 **CI/CD e Deployment**

### **🚀 Pipeline de Deploy**
```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run test
      - run: npm run type-check
      - run: npm run lint
      
  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run build
      
  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to VPS
        run: |
          rsync -avz --delete ./dist/ user@server:/app/
          ssh user@server 'pm2 restart trading-bot'
```

### **📦 Docker Architecture**
```dockerfile
# Multi-stage build para otimização
FROM node:18-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

FROM node:18-alpine AS builder
WORKDIR /app
COPY . .
COPY --from=deps /app/node_modules ./node_modules
RUN npm run build

FROM node:18-alpine AS runner
WORKDIR /app
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=deps /app/node_modules ./node_modules
EXPOSE 3000
CMD ["npm", "start"]
```

---

## 📋 **MONITORAMENTO E LOGS**

### **📊 Sistema de Monitoramento**
```typescript
// src/lib/logger.ts
import winston from 'winston';

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    ...(process.env.NODE_ENV !== 'production' 
      ? [new winston.transports.Console()] 
      : []
    )
  ]
});

// Interceptador de erros para o frontend
window.onerror = (message, source, line, col, error) => {
  fetch('/api/logger', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      level: 'error',
      message,
      source,
      line,
      col,
      stack: error?.stack,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent
    })
  });
};
```

### **📈 Métricas de Performance**
```typescript
// Sistema de métricas customizado
class MetricsService {
  private static metrics = new Map();
  
  static trackTradeExecution(symbol: string, duration: number, success: boolean) {
    const key = `trade_${symbol}`;
    if (!this.metrics.has(key)) {
      this.metrics.set(key, { count: 0, avgDuration: 0, successRate: 0 });
    }
    
    const metric = this.metrics.get(key);
    metric.count++;
    metric.avgDuration = ((metric.avgDuration * (metric.count - 1)) + duration) / metric.count;
    metric.successRate = success 
      ? ((metric.successRate * (metric.count - 1)) + 100) / metric.count
      : (metric.successRate * (metric.count - 1)) / metric.count;
  }
}
```

---

## 🔮 **ARQUITETURA FUTURA (ROADMAP)**

### **🚀 Melhorias Planejadas**

#### **📱 Aplicativo Mobile (v2.0)**
```typescript
// Arquitetura React Native planejada
src/mobile/
├── components/          # Componentes específicos mobile
├── screens/            # Telas do app
├── navigation/         # Navegação entre telas
└── services/          # Serviços compartilhados com web
```

#### **🤖 IA e Machine Learning (v2.1)**
```python
# Serviço de ML separado (Python/TensorFlow)
ml-service/
├── models/             # Modelos treinados
├── training/          # Scripts de treinamento
├── api/               # API REST para predições
└── data/              # Dados históricos para treino
```

#### **🏗️ Microserviços (v3.0)**
```
┌─────────────┐   ┌─────────────┐   ┌─────────────┐
│   Web App   │   │ Mobile App  │   │   Admin     │
└─────────────┘   └─────────────┘   └─────────────┘
        │                 │                 │
┌─────────────────────────────────────────────────────┐
│              API Gateway (Kong/Nginx)              │
└─────────────────────────────────────────────────────┘
        │                 │                 │
┌─────────────┐   ┌─────────────┐   ┌─────────────┐
│   Trading   │   │   Market    │   │    User     │
│   Service   │   │   Service   │   │   Service   │
└─────────────┘   └─────────────┘   └─────────────┘
        │                 │                 │
┌─────────────────────────────────────────────────────┐
│          Message Queue (Redis/RabbitMQ)            │
└─────────────────────────────────────────────────────┘
```

---

**🎯 Esta documentação de arquitetura é um documento vivo que evolui com o projeto. Contribuições e sugestões são sempre bem-vindas!**

---

*Para questões específicas sobre a arquitetura, abra uma [GitHub Discussion](https://github.com/seu-usuario/binance-trading-bot/discussions).*