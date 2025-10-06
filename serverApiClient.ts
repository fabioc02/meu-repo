// Cliente para comunicação com APIs do servidor
interface ApiKeysConfig {
  apiKey: string;
  secretKey: string;
  testnet: boolean;
}

interface ServerApiResponse {
  success: boolean;
  message?: string;
  error?: string;
  timestamp?: string;
  mode?: 'testnet' | 'production';
}

interface ServerStatusResponse {
  hasKeys: boolean;
  keysValid: boolean;
  isConfigured: boolean;
  isTestnet: boolean;
  lastUpdate?: string;
  mode: 'testnet' | 'production';
}

class ServerApiClient {
  private baseUrl = '/api/config';

  // Salvar chaves API no servidor
  async saveApiKeys(config: ApiKeysConfig): Promise<ServerApiResponse> {
    try {
      console.log('🔐 Enviando chaves API para o servidor...');
      
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(config),
      });

      const result = await response.json();
      
      if (result.success) {
        console.log('✅ Chaves API salvas no servidor com sucesso');
        console.log(`📊 Modo: ${result.mode}`);
      } else {
        console.error('❌ Erro ao salvar chaves:', result.error);
      }
      
      return result;
    } catch (error) {
      console.error('❌ Erro de rede ao salvar chaves:', error);
      return {
        success: false,
        error: 'Erro de conexão com o servidor'
      };
    }
  }

  // Verificar status das chaves no servidor
  async getServerStatus(): Promise<ServerStatusResponse> {
    try {
      console.log('🔍 Verificando status das chaves no servidor...');
      
      const response = await fetch(this.baseUrl, {
        method: 'GET',
      });

      const result = await response.json();
      
      if (result.hasKeys) {
        console.log(`✅ Chaves encontradas no servidor (${result.mode})`);
        console.log(`📅 Última atualização: ${result.lastUpdate || 'Desconhecida'}`);
      } else {
        console.log('⚠️ Nenhuma chave encontrada no servidor');
      }
      
      return result;
    } catch (error) {
      console.error('❌ Erro ao verificar status:', error);
      return {
        hasKeys: false,
        keysValid: false,
        isConfigured: false,
        isTestnet: false,
        mode: 'testnet'
      };
    }
  }

  // Remover chaves API do servidor
  async deleteApiKeys(): Promise<ServerApiResponse> {
    try {
      console.log('🗑️ Removendo chaves API do servidor...');
      
      const response = await fetch(this.baseUrl, {
        method: 'DELETE',
      });

      const result = await response.json();
      
      if (result.success) {
        console.log('✅ Chaves API removidas do servidor com sucesso');
      } else {
        console.error('❌ Erro ao remover chaves:', result.error);
      }
      
      return result;
    } catch (error) {
      console.error('❌ Erro de rede ao remover chaves:', error);
      return {
        success: false,
        error: 'Erro de conexão com o servidor'
      };
    }
  }

  // Atualizar chaves existentes
  async updateApiKeys(config: ApiKeysConfig): Promise<ServerApiResponse> {
    try {
      console.log('🔄 Atualizando chaves API no servidor...');
      
      const response = await fetch(this.baseUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(config),
      });

      const result = await response.json();
      
      if (result.success) {
        console.log('✅ Chaves API atualizadas no servidor com sucesso');
        console.log(`📊 Novo modo: ${result.mode}`);
      } else {
        console.error('❌ Erro ao atualizar chaves:', result.error);
      }
      
      return result;
    } catch (error) {
      console.error('❌ Erro de rede ao atualizar chaves:', error);
      return {
        success: false,
        error: 'Erro de conexão com o servidor'
      };
    }
  }

  // Sincronizar status do servidor com o cliente
  async syncWithServer(): Promise<{
    serverHasKeys: boolean;
    serverConfig?: {
      isTestnet: boolean;
      lastUpdate?: string;
    };
  }> {
    try {
      const status = await this.getServerStatus();
      
      return {
        serverHasKeys: status.hasKeys && status.keysValid,
        serverConfig: status.hasKeys ? {
          isTestnet: status.isTestnet,
          lastUpdate: status.lastUpdate
        } : undefined
      };
    } catch (error) {
      console.error('❌ Erro ao sincronizar com servidor:', error);
      return {
        serverHasKeys: false
      };
    }
  }
}

// Instância singleton do cliente
export const serverApiClient = new ServerApiClient();

// Tipos exportados para uso em outros arquivos
export type { ApiKeysConfig, ServerApiResponse, ServerStatusResponse };