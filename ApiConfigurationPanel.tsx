'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Key, 
  Shield, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Info,
  ExternalLink,
  Eye,
  EyeOff,
  HelpCircle
} from 'lucide-react';
import { useTradingStore } from '@/stores/tradingStore';
import { binanceService } from '@/services/binanceService';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { serverApiClient, type ServerStatusResponse } from '@/utils/serverApiClient';

export const ApiConfigurationPanel: React.FC = () => {
  const { apiKeys, setApiKeys, testConnection } = useTradingStore();
  const [localKeys, setLocalKeys] = useState({
    apiKey: apiKeys.apiKey,
    secretKey: apiKeys.secretKey,
    testnet: apiKeys.testnet,
  });
  
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [serverStatus, setServerStatus] = useState<ServerStatusResponse | null>(null);
  const [isUpdatingKeys, setIsUpdatingKeys] = useState(false);
  const [serverSync, setServerSync] = useState(false);

  useEffect(() => {
    setLocalKeys({
      apiKey: apiKeys.apiKey,
      secretKey: apiKeys.secretKey,
      testnet: apiKeys.testnet,
    });
  }, [apiKeys]);

  // Verificar status do servidor ao carregar
  useEffect(() => {
    const checkServerStatus = async () => {
      try {
        const status = await serverApiClient.getServerStatus();
        setServerStatus(status);
        
        // Se o servidor tem chaves válidas mas o cliente não, sincronizar
        if (status.hasKeys && status.keysValid && !apiKeys.connected) {
          console.log('🔄 Sincronizando configurações do servidor...');
          setServerSync(true);
          // Ativar modo live automaticamente se servidor tem chaves válidas
          setApiKeys({
            ...apiKeys,
            connected: true,
            testnet: status.isTestnet,
            lastTest: status.lastUpdate || new Date().toISOString()
          });
        }
      } catch (error) {
        console.error('Erro ao verificar status do servidor:', error);
      }
    };

    checkServerStatus();
  }, []);

  const validateInputs = (): boolean => {
    const newErrors: string[] = [];

    if (!localKeys.apiKey.trim()) {
      newErrors.push('API Key é obrigatória');
    } else if (localKeys.apiKey.length < 20) {
      newErrors.push('API Key muito curta (mínimo 20 caracteres)');
    }

    if (!localKeys.secretKey.trim()) {
      newErrors.push('Secret Key é obrigatória');
    } else if (localKeys.secretKey.length < 20) {
      newErrors.push('Secret Key muito curta (mínimo 20 caracteres)');
    }

    setErrors(newErrors);
    return newErrors.length === 0;
  };

  const handleSave = async () => {
    if (!validateInputs()) return;

    setIsLoading(true);
    setTestResult(null);

    try {
      // 1. Salvar chaves no servidor de forma segura
      console.log('🔐 Salvando chaves no servidor...');
      const serverResult = await serverApiClient.saveApiKeys({
        apiKey: localKeys.apiKey,
        secretKey: localKeys.secretKey,
        testnet: localKeys.testnet,
      });

      if (!serverResult.success) {
        throw new Error(serverResult.error || 'Erro ao salvar no servidor');
      }

      // 2. Configurar as chaves no serviço local
      binanceService.setApiKeys({
        apiKey: localKeys.apiKey,
        secretKey: localKeys.secretKey,
        testnet: localKeys.testnet,
      });

      // 3. Salvar no store local (para persistência do frontend)
      const updatedKeys = {
        ...localKeys,
        connected: true,
        lastTest: new Date().toISOString()
      };
      setApiKeys(updatedKeys);

      // 4. Testar a conexão
      const connectionResult = await testConnection();
      setTestResult(connectionResult ? 'success' : 'error');

      if (connectionResult) {
        console.log('🚀 MODO LIVE ATIVADO AUTOMATICAMENTE - Chaves salvas no servidor!');
        
        // Tentar obter informações da conta para validar as permissões
        try {
          await binanceService.getAccountInfo();
          console.log('✅ Conexão com Binance estabelecida - Dados reais carregados');
        } catch (error) {
          console.log('⚠️ Usando dados simulados para demonstração');
        }
        
        // Atualizar status do servidor
        const newStatus = await serverApiClient.getServerStatus();
        setServerStatus(newStatus);
      }
    } catch (error) {
      console.error('❌ Erro ao salvar configurações:', error);
      setTestResult('error');
      setErrors([error instanceof Error ? error.message : 'Erro desconhecido']);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTestConnection = async () => {
    if (!validateInputs()) return;

    setIsLoading(true);
    setTestResult(null);

    try {
      binanceService.setApiKeys({
        apiKey: localKeys.apiKey,
        secretKey: localKeys.secretKey,
        testnet: localKeys.testnet,
      });

      const result = await binanceService.testConnection();
      setTestResult(result ? 'success' : 'error');
      
      if (result) {
        console.log('✅ Teste de conexão bem-sucedido');
      } else {
        console.log('❌ Teste de conexão falhou');
      }
    } catch (error) {
      console.error('❌ Erro no teste de conexão:', error);
      setTestResult('error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateKeys = async () => {
    if (!validateInputs()) return;

    setIsUpdatingKeys(true);
    setTestResult(null);

    try {
      console.log('🔄 Atualizando chaves no servidor...');
      
      const result = await serverApiClient.updateApiKeys({
        apiKey: localKeys.apiKey,
        secretKey: localKeys.secretKey,
        testnet: localKeys.testnet,
      });

      if (result.success) {
        // Reconfigurar serviço local
        binanceService.setApiKeys({
          apiKey: localKeys.apiKey,
          secretKey: localKeys.secretKey,
          testnet: localKeys.testnet,
        });

        // Atualizar store
        const updatedKeys = {
          ...localKeys,
          connected: true,
          lastTest: new Date().toISOString()
        };
        setApiKeys(updatedKeys);

        // Testar nova conexão
        const connectionResult = await testConnection();
        setTestResult(connectionResult ? 'success' : 'error');
        
        // Atualizar status
        const newStatus = await serverApiClient.getServerStatus();
        setServerStatus(newStatus);
        
        console.log('✅ Chaves atualizadas com sucesso!');
      } else {
        throw new Error(result.error || 'Erro ao atualizar chaves');
      }
    } catch (error) {
      console.error('❌ Erro ao atualizar chaves:', error);
      setTestResult('error');
      setErrors([error instanceof Error ? error.message : 'Erro ao atualizar']);
    } finally {
      setIsUpdatingKeys(false);
    }
  };

  const handleDeleteKeys = async () => {
    if (!confirm('⚠️ Tem certeza que deseja remover as chaves API do servidor?\n\nIsso desativará o modo live e retornará ao modo de demonstração.')) {
      return;
    }

    setIsLoading(true);

    try {
      console.log('🗑️ Removendo chaves do servidor...');
      
      const result = await serverApiClient.deleteApiKeys();

      if (result.success) {
        // Limpar configurações locais
        const emptyKeys = {
          apiKey: '',
          secretKey: '',
          testnet: true,
          connected: false,
          lastTest: null
        };
        
        setLocalKeys({
          apiKey: '',
          secretKey: '',
          testnet: true,
        });
        
        setApiKeys(emptyKeys);
        
        // Reconfigurar serviço para modo mock
        binanceService.setApiKeys(emptyKeys);
        
        // Atualizar status
        setServerStatus({
          hasKeys: false,
          keysValid: false,
          isConfigured: false,
          isTestnet: true,
          mode: 'testnet'
        });
        
        setTestResult(null);
        setErrors([]);
        
        console.log('✅ Chaves removidas com sucesso - Retornando ao modo demonstração');
      } else {
        throw new Error(result.error || 'Erro ao remover chaves');
      }
    } catch (error) {
      console.error('❌ Erro ao remover chaves:', error);
      setErrors([error instanceof Error ? error.message : 'Erro ao remover']);
    } finally {
      setIsLoading(false);
    }
  };

  const TutorialModal = () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <HelpCircle className="h-4 w-4" />
          Como obter as chaves
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl bg-slate-800 border-slate-700 text-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Key className="h-5 w-5 text-blue-400" />
            Como obter suas chaves da API Binance
          </DialogTitle>
          <DialogDescription className="text-slate-300">
            Siga este passo-a-passo para criar suas chaves de API com segurança
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 max-h-96 overflow-y-auto">
          <div className="space-y-3">
            <h3 className="font-semibold text-blue-400">1. Acesse sua conta Binance</h3>
            <p className="text-sm text-slate-300">
              • Faça login em <strong>binance.com</strong><br/>
              • Vá em <strong>Perfil</strong> → <strong>Segurança da API</strong>
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-blue-400">2. Crie uma nova API Key</h3>
            <p className="text-sm text-slate-300">
              • Clique em <strong>"Criar API"</strong><br/>
              • Escolha <strong>"Sistema de Trading"</strong><br/>
              • Digite um nome (ex: "Bot Trading")
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-blue-400">3. Configure as permissões</h3>
            <div className="bg-slate-700 p-3 rounded text-sm">
              <p className="font-semibold text-green-400 mb-2">✅ Habilite apenas:</p>
              <ul className="space-y-1 text-slate-300">
                <li>• <strong>Spot & Margin Trading</strong> (para trading)</li>
                <li>• <strong>Enable Reading</strong> (para ver saldo)</li>
              </ul>
              
              <p className="font-semibold text-red-400 mt-3 mb-2">❌ NÃO habilite:</p>
              <ul className="space-y-1 text-slate-300">
                <li>• <strong>Enable Withdrawals</strong> (saques)</li>
                <li>• <strong>Internal Transfer</strong> (transferências)</li>
              </ul>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-blue-400">4. Restrinja por IP (Recomendado)</h3>
            <p className="text-sm text-slate-300">
              • Configure para aceitar apenas seu IP atual<br/>
              • Isso adiciona uma camada extra de segurança
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-yellow-400">🔒 Dicas de Segurança</h3>
            <div className="bg-yellow-900/20 border border-yellow-500/30 p-3 rounded">
              <ul className="text-sm text-yellow-100 space-y-1">
                <li>• Use sempre a <strong>Testnet</strong> primeiro para testar</li>
                <li>• Comece com valores pequenos na conta real</li>
                <li>• Nunca compartilhe suas chaves com ninguém</li>
                <li>• Monitore regularmente sua atividade de trading</li>
                <li>• Desative a API quando não estiver usando</li>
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
          <h2 className="text-2xl font-bold text-white">Configuração da API Binance</h2>
          <p className="text-slate-400 mt-1">Configure suas chaves da API para conectar com a Binance</p>
        </div>
        <TutorialModal />
      </div>

      {/* Status da Conexão */}
      <Card className="bg-slate-800/50 border-slate-700">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-blue-400" />
              Status da Conexão
            </div>
            {serverStatus?.hasKeys && (
              <div className="flex gap-2">
                <Button
                  onClick={handleUpdateKeys}
                  disabled={isUpdatingKeys || isLoading}
                  variant="outline"
                  size="sm"
                  className="text-yellow-400 border-yellow-500 hover:bg-yellow-500/10"
                >
                  {isUpdatingKeys ? 'Atualizando...' : 'Trocar Chaves'}
                </Button>
                <Button
                  onClick={handleDeleteKeys}
                  disabled={isLoading}
                  variant="destructive"
                  size="sm"
                >
                  Remover Chaves
                </Button>
              </div>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Status Local */}
            <div className="flex items-center justify-between p-3 bg-slate-700/30 rounded">
              <div className="flex items-center gap-3">
                {apiKeys.connected ? (
                  <>
                    <CheckCircle className="h-5 w-5 text-green-400" />
                    <div>
                      <p className="font-medium text-green-400">Cliente: Conectado</p>
                      <p className="text-xs text-slate-400">
                        Última verificação: {apiKeys.lastTest ? new Date(apiKeys.lastTest).toLocaleString() : 'Nunca'}
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-red-400" />
                    <div>
                      <p className="font-medium text-red-400">Cliente: Não conectado</p>
                      <p className="text-xs text-slate-400">Configure suas chaves da API</p>
                    </div>
                  </>
                )}
              </div>
              <Badge variant={apiKeys.connected ? "default" : "destructive"}>
                {apiKeys.testnet ? 'Testnet' : 'Produção'}
              </Badge>
            </div>

            {/* Status Servidor */}
            <div className="flex items-center justify-between p-3 bg-slate-700/30 rounded">
              <div className="flex items-center gap-3">
                {serverStatus?.hasKeys ? (
                  <>
                    <CheckCircle className="h-5 w-5 text-green-400" />
                    <div>
                      <p className="font-medium text-green-400">Servidor: Chaves salvas</p>
                      <p className="text-xs text-slate-400">
                        {serverStatus.lastUpdate ? 
                          `Salvas: ${new Date(serverStatus.lastUpdate).toLocaleString()}` : 
                          'Data desconhecida'
                        }
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-yellow-400" />
                    <div>
                      <p className="font-medium text-yellow-400">Servidor: Sem chaves</p>
                      <p className="text-xs text-slate-400">Chaves não foram salvas no servidor</p>
                    </div>
                  </>
                )}
              </div>
              {serverStatus && (
                <Badge variant={serverStatus.hasKeys ? "default" : "secondary"}>
                  {serverStatus.hasKeys ? 
                    (serverStatus.isTestnet ? 'Testnet Salva' : 'Produção Salva') : 
                    'Não Salvas'
                  }
                </Badge>
              )}
            </div>

            {/* Sync Status */}
            {serverSync && (
              <Alert className="bg-blue-900/20 border-blue-500/30">
                <Info className="h-4 w-4" />
                <AlertDescription className="text-blue-400">
                  🔄 <strong>Sincronizado:</strong> Configurações carregadas do servidor automaticamente.
                </AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Formulário de Configuração */}
      <Card className="bg-slate-800/50 border-slate-700">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5 text-purple-400" />
            Chaves da API
          </CardTitle>
          <CardDescription className="text-slate-400">
            {serverStatus?.hasKeys ? 
              'Suas chaves estão salvas de forma segura no servidor com criptografia' :
              'Suas chaves serão salvas no servidor com criptografia após configuração'
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Modo Testnet */}
          <div className="flex items-center justify-between p-4 bg-slate-700/50 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="h-2 w-2 bg-blue-400 rounded-full"></div>
              <div>
                <Label className="font-medium">Modo Testnet</Label>
                <p className="text-xs text-slate-400">Use para testes sem risco (recomendado)</p>
              </div>
            </div>
            <Switch
              checked={localKeys.testnet}
              onCheckedChange={(checked) => 
                setLocalKeys(prev => ({ ...prev, testnet: checked }))
              }
            />
          </div>

          {/* API Key */}
          <div className="space-y-2">
            <Label htmlFor="apiKey">API Key</Label>
            <Input
              id="apiKey"
              type="text"
              placeholder="Cole sua API Key aqui..."
              value={localKeys.apiKey}
              onChange={(e) => setLocalKeys(prev => ({ ...prev, apiKey: e.target.value }))}
              className="bg-slate-700 border-slate-600 text-white"
            />
          </div>

          {/* Secret Key */}
          <div className="space-y-2">
            <Label htmlFor="secretKey">Secret Key</Label>
            <div className="relative">
              <Input
                id="secretKey"
                type={showSecretKey ? "text" : "password"}
                placeholder="Cole sua Secret Key aqui..."
                value={localKeys.secretKey}
                onChange={(e) => setLocalKeys(prev => ({ ...prev, secretKey: e.target.value }))}
                className="bg-slate-700 border-slate-600 text-white pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-1 top-1 h-8 w-8 p-0"
                onClick={() => setShowSecretKey(!showSecretKey)}
              >
                {showSecretKey ? 
                  <EyeOff className="h-4 w-4" /> : 
                  <Eye className="h-4 w-4" />
                }
              </Button>
            </div>
          </div>

          {/* Erros */}
          {errors.length > 0 && (
            <Alert className="bg-red-900/20 border-red-500/30">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <ul className="list-disc list-inside space-y-1">
                  {errors.map((error, index) => (
                    <li key={index} className="text-red-400">{error}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          {/* Resultado do Teste */}
          {testResult && (
            <Alert className={testResult === 'success' ? 
              "bg-green-900/20 border-green-500/30" : 
              "bg-red-900/20 border-red-500/30"
            }>
              {testResult === 'success' ? (
                <CheckCircle className="h-4 w-4" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              <AlertDescription className={
                testResult === 'success' ? "text-green-400" : "text-red-400"
              }>
                {testResult === 'success' ? 
                  "✅ Conexão estabelecida com sucesso! Suas chaves estão funcionando." :
                  "❌ Falha na conexão. Verifique suas chaves e tente novamente."
                }
              </AlertDescription>
            </Alert>
          )}

          {/* Botões */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <Button
              onClick={handleTestConnection}
              disabled={isLoading || isUpdatingKeys || !localKeys.apiKey || !localKeys.secretKey}
              variant="outline"
              className="flex-1"
            >
              {isLoading ? 'Testando...' : 'Testar Conexão'}
            </Button>
            
            {serverStatus?.hasKeys ? (
              <Button
                onClick={handleUpdateKeys}
                disabled={isLoading || isUpdatingKeys || !localKeys.apiKey || !localKeys.secretKey}
                className="flex-1 bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700"
              >
                {isUpdatingKeys ? 'Atualizando...' : 'Atualizar Chaves'}
              </Button>
            ) : (
              <Button
                onClick={handleSave}
                disabled={isLoading || isUpdatingKeys || !localKeys.apiKey || !localKeys.secretKey}
                className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              >
                {isLoading ? 'Salvando...' : 'Salvar no Servidor'}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Alerta de Segurança */}
      <Card className="bg-yellow-900/20 border-yellow-500/30">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-yellow-400 mt-0.5" />
            <div className="space-y-2">
              <h3 className="font-semibold text-yellow-400">Informações de Segurança</h3>
              <div className="text-sm text-yellow-200 space-y-2">
                <p>
                  🔒 <strong>Suas chaves são seguras:</strong> Elas são criptografadas e salvas no servidor 
                  da aplicação com segurança máxima, nunca expostas publicamente.
                </p>
                <p>
                  🧪 <strong>Use Testnet primeiro:</strong> Recomendamos sempre testar com a Testnet 
                  antes de usar a conta real.
                </p>
                <p>
                  ⚠️ <strong>Configure permissões limitadas:</strong> Habilite apenas trading, 
                  nunca saques ou transferências.
                </p>
              </div>
              
              <div className="flex gap-2 pt-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  className="border-yellow-500 text-yellow-400 hover:bg-yellow-500/10"
                  onClick={() => window.open('https://testnet.binance.vision', '_blank')}
                >
                  <ExternalLink className="h-3 w-3 mr-1" />
                  Testnet Binance
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  className="border-yellow-500 text-yellow-400 hover:bg-yellow-500/10"
                  onClick={() => window.open('https://binance.com/pt/my/settings/api-management', '_blank')}
                >
                  <ExternalLink className="h-3 w-3 mr-1" />
                  Gerenciar APIs
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};