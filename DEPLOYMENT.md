# 🚀 **GUIA DE DEPLOYMENT - BINANCE TRADING BOT**

> **Guia completo para fazer deploy da plataforma em diferentes ambientes, incluindo soluções para restrições geográficas da Binance**

---

## 🌍 **PROBLEMA: RESTRIÇÃO GEOGRÁFICA DA BINANCE**

### **🚨 Erro Comum**
```json
{
  "code": 0,
  "msg": "Service unavailable from a restricted location according to 'b. Eligibility' in https://www.binance.com/en/terms"
}
```

### **🗺️ Regiões Bloqueadas**
A Binance **bloqueia** acesso de:
- 🇧🇷 Brasil (parcialmente restrito)
- 🇨🇳 China
- 🇮🇷 Irã
- 🇰🇵 Coreia do Norte
- 🇸🇾 Síria
- Alguns estados dos EUA

### **✅ Regiões Permitidas**
- 🇪🇺 União Europeia (maioria)
- 🇺🇸 Estados Unidos (maioria)
- 🇸🇬 Singapura
- 🇯🇵 Japão
- 🇰🇷 Coreia do Sul
- 🇭🇰 Hong Kong
- 🇦🇺 Austrália
- 🇨🇦 Canadá

---

## 🛠️ **SOLUÇÕES DE DEPLOYMENT**

### **🌟 1. DEPLOY EM VPS (RECOMENDADO)**

#### **📋 Provedores VPS Recomendados**
| **Provedor** | **Preço/Mês** | **Localização** | **Performance** |
|--------------|---------------|-----------------|-----------------|
| 🌊 DigitalOcean | $6-12 | EUA, Europa, Ásia | ⭐⭐⭐⭐⭐ |
| ☁️ AWS EC2 | $3-15 | Global | ⭐⭐⭐⭐⭐ |
| 🔥 Vultr | $3.50-10 | Global | ⭐⭐⭐⭐ |
| 🌍 Linode | $5-12 | EUA, Europa | ⭐⭐⭐⭐ |
| ⚡ Contabo | $4-8 | Europa | ⭐⭐⭐ |

#### **🔧 Setup DigitalOcean (Exemplo Detalhado)**

##### **1. Criar Droplet**
```bash
# Especificações recomendadas:
# - Ubuntu 22.04 LTS
# - 2 GB RAM / 2 vCPUs
# - 50 GB SSD
# - Localização: New York, London, Singapore
```

##### **2. Conectar via SSH**
```bash
ssh root@SEU_IP_DO_DROPLET
```

##### **3. Configurar Servidor**
```bash
# Atualizar sistema
apt update && apt upgrade -y

# Instalar Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
apt-get install -y nodejs

# Instalar PM2 para gerenciar processos
npm install pm2@latest -g

# Instalar Git
apt install git -y

# Criar usuário não-root (recomendado)
adduser trading
usermod -aG sudo trading
```

##### **4. Deploy da Aplicação**
```bash
# Mudar para usuário trading
su - trading

# Clonar repositório
git clone https://github.com/seu-usuario/binance-trading-bot.git
cd binance-trading-bot

# Instalar dependências
npm install

# Criar arquivo de configuração
cp .env.example .env.local

# Editar configurações
nano .env.local
```

##### **5. Configurar .env.local**
```bash
USE_MOCK_DATA=false
MODE=live
BINANCE_SANDBOX=false
ENVIRONMENT=production
ENCRYPTION_KEY=sua-chave-super-segura-32-chars
```

##### **6. Build e Iniciar**
```bash
# Build da aplicação
npm run build

# Configurar PM2
echo 'module.exports = {
  apps: [{
    name: "trading-bot",
    script: "npm",
    args: "start",
    cwd: "/home/trading/binance-trading-bot",
    env: {
      NODE_ENV: "production",
      PORT: 3000
    },
    instances: 1,
    exec_mode: "fork",
    watch: false,
    max_memory_restart: "1G",
    error_file: "./logs/err.log",
    out_file: "./logs/out.log",
    log_file: "./logs/combined.log",
    time: true
  }]
}' > ecosystem.config.js

# Iniciar com PM2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

##### **7. Configurar Nginx (Opcional)**
```bash
# Instalar Nginx
sudo apt install nginx -y

# Configurar proxy reverso
sudo nano /etc/nginx/sites-available/trading-bot
```

```nginx
server {
    listen 80;
    server_name seu-dominio.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Ativar configuração
sudo ln -s /etc/nginx/sites-available/trading-bot /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

##### **8. SSL com Let's Encrypt (Recomendado)**
```bash
# Instalar Certbot
sudo apt install certbot python3-certbot-nginx -y

# Obter certificado SSL
sudo certbot --nginx -d seu-dominio.com

# Verificar renovação automática
sudo crontab -e
# Adicionar linha:
0 12 * * * /usr/bin/certbot renew --quiet
```

---

### **🐳 2. DEPLOY COM DOCKER**

#### **📦 Dockerfile**
```dockerfile
FROM node:18-alpine

# Criar diretório da aplicação
WORKDIR /app

# Copiar package.json
COPY package*.json ./

# Instalar dependências
RUN npm ci --only=production

# Copiar código da aplicação
COPY . .

# Build da aplicação
RUN npm run build

# Expor porta
EXPOSE 3000

# Comando para iniciar
CMD ["npm", "start"]
```

#### **🔧 docker-compose.yml**
```yaml
version: '3.8'

services:
  trading-bot:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - USE_MOCK_DATA=false
      - MODE=live
      - BINANCE_SANDBOX=false
    volumes:
      - ./logs:/app/logs
    restart: unless-stopped
    
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/ssl/certs
    depends_on:
      - trading-bot
    restart: unless-stopped
```

#### **🚀 Deploy com Docker**
```bash
# Build e iniciar
docker-compose up -d

# Ver logs
docker-compose logs -f trading-bot

# Parar
docker-compose down
```

---

### **☁️ 3. DEPLOY VERCEL (LIMITADO)**

⚠️ **Limitação**: Vercel pode ter restrições geográficas similares.

```bash
# Instalar Vercel CLI
npm i -g vercel

# Fazer deploy
vercel

# Configurar variáveis de ambiente no dashboard Vercel
# USE_MOCK_DATA=false
# MODE=live
```

---

### **🏠 4. EXECUÇÃO LOCAL COM VPN**

#### **🔧 Setup VPN**
1. **Contratar VPN** confiável:
   - NordVPN, ExpressVPN, Surfshark
   - Servidor em região permitida pela Binance
   
2. **Conectar VPN**:
   - Escolher servidor em EUA, Europa ou Singapura
   - Verificar IP: `curl ipinfo.io`

3. **Executar Aplicação**:
```bash
# Com VPN ativa
npm run dev
# ou
npm run build && npm start
```

---

## 🔧 **CONFIGURAÇÕES ESPECÍFICAS POR AMBIENTE**

### **🏭 Produção (VPS)**
```bash
# .env.local
USE_MOCK_DATA=false
MODE=live
BINANCE_SANDBOX=false
ENVIRONMENT=production
ENCRYPTION_KEY=chave-super-segura-32-chars
LOG_LEVEL=info
REQUEST_TIMEOUT=15000
MAX_RETRIES=5
```

### **🧪 Staging/Testnet**
```bash
# .env.local
USE_MOCK_DATA=false
MODE=live
BINANCE_SANDBOX=true
ENVIRONMENT=staging
ENCRYPTION_KEY=chave-teste-32-chars
LOG_LEVEL=debug
REQUEST_TIMEOUT=10000
DEBUG_TRADING=true
```

### **💻 Desenvolvimento Local**
```bash
# .env.local
USE_MOCK_DATA=true
MODE=demo
ENVIRONMENT=development
LOG_LEVEL=debug
DEBUG_TRADING=true
```

---

## 🔍 **VERIFICAÇÃO E TESTES**

### **🧪 1. Testar Conectividade**
```bash
# Testar ping Binance
curl -X GET "https://api.binance.com/api/v3/ping"

# Resposta esperada (região permitida):
{"code":0,"msg":"ping"}

# Resposta de erro (região restrita):
{"code":0,"msg":"Service unavailable from a restricted location..."}
```

### **🔧 2. Debug da Aplicação**
```bash
# Ver logs em tempo real
tail -f logs/combined.log

# ou com PM2
pm2 logs trading-bot

# Verificar status
pm2 status
```

### **🌐 3. Teste de Funcionalidades**
1. **Acesse**: `http://seu-ip:3000` ou `https://seu-dominio.com`
2. **Configure chaves API** na aba "Configuração"
3. **Verifique logs** no console (F12)
4. **Confirme modo live**: Alert verde "MODO LIVE ATIVO"

---

## 🚨 **MONITORAMENTO E MANUTENÇÃO**

### **📊 Setup de Monitoramento**

#### **1. PM2 Monitoring**
```bash
# Instalar PM2 Plus (opcional - dashboard web)
pm2 link YOUR_SECRET_KEY YOUR_PUBLIC_KEY

# Monitoramento básico
pm2 monit
```

#### **2. Sistema de Logs**
```bash
# Configurar logrotate
sudo nano /etc/logrotate.d/trading-bot
```

```bash
/home/trading/binance-trading-bot/logs/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 trading trading
}
```

#### **3. Alertas por Email (Opcional)**
```bash
# Instalar mailutils
sudo apt install mailutils -y

# Script de monitoramento
nano monitor.sh
```

```bash
#!/bin/bash
if ! pm2 status | grep -q "trading-bot.*online"; then
    echo "Trading Bot está offline!" | mail -s "ALERTA: Trading Bot" seu-email@gmail.com
fi
```

```bash
# Adicionar ao cron
chmod +x monitor.sh
crontab -e
# Adicionar:
*/5 * * * * /home/trading/monitor.sh
```

---

## 🔒 **SEGURANÇA EM PRODUÇÃO**

### **🛡️ Hardening do Servidor**

#### **1. Firewall**
```bash
# Configurar UFW
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
```

#### **2. SSH Seguro**
```bash
# Configurar SSH
sudo nano /etc/ssh/sshd_config

# Mudanças recomendadas:
Port 2222                    # Mudar porta padrão
PermitRootLogin no          # Desabilitar root login
PasswordAuthentication no   # Usar apenas chaves SSH
AllowUsers trading          # Permitir apenas usuário específico

sudo systemctl restart sshd
```

#### **3. Atualizações Automáticas**
```bash
# Instalar unattended-upgrades
sudo apt install unattended-upgrades -y

# Configurar
sudo dpkg-reconfigure -plow unattended-upgrades
```

### **🔐 Backup das Configurações**
```bash
# Script de backup diário
nano backup.sh
```

```bash
#!/bin/bash
DATE=$(date +%Y%m%d)
mkdir -p /home/trading/backups
tar -czf /home/trading/backups/trading-bot-$DATE.tar.gz \
    /home/trading/binance-trading-bot/.env.local \
    /home/trading/binance-trading-bot/logs/
```

---

## 📈 **OTIMIZAÇÃO DE PERFORMANCE**

### **⚡ Configurações de Performance**
```bash
# .env.local para produção otimizada
BOT_ANALYSIS_INTERVAL=30
PRICE_UPDATE_INTERVAL=10
REQUEST_TIMEOUT=5000
MAX_RETRIES=3
```

### **🔧 PM2 Otimizado**
```javascript
// ecosystem.config.js
module.exports = {
  apps: [{
    name: "trading-bot",
    script: "npm",
    args: "start",
    instances: 1,
    exec_mode: "fork",
    watch: false,
    max_memory_restart: "512M",
    node_args: "--max-old-space-size=512"
  }]
}
```

---

## 🆘 **TROUBLESHOOTING DE DEPLOYMENT**

### **❌ Problemas Comuns**

#### **1. "Port 3000 already in use"**
```bash
# Encontrar processo usando a porta
sudo lsof -i :3000

# Matar processo
sudo kill -9 PID_DO_PROCESSO

# Ou usar porta diferente
PORT=3001 npm start
```

#### **2. "Permission denied"**
```bash
# Corrigir permissões
sudo chown -R trading:trading /home/trading/binance-trading-bot
chmod +x node_modules/.bin/*
```

#### **3. "Module not found"**
```bash
# Reinstalar dependências
rm -rf node_modules package-lock.json
npm install
npm run build
```

#### **4. "SSL Certificate Error"**
```bash
# Renovar certificado Let's Encrypt
sudo certbot renew
sudo systemctl reload nginx
```

### **🔍 Logs de Debug**
```bash
# Logs detalhados do Node.js
NODE_ENV=development DEBUG=* npm start

# Logs do Nginx
sudo tail -f /var/log/nginx/error.log

# Logs do sistema
journalctl -u nginx -f
```

---

## 🎯 **CHECKLIST DE DEPLOYMENT**

### **✅ Pré-Deploy**
- [ ] VPS em região permitida pela Binance
- [ ] Domínio configurado (opcional)
- [ ] Chaves SSH configuradas
- [ ] Backup do código local

### **✅ Durante Deploy**
- [ ] Node.js 18+ instalado
- [ ] Dependências instaladas
- [ ] Build da aplicação executado
- [ ] Variáveis de ambiente configuradas
- [ ] PM2 configurado
- [ ] Nginx configurado (se aplicável)
- [ ] SSL configurado (se aplicável)

### **✅ Pós-Deploy**
- [ ] Aplicação acessível via web
- [ ] Chaves API testadas
- [ ] Logs funcionando
- [ ] Monitoramento ativo
- [ ] Backup configurado
- [ ] Firewall configurado

### **✅ Teste Final**
- [ ] Login na aplicação
- [ ] Configurar chaves API
- [ ] Ver modo live ativo
- [ ] Executar trade teste (testnet)
- [ ] Verificar logs em tempo real

---

**🎉 Parabéns! Sua plataforma de trading está online e funcionando!**

*Para suporte, abra uma issue no GitHub ou consulte a documentação principal.*