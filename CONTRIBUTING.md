# 🤝 **GUIA DE CONTRIBUIÇÃO - BINANCE TRADING BOT**

> **Seja bem-vindo à contribuição! Este guia explica como você pode ajudar a melhorar a plataforma de trading.**

---

## 🎯 **FORMAS DE CONTRIBUIR**

### **🐞 1. Reportar Bugs**
- Use [GitHub Issues](https://github.com/seu-usuario/binance-trading-bot/issues)
- Inclua logs do console (F12)
- Adicione screenshots
- Descreva passos para reproduzir

### **💡 2. Sugerir Features**
- Use [GitHub Discussions](https://github.com/seu-usuario/binance-trading-bot/discussions)
- Explique o caso de uso
- Adicione mockups se for UI
- Considere a complexidade

### **🔧 3. Contribuir Código**
- Fork o repositório
- Crie branch para sua feature
- Siga os padrões do projeto
- Abra Pull Request

### **📚 4. Melhorar Documentação**
- Corrigir typos
- Adicionar exemplos
- Traduzir para outros idiomas
- Melhorar explicações

---

## 🛠️ **SETUP PARA DESENVOLVIMENTO**

### **📋 Pré-requisitos**
```bash
# Versões requeridas
Node.js >= 18.0.0
npm >= 8.0.0
Git >= 2.30.0
```

### **⬇️ Clone e Setup**
```bash
# 1. Fork no GitHub primeiro!
# 2. Clone seu fork
git clone https://github.com/SEU-USUARIO/binance-trading-bot.git
cd binance-trading-bot

# 3. Adicionar remote upstream
git remote add upstream https://github.com/usuario-original/binance-trading-bot.git

# 4. Instalar dependências
npm install

# 5. Copiar configurações
cp .env.example .env.local

# 6. Configurar para desenvolvimento
echo "USE_MOCK_DATA=true
MODE=demo
ENVIRONMENT=development" > .env.local

# 7. Executar em modo desenvolvimento
npm run dev
```

### **🔧 Scripts Disponíveis**
```bash
npm run dev          # Desenvolvimento com hot reload
npm run build        # Build para produção
npm run start        # Iniciar servidor produção
npm run lint         # Verificar código com ESLint
npm run type-check   # Verificar tipos TypeScript
npm test             # Executar testes (quando disponível)
```

---

## 📐 **PADRÕES DE CÓDIGO**

### **🎨 Style Guide**

#### **TypeScript**
```typescript
// ✅ CORRETO: Tipos explícitos
interface UserData {
  id: number;
  name: string;
  balance: number;
}

function getUserBalance(user: UserData): number {
  return user.balance;
}

// ❌ ERRADO: Tipos implícitos
function getUserBalance(user: any) {
  return user.balance;
}
```

#### **React Components**
```tsx
// ✅ CORRETO: Functional component com tipos
interface Props {
  symbol: string;
  price: number;
  onChange: (value: number) => void;
}

export default function PriceDisplay({ symbol, price, onChange }: Props) {
  return (
    <div className="flex items-center gap-2">
      <span className="font-semibold">{symbol}</span>
      <span className="text-green-500">${price.toFixed(2)}</span>
    </div>
  );
}

// ❌ ERRADO: Sem tipos
export default function PriceDisplay(props) {
  return <div>{props.symbol}: ${props.price}</div>;
}
```

#### **CSS/Tailwind**
```tsx
// ✅ CORRETO: Classes organizadas e responsivas
<div className="
  flex flex-col gap-4 p-6
  bg-white dark:bg-gray-800
  rounded-lg shadow-md
  md:flex-row md:items-center
  hover:shadow-lg transition-shadow
">

// ❌ ERRADO: Classes desorganizadas
<div className="flex bg-white p-6 gap-4 rounded-lg md:flex-row shadow-md dark:bg-gray-800 hover:shadow-lg flex-col md:items-center transition-shadow">
```

### **📁 Estrutura de Arquivos**
```
src/
├── components/
│   ├── trading/          # Componentes específicos de trading
│   │   ├── SpotPanel.tsx
│   │   └── index.ts      # Barrel exports
│   └── ui/               # Componentes UI reutilizáveis
├── services/             # Lógica de negócio
├── stores/               # Estado global (Zustand)
├── utils/                # Funções utilitárias
├── types/                # Definições de tipos
└── hooks/                # Custom hooks
```

### **🏷️ Convenções de Nomenclatura**
```typescript
// Componentes: PascalCase
export default function TradingPanel() {}

// Hooks: camelCase com 'use'
export function useTradingData() {}

// Constantes: UPPER_SNAKE_CASE
export const MAX_TRADE_AMOUNT = 1000;

// Variáveis/Funções: camelCase
const currentPrice = 42000;
function calculateProfit() {}

// Tipos/Interfaces: PascalCase
interface ApiResponse {}
type TradeStatus = 'pending' | 'executed';

// Arquivos: kebab-case
trading-panel.tsx
api-service.ts
```

---

## 📝 **PADRÃO DE COMMITS**

### **🎯 Conventional Commits**
```bash
# Formato
<tipo>[escopo opcional]: <descrição>

[corpo opcional]

[footer(s) opcional(is)]
```

### **📋 Tipos Permitidos**
- **feat**: Nova funcionalidade
- **fix**: Correção de bug
- **docs**: Mudanças na documentação
- **style**: Formatação, ponto e vírgula, etc
- **refactor**: Refatoração de código
- **test**: Adição ou correção de testes
- **chore**: Tarefas de build, configuração, etc

### **✅ Exemplos Corretos**
```bash
feat(trading): adicionar sistema de trailing stop
fix(api): corrigir timeout nas requisições Binance
docs(readme): atualizar instruções de instalação
refactor(components): extrair lógica para custom hooks
test(validation): adicionar testes para cálculo de taxas
chore(deps): atualizar dependências para versões mais recentes
```

### **❌ Exemplos Incorretos**
```bash
added new feature        # Sem tipo/formato
Fix bug                  # Primeira letra maiúscula
feat: muito longo texto que não cabe em uma linha e deveria ser resumido # Muito longo
```

---

## 🔄 **FLUXO DE TRABALHO (WORKFLOW)**

### **🌿 Git Flow Simplificado**
```bash
# 1. Sincronizar com upstream
git checkout main
git pull upstream main
git push origin main

# 2. Criar nova branch
git checkout -b feat/nome-da-feature

# 3. Desenvolver e commitar
git add .
git commit -m "feat(scope): descrição da mudança"

# 4. Enviar para seu fork
git push origin feat/nome-da-feature

# 5. Abrir Pull Request no GitHub
```

### **📋 Template de Pull Request**
```markdown
## 🎯 Descrição
Descreva brevemente as mudanças implementadas.

## 🔧 Tipo de Mudança
- [ ] 🐞 Bug fix
- [ ] ✨ Nova feature
- [ ] 🔧 Refatoração
- [ ] 📚 Documentação
- [ ] 🧪 Testes

## 🧪 Como Testar
1. Passos para testar a mudança
2. Casos de teste específicos
3. Verificações necessárias

## 📷 Screenshots (se aplicável)
Adicione screenshots das mudanças na UI

## ✅ Checklist
- [ ] Código segue os padrões do projeto
- [ ] Self-review do código realizada
- [ ] Comentários adicionados em código complexo
- [ ] Documentação atualizada
- [ ] Não quebra funcionalidades existentes
```

---

## 🧪 **TESTES (EM DESENVOLVIMENTO)**

### **📋 Estrutura de Testes**
```
tests/
├── unit/                 # Testes unitários
│   ├── services/
│   ├── utils/
│   └── components/
├── integration/          # Testes de integração
├── e2e/                  # Testes end-to-end
└── __mocks__/            # Mocks para testes
```

### **✍️ Como Escrever Testes**
```typescript
// Exemplo de teste unitário
import { calculateTradingCosts } from '@/utils/tradingValidation';

describe('Trading Validation', () => {
  it('should calculate correct trading costs', () => {
    const result = calculateTradingCosts(1000, 'BTCUSDT', 1, false);
    
    expect(result.tradingFee).toBeCloseTo(2.1);
    expect(result.slippage).toBeCloseTo(1.6);
    expect(result.totalCycleCosts).toBeGreaterThan(0);
  });
  
  it('should handle margin trading costs', () => {
    const result = calculateTradingCosts(1000, 'BTCUSDT', 5, true);
    
    expect(result.borrowingFee).toBeGreaterThan(0);
    expect(result.totalCycleCosts).toBeGreaterThan(5);
  });
});
```

---

## 🛡️ **SEGURANÇA**

### **🔒 Práticas de Segurança**
```typescript
// ✅ CORRETO: Nunca exponha chaves API
const apiKey = process.env.BINANCE_API_KEY; // Servidor apenas
const maskedKey = `${apiKey?.slice(0, 8)}...`; // Para logs

// ❌ ERRADO: Chaves no frontend
const apiKey = "sk_live_abcd123..."; // Nunca faça isso!

// ✅ CORRETO: Validação de entrada
function validateTradeAmount(amount: string): number {
  const parsed = parseFloat(amount);
  if (isNaN(parsed) || parsed <= 0 || parsed > 100000) {
    throw new Error('Valor de trade inválido');
  }
  return parsed;
}

// ❌ ERRADO: Sem validação
function processAmount(amount: any) {
  return amount * 1.1; // Pode quebrar com entrada inválida
}
```

### **🚨 Nunca Comite**
- Chaves API reais
- Senhas ou tokens
- Dados pessoais de usuários
- Informações de contas bancárias
- Logs com dados sensíveis

---

## 📊 **REVISÃO DE CÓDIGO**

### **🔍 Checklist do Reviewer**
- [ ] **Funcionalidade**: O código faz o que deveria?
- [ ] **Segurança**: Não expõe informações sensíveis?
- [ ] **Performance**: É eficiente?
- [ ] **Legibilidade**: Fácil de entender?
- [ ] **Testes**: Tem cobertura adequada?
- [ ] **Documentação**: Está atualizada?

### **💬 Como Dar Feedback**
```markdown
# ✅ Feedback Construtivo
Sugiro extrair essa lógica para um hook personalizado para reutilização.

# ❌ Feedback Destrutivo
Esse código está horrível.

# ✅ Específico
Na linha 45, considere usar `useMemo` para evitar recálculos desnecessários.

# ❌ Vago
Precisa melhorar a performance.
```

---

## 🐞 **REPORTANDO BUGS**

### **📋 Template de Bug Report**
```markdown
## 🐞 Descrição do Bug
Descreva claramente o comportamento inesperado.

## 🔄 Passos para Reproduzir
1. Vá para '...'
2. Clique em '....'
3. Veja o erro

## ✅ Comportamento Esperado
Descreva o que deveria acontecer.

## 📷 Screenshots
Adicione screenshots se aplicável.

## 🖥️ Ambiente
- OS: [Windows/Mac/Linux]
- Browser: [Chrome/Firefox/Safari]
- Versão: [v1.2.3]

## 📋 Logs
Inclua logs relevantes do console:
```
Console error aqui...
```

## ➕ Informações Adicionais
Qualquer contexto adicional sobre o problema.
```

---

## 🏆 **RECONHECIMENTO**

### **📈 Níveis de Contribuição**
- 🥉 **Contribuidor**: 1-5 PRs aceitos
- 🥈 **Colaborador Ativo**: 6-15 PRs aceitos
- 🥇 **Mantenedor**: 15+ PRs + ajuda na revisão

### **🎯 Como Ser Reconhecido**
- Contribuições aparecem no GitHub
- Nome na seção de créditos do README
- Badge especial para top contributors
- Convite para discussões técnicas importantes

---

## 💡 **DICAS PARA NOVOS CONTRIBUIDORES**

### **🚀 Primeiros Passos**
1. **Comece pequeno**: Corrija typos ou pequenos bugs
2. **Leia o código**: Entenda a arquitetura primeiro
3. **Faça perguntas**: Use Discussions para dúvidas
4. **Seja paciente**: Reviews podem demorar alguns dias

### **📚 Issues para Iniciantes**
Procure por labels:
- `good-first-issue`: Perfeito para começar
- `help-wanted`: Precisamos de ajuda aqui
- `documentation`: Melhorar docs
- `beginner-friendly`: Não requer conhecimento avançado

### **🎯 Áreas que Precisam de Ajuda**
- 📱 **Mobile**: Melhorar responsividade
- 🌐 **I18n**: Tradução para outros idiomas
- 🧪 **Testes**: Aumentar cobertura de testes
- 📚 **Docs**: Melhorar documentação
- 🎨 **UI/UX**: Melhorar interface
- 🔧 **Performance**: Otimizações

---

## 📞 **CONTATO E SUPORTE**

### **🗣️ Onde Buscar Ajuda**
- 💬 [GitHub Discussions](https://github.com/seu-usuario/binance-trading-bot/discussions) - Dúvidas gerais
- 🐞 [GitHub Issues](https://github.com/seu-usuario/binance-trading-bot/issues) - Bugs e features
- 📧 Email: [seu-email@exemplo.com] - Assuntos urgentes
- 💼 LinkedIn: [Seu Perfil] - Networking

### **⏰ Tempo de Resposta**
- Issues críticos: 24-48h
- Pull Requests: 2-5 dias
- Discussões: 1-3 dias
- Email: 24h

---

## 🎉 **OBRIGADO POR CONTRIBUIR!**

Sua contribuição faz a diferença na comunidade de trading automatizado. Seja bem-vindo à nossa equipe de desenvolvedores! 

**🌟 Não esqueça de dar uma estrela no repositório se você gosta do projeto!**

---

*Este documento está em constante evolução. Sugestões são sempre bem-vindas!*