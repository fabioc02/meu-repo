# 🤖 **PLATAFORMA DE TRADING BOT PROFISSIONAL PARA BINANCE**

[![Next.js](https://img.shields.io/badge/Next.js-15.3.4-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8.3-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4.1-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)
[![Zustand](https://img.shields.io/badge/Zustand-5.0.8-orange)](https://github.com/pmndrs/zustand)

> **Uma plataforma completa e profissional de trading automatizado para a Binance, com interface moderna, múltiplas estratégias de trading, análise técnica avançada e sistema de proteção contra prejuízo.**

---

## 🌟 **CARACTERÍSTICAS PRINCIPAIS**

### 🤖 **Bot de Trading Inteligente**
- **Trading Automatizado**: Bot operando 24/7 com análise contínua de mercado
- **Múltiplos Modos**: Suporte a **Spot** e **Margem Isolada** com leverage inteligente
- **18 Pares de Trading**: BTC, ETH, BNB e altcoins com leverage otimizada
- **Sistema Anti-Prejuízo**: Validação completa de custos antes de executar trades
- **Estratégias Pré-definidas**: 5 perfis (Iniciante, Conservador, Equilibrado, Agressivo, Scalper)

### 📊 **Análise Técnica Avançada**
- **4 Indicadores Principais**: RSI, MACD, Bollinger Bands, Médias Móveis (EMA/SMA)
- **Configuração Personalizada**: Sliders para ajustar parâmetros de cada indicador
- **Tutoriais Integrados**: Explicações detalhadas para cada configuração
- **Análise em Tempo Real**: Atualizações a cada 30 segundos

### 💰 **Sistema Financeiro Completo**
- **Portfólio Inteligente**: Visão completa de ativos spot e margem
- **Gráficos Interativos**: Performance histórica com hover detalhado
- **Gestão de Empréstimos**: Sistema automático/manual para margem isolada
- **Histórico de Trades**: Registro completo de todas as operações

### 🔒 **Segurança Máxima**
- **Chaves API Criptografadas**: Sistema AES192 para proteção das chaves
- **Armazenamento Servidor**: Chaves salvas no backend com criptografia
- **Modo Live Automático**: Ativação automática quando chaves são configuradas
- **Persistência Segura**: Dados protegidos em localStorage + servidor

---

## 🏗️ **ARQUITETURA DO PROJETO**

```
📦 src/
├── 📁 app/                          # Next.js App Router
│   ├── 📁 api/                      # APIs Backend
│   │   ├── 🔧 config/route.ts       # Gerenciamento de chaves API
│   │   ├── 🌐 proxy/route.ts        # Proxy para Binance API
│   │   ├── 📊 health/route.ts       # Health check
│   │   └── 📝 logger/route.ts       # Sistema de logs
│   ├── 📄 layout.tsx                # Layout principal
│   └── 🏠 page.tsx                  # Página principal
├── 📁 components/                   # Componentes React
│   ├── 📁 trading/                  # Componentes de trading
│   │   ├── 🤖 AutonomousBotPanel.tsx      # Bot autônomo
│   │   ├── 🔑 ApiConfigurationPanel.tsx   # Configuração API
│   │   ├── 📊 PortfolioOverview.tsx       # Portfólio
│   │   ├── 💹 SpotTradingPanel.tsx        # Trading spot
│   │   ├── 🎯 MarginTradingPanel.tsx      # Trading margem
│   │   ├── 📈 TechnicalIndicatorsPanel.tsx # Indicadores
│   │   ├── 📋 TradingHistory.tsx          # Histórico
│   │   └── 🎓 TutorialSystem.tsx          # Sistema de tutoriais
│   ├── 📁 ui/                       # Componentes UI (shadcn/ui)
│   └── 🎭 Farcaster*.tsx            # Componentes Farcaster
├── 📁 services/                     # Serviços
│   └── 🏦 binanceService.ts         # Serviço principal da Binance
├── 📁 stores/                       # Estado Global
│   └── 🗃️ tradingStore.ts           # Store Zustand principal
├── 📁 utils/                        # Utilitários
│   ├── 🛡️ tradingValidation.ts      # Validação de trades
│   └── 🌐 serverApiClient.ts        # Cliente API servidor
└── 📁 hooks/                        # Custom Hooks
    └── 📱 use-mobile.tsx            # Hook para mobile
```

---

## 📋 **DEPENDÊNCIAS COMPLETAS**

### **🚀 Produção**
```json
{
  "@farcaster/miniapp-sdk": "^0.1.10",     // Integração Farcaster
  "@hookform/resolvers": "^5.0.1",         // Validação formulários
  "@prisma/client": "^5.11.0",             // ORM Database
  "@radix-ui/*": "^1.x.x",                 // Componentes UI base
  "@types/crypto-js": "^4.2.2",            // Tipos criptografia
  "@types/request": "^2.48.12",            // Tipos HTTP requests
  "ccxt": "^4.5.7",                        // Biblioteca trading
  "crypto-js": "^4.2.0",                   // Criptografia AES
  "date-fns": "^3.6.0",                    // Manipulação datas
  "framer-motion": "^12.12.1",             // Animações
  "immer": "^10.1.3",                      // Estado imutável
  "lucide-react": "^0.511.0",              // Ícones
  "next": "15.3.4",                        // Framework React
  "react": "19.1.0",                       // Biblioteca React
  "recharts": "^2.15.3",                   // Gráficos
  "tailwind-merge": "^3.3.0",              // Merge classes CSS
  "talib-web": "^0.1.3",                   // Indicadores técnicos
  "winston": "^3.17.0",                    // Sistema de logs
  "zod": "^3.24.4",                        // Validação schemas
  "zustand": "^5.0.8"                      // Gerenciador de estado
}
```

### **🛠️ Desenvolvimento**
```json
{
  "@types/node": "20.17.47",               // Tipos Node.js
  "@types/react": "19.1.8",                // Tipos React
  "@types/react-dom": "19.1.6",            // Tipos React DOM
  "autoprefixer": "^10.4.21",              // PostCSS autoprefixer
  "tailwindcss": "^3.4.1",                 // Framework CSS
  "typescript": "5.8.3"                    // TypeScript compiler
}
```

---

## 🚀 **INSTALAÇÃO E CONFIGURAÇÃO**

### **📋 Pré-requisitos**
- **Node.js**: 18.0 ou superior
- **npm/yarn**: Gerenciador de pacotes
- **Linux Ubuntu/Debian** (recomendado para produção)
- **Chaves API da Binance** (testnet ou produção)

### **⬇️ 1. Clone o Repositório**
```bash
git clone https://github.com/seu-usuario/binance-trading-bot.git
cd binance-trading-bot
```

### **📦 2. Instalar Dependências**
```bash
# Usando npm
npm install

# Ou usando yarn
yarn install
```

### **⚙️ 3. Configurar Ambiente**
Crie o arquivo `.env.local` na raiz do projeto:

```bash
# Configurações de modo
USE_MOCK_DATA=false
MODE=live
BINANCE_SANDBOX=false
ENVIRONMENT=production

# Configurações opcionais
ENCRYPTION_KEY=your-secure-encryption-key-here
```

### **🔑 4. Obter Chaves API da Binance**

#### **📚 Para Testnet (Recomendado para Testes)**
1. Acesse: https://testnet.binance.vision/
2. Faça login com sua conta Binance
3. Crie uma nova API Key
4. **Permissões**: Ative "Spot & Margin Trading"
5. **IP Restriction**: Deixe em branco ou adicione seu IP

#### **🏭 Para Produção (Uso Real)**
1. Acesse: https://www.binance.com/
2. Account → API Management
3. Crie uma nova API Key
4. **Permissões**: Ative apenas "Spot & Margin Trading"
5. **IP Restriction**: Configure seu IP para segurança máxima
6. ⚠️ **NUNCA** ative "Enable Withdrawals"

### **🚀 5. Executar a Aplicação**

#### **💻 Modo Desenvolvimento**
```bash
npm run dev
# Aplicação rodará em http://localhost:3000
```

#### **🏭 Modo Produção**
```bash
# Build da aplicação
npm run build

# Iniciar servidor
npm run start
```

---

## 🔧 **SOLUÇÃO PARA RESTRIÇÃO GEOGRÁFICA DA BINANCE**

### **🚨 Problema Identificado**
Se você receber o erro:
```
"Service unavailable from a restricted location according to 'b. Eligibility' in https://www.binance.com/en/terms"
```

### **✅ Soluções**

#### **1. 🌍 Usar VPS em Região Permitida**
**Regiões recomendadas:**
- 🇺🇸 Estados Unidos (exceto alguns estados)
- 🇪🇺 União Europeia (maioria dos países)
- 🇸🇬 Singapura
- 🇯🇵 Japão
- 🇰🇷 Coreia do Sul

**Provedores VPS recomendados:**
- **DigitalOcean**: $5-10/mês, fácil configuração
- **AWS EC2**: Tier gratuito disponível
- **Vultr**: $3.50-6/mês, boa performance
- **Linode**: $5-10/mês, confiável

#### **2. 🏠 Executar Localmente com VPN**
Se sua localização é restrita:
```bash
# 1. Conectar VPN para região permitida
# 2. Executar aplicação localmente
npm run dev
```

#### **3. 🐳 Usar Docker em VPS**
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

### **🔍 Verificar Sua Região**
```bash
# Verificar IP atual
curl ipinfo.io

# Testar acesso direto à Binance
curl -X GET "https://api.binance.com/api/v3/ping"
```

---

## 🎯 **FUNCIONALIDADES DETALHADAS**

### **🤖 Bot Autônomo**

#### **Configurações Principais**
- **Modo**: Spot ou Margem Isolada
- **Porcentagem da Conta**: 5% a 50% do saldo
- **Valor Mínimo**: Trade mínimo em USDT
- **Trades por Dia**: Limite de operações diárias

#### **Sistema de Ganho Mínimo**
- **Cálculo Completo de Custos**:
  - Taxa de trading: 0.1%
  - Slippage: 0.08%
  - Taxa de rede: $0.50
  - Taxa de empréstimo (margem): baseada na alavancagem
- **Validação Inteligente**: Só executa trades lucrativos
- **Logs Educativos**: Explica cada decisão do bot

#### **Estratégias de Lucro**
- **Take Profit**: Fixo (USDT) ou Percentual
- **Trailing Profit**: Segue o preço com percentual configurável
- **Stop Loss**: Proteção contra grandes perdas

### **📊 Análise Técnica**

#### **RSI (Relative Strength Index)**
- **Período**: 5 a 50 (padrão: 14)
- **Sobrecompra**: 60 a 90 (padrão: 70)
- **Sobrevenda**: 10 a 40 (padrão: 30)

#### **MACD (Moving Average Convergence Divergence)**
- **EMA Rápida**: 5 a 26 (padrão: 12)
- **EMA Lenta**: 12 a 50 (padrão: 26)
- **Sinal**: 3 a 15 (padrão: 9)

#### **Bollinger Bands**
- **Período**: 10 a 50 (padrão: 20)
- **Desvio Padrão**: 1.5 a 3.0 (padrão: 2.0)

#### **Médias Móveis**
- **EMA**: 5 a 100 períodos (padrão: 21)
- **SMA**: 10 a 200 períodos (padrão: 50)

### **💹 Trading Manual**

#### **Spot Trading**
- **Compra/Venda**: Interface intuitiva
- **Validação de Custos**: Cálculo automático de taxas
- **Estimativa de Lucro**: Previsão de PnL
- **Execução Segura**: Proteção contra prejuízo

#### **Margem Isolada**
- **Alavancagem Inteligente**: Baseada na volatilidade do par
- **Gestão de Empréstimos**: Manual ou automática
- **Preço de Liquidação**: Cálculo automático
- **Controle de Risco**: Limites de segurança

### **📈 Portfólio**

#### **Visão Geral**
- **Gráfico de Pizza**: Distribuição de ativos
- **Performance**: Gráficos de 1h a 1 semana
- **Posições Abertas**: Long (verde) e Short (vermelho)
- **Estatísticas**: PnL, trades totais, taxa de acerto

#### **Balanceamento Automático**
- **Acúmulo de BTC**: Transfere lucros para Bitcoin
- **Trigger Threshold**: Valor mínimo para transferir
- **Percentual de Transferência**: Quanto converter para BTC

---

## 📱 **USO MOBILE (RESPONSIVO)**

### **Interface Otimizada**
- **Design Responsivo**: Adaptado para smartphones
- **Padding Superior**: Evita sobreposição com barra do sistema
- **Elementos Touch-friendly**: Botões e tabs maiores para toque
- **Navegação Simplificada**: Tabs otimizadas para mobile

### **Funcionalidades Mobile**
- **Trading Completo**: Todas as funções disponíveis
- **Gráficos Interativos**: Zoom e scroll otimizados
- **Notificações**: Alertas de trades e eventos importantes
- **Controle do Bot**: Iniciar/parar remotamente

---

## 🔐 **SEGURANÇA E BOAS PRÁTICAS**

### **🛡️ Proteção das Chaves API**
1. **Criptografia AES192**: Chaves protegidas no servidor
2. **Nunca No Frontend**: Chaves nunca expostas publicamente
3. **IP Restriction**: Configure IP fixo na Binance
4. **Permissões Mínimas**: Apenas "Spot & Margin Trading"

### **📋 Checklist de Segurança**
- [ ] ✅ Chaves API com permissões limitadas
- [ ] ✅ IP Restriction configurado na Binance
- [ ] ✅ HTTPS sempre habilitado em produção
- [ ] ✅ Logs de auditoria ativos
- [ ] ✅ Backup das configurações
- [ ] ❌ NUNCA ative "Enable Withdrawals"
- [ ] ❌ NUNCA compartilhe suas chaves

### **🚨 Em Caso de Comprometimento**
1. **Revogue imediatamente** as chaves na Binance
2. **Pare o bot** e verifique todas as transações
3. **Crie novas chaves** com IP restriction
4. **Monitore** sua conta por 48h

---

## 🐞 **RESOLUÇÃO DE PROBLEMAS**

### **❌ Problemas Comuns**

#### **"Não Conecta com a Binance"**
```bash
# Verificar conectividade
curl -X GET "https://api.binance.com/api/v3/ping"

# Verificar chaves
# Vá para Configuração → Testar Conexão
```

#### **"Dados Fake Continuam Aparecendo"**
1. **Verificar chaves**: Devem ter mais de 20 caracteres
2. **Testar conexão**: Usar botão "Testar Conexão"
3. **Verificar logs**: F12 → Console para ver requisições reais
4. **Confirmar modo**: Alert verde "MODO LIVE ATIVO"

#### **"Build Errors"**
```bash
# Limpar cache
rm -rf .next node_modules
npm install
npm run build
```

#### **"Restrição Geográfica"**
- **Usar VPS** em região permitida
- **Conectar VPN** para país permitido
- **Verificar IP**: https://ipinfo.io

### **📊 Debug Mode**
```bash
# Habilitar logs detalhados
export DEBUG=binance:*
npm run dev
```

### **🔍 Monitoramento**
- **Console Browser**: F12 para ver logs em tempo real
- **Network Tab**: Verificar requisições HTTP
- **Trading Logs**: Painel do bot mostra todas as decisões

---

## 🎓 **SISTEMA DE TUTORIAIS**

### **📚 Tutoriais Disponíveis**
1. **Configuração de Chaves API**: Como obter e configurar
2. **Trading Spot**: Compra e venda básica
3. **Margem Isolada**: Trading com alavancagem
4. **Indicadores Técnicos**: Como configurar RSI, MACD, etc.
5. **Estratégias do Bot**: Perfis pré-definidos
6. **Gestão de Risco**: Stop loss e take profit
7. **Análise de Mercado**: Como interpretar gráficos

### **🎯 Características dos Tutoriais**
- **Não Fecham Automaticamente**: Controle total do usuário
- **Passo a Passo**: Instruções detalhadas
- **Interativos**: Exemplos práticos
- **Contextuais**: Aparecem quando relevantes

---

## 🌐 **PARES DE TRADING SUPORTADOS**

### **🪙 Principais (18 Pares)**
| **Par** | **Leverage** | **Categoria** | **Volatilidade** |
|---------|-------------|---------------|------------------|
| BTCUSDT | 10x | Major | Baixa |
| ETHUSDT | 6x | Major | Baixa |
| BNBUSDT | 10x | Major | Média |
| ADAUSDT | 5x | Altcoin | Média |
| DOGEUSDT | 5x | Meme | Alta |
| SOLUSDT | 5x | Altcoin | Média |
| XRPUSDT | 5x | Altcoin | Média |
| DOTUSDT | 5x | Altcoin | Média |
| LINKUSDT | 5x | Altcoin | Média |
| AVAXUSDT | 5x | Altcoin | Média |
| TRUMPUSDT | 5x | Meme | Alta |
| 2ZUSDT | 5x | Meme | Alta |
| CAKEUSDT | 5x | DeFi | Média |
| COOKIEUSDT | 5x | Meme | Alta |
| COWUSDT | 5x | DeFi | Alta |
| XVGUSDT | 5x | Altcoin | Alta |
| C98USDT | 3x | Altcoin | Alta |
| XVSUSDT | 6x | DeFi | Média |

---

## 📈 **ESTRATÉGIAS PRÉ-DEFINIDAS**

### **🟢 Iniciante**
- **Porcentagem**: 5% da conta
- **Take Profit**: $5 USDT fixo
- **Stop Loss**: 1%
- **Trades/Dia**: Máximo 10
- **BTC Accumulation**: Ativo
- **Trailing Profit**: Desabilitado

### **🔵 Conservador**
- **Porcentagem**: 10% da conta
- **Take Profit**: $10 USDT fixo
- **Stop Loss**: 2%
- **Trades/Dia**: Máximo 15
- **BTC Accumulation**: Ativo
- **Trailing Profit**: Desabilitado

### **🟡 Equilibrado**
- **Porcentagem**: 15% da conta
- **Take Profit**: 3% percentual
- **Stop Loss**: 2%
- **Trades/Dia**: Máximo 25
- **Trailing Profit**: 0.5%
- **BTC Accumulation**: Desabilitado

### **🔴 Agressivo**
- **Porcentagem**: 25% da conta
- **Take Profit**: $25 USDT fixo
- **Stop Loss**: 3%
- **Trades/Dia**: Máximo 40
- **Trailing Profit**: 0.3%
- **BTC Accumulation**: Desabilitado

### **⚡ Scalper**
- **Porcentagem**: 20% da conta
- **Take Profit**: 1% percentual
- **Stop Loss**: 0.5%
- **Trades/Dia**: Máximo 60
- **Trailing Profit**: 0.2%
- **BTC Accumulation**: Desabilitado

---

## 🎯 **ROADMAP DE DESENVOLVIMENTO**

### **🚀 v2.0 (Planejado)**
- [ ] 📱 App Mobile Nativo (React Native)
- [ ] 🔔 Notificações Push para trades
- [ ] 📊 Mais indicadores técnicos (Stochastic, Williams %R)
- [ ] 🤖 IA para análise de sentimento do mercado
- [ ] 📈 Backtesting de estratégias
- [ ] 🔗 Integração com outras exchanges (KuCoin, Bitget)

### **🛠️ v2.1 (Futuro)**
- [ ] 👥 Sistema multi-usuário
- [ ] 📊 Dashboard de análise avançada
- [ ] 🎯 Copy trading (seguir outros traders)
- [ ] 📚 Academia de trading integrada
- [ ] 🤖 Bot com Machine Learning

---

## 🤝 **CONTRIBUIÇÃO**

### **🔧 Setup para Desenvolvimento**
```bash
# Clone e entre no diretório
git clone https://github.com/seu-usuario/binance-trading-bot.git
cd binance-trading-bot

# Instale dependências
npm install

# Execute em modo desenvolvimento
npm run dev
```

### **📋 Guidelines**
1. **Seguir padrões TypeScript** rigorosos
2. **Testes obrigatórios** para novas features
3. **Documentação atualizada** para mudanças
4. **Code review** obrigatório via Pull Request
5. **Commit semântico**: feat/fix/docs/refactor

### **🏷️ Commits Semânticos**
```bash
feat: nova funcionalidade de trailing stop
fix: correção no cálculo de taxas
docs: atualização do README
refactor: melhoria na estrutura do código
test: adição de testes unitários
```

---

## 📄 **LICENÇA**

Este projeto é distribuído sob a licença **MIT**. Veja `LICENSE` para mais informações.

---

## 📞 **SUPORTE E CONTATO**

### **🐞 Report de Bugs**
- **GitHub Issues**: [Abrir Issue](https://github.com/seu-usuario/binance-trading-bot/issues)
- **Logs**: Inclua sempre logs do console (F12)
- **Screenshots**: Adicione prints da tela de erro

### **💡 Solicitações de Features**
- **GitHub Discussions**: [Nova Feature](https://github.com/seu-usuario/binance-trading-bot/discussions)
- **Detalhe o caso de uso**: Explique por que é importante
- **Mockups**: Adicione imagens se for UI

### **⚠️ Avisos Importantes**
1. **🚨 Este software é para fins educacionais e experimentais**
2. **💰 Trading envolve riscos financeiros significativos**
3. **📈 Nunca invista mais do que pode perder**
4. **🔒 Sempre teste em testnet antes de usar dinheiro real**
5. **⚖️ Verifique a legalidade do trading automatizado em sua jurisdição**

---

## 🏆 **CRÉDITOS E AGRADECIMENTOS**

- **[Binance API](https://binance-docs.github.io/apidocs/)** - API oficial da Binance
- **[Next.js](https://nextjs.org/)** - Framework React
- **[shadcn/ui](https://ui.shadcn.com/)** - Componentes UI
- **[Zustand](https://github.com/pmndrs/zustand)** - Gerenciamento de estado
- **[Recharts](https://recharts.org/)** - Biblioteca de gráficos
- **[Tailwind CSS](https://tailwindcss.com/)** - Framework CSS
- **[CCXT](https://github.com/ccxt/ccxt)** - Biblioteca de exchange
- **[TA-Lib](https://ta-lib.org/)** - Indicadores técnicos

---

**⭐ Se este projeto foi útil para você, considere dar uma estrela no GitHub!**

---

*Desenvolvido com ❤️ para a comunidade de trading*