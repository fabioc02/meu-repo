import { NextRequest, NextResponse } from 'next/server';
import { writeFileSync, readFileSync, existsSync, unlinkSync } from 'fs';
import { join } from 'path';
import crypto from 'crypto';

// Caminho para o arquivo .env no servidor
const ENV_PATH = join(process.cwd(), '.env.local');

// Chave de criptografia (em produção, use uma variável de ambiente)
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-key-change-in-production-123456';

// Função para criptografar
function encrypt(text: string): string {
  const cipher = crypto.createCipher('aes192', ENCRYPTION_KEY);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return encrypted;
}

// Função para descriptografar
function decrypt(encryptedText: string): string {
  try {
    const decipher = crypto.createDecipher('aes192', ENCRYPTION_KEY);
    let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch {
    return '';
  }
}

// Função para ler o arquivo .env atual
function readEnvFile(): Record<string, string> {
  if (!existsSync(ENV_PATH)) {
    return {};
  }
  
  try {
    const content = readFileSync(ENV_PATH, 'utf8');
    const env: Record<string, string> = {};
    
    content.split('\n').forEach(line => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        const [key, ...valueParts] = trimmed.split('=');
        if (key && valueParts.length > 0) {
          env[key.trim()] = valueParts.join('=').trim();
        }
      }
    });
    
    return env;
  } catch (error) {
    console.error('Erro ao ler arquivo .env:', error);
    return {};
  }
}

// Função para escrever o arquivo .env
function writeEnvFile(env: Record<string, string>) {
  try {
    const content = Object.entries(env)
      .map(([key, value]) => `${key}=${value}`)
      .join('\n');
    
    writeFileSync(ENV_PATH, content, 'utf8');
    console.log('🔐 Arquivo .env.local atualizado no servidor');
  } catch (error) {
    console.error('Erro ao escrever arquivo .env:', error);
    throw error;
  }
}

// POST - Salvar chaves API no servidor
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { apiKey, secretKey, testnet } = body;

    // Validação básica
    if (!apiKey || !secretKey) {
      return NextResponse.json(
        { success: false, error: 'API Key e Secret Key são obrigatórias' },
        { status: 400 }
      );
    }

    if (apiKey.length < 20 || secretKey.length < 20) {
      return NextResponse.json(
        { success: false, error: 'Chaves muito curtas (mínimo 20 caracteres)' },
        { status: 400 }
      );
    }

    // Ler arquivo .env atual
    const currentEnv = readEnvFile();

    // Criptografar as chaves antes de salvar
    const encryptedApiKey = encrypt(apiKey);
    const encryptedSecretKey = encrypt(secretKey);

    // Atualizar as variáveis de ambiente
    currentEnv['BINANCE_API_KEY'] = encryptedApiKey;
    currentEnv['BINANCE_SECRET_KEY'] = encryptedSecretKey;
    currentEnv['BINANCE_TESTNET'] = testnet ? 'true' : 'false';
    currentEnv['USE_MOCK_DATA'] = 'false';
    currentEnv['MODE'] = 'live';
    currentEnv['ENVIRONMENT'] = 'production';
    currentEnv['BINANCE_SANDBOX'] = 'false';
    currentEnv['API_KEYS_CONFIGURED'] = 'true';
    currentEnv['LAST_API_UPDATE'] = new Date().toISOString();

    // Salvar arquivo .env
    writeEnvFile(currentEnv);

    console.log('🚀 Chaves API salvas no servidor com segurança');
    console.log(`📊 Modo: ${testnet ? 'Testnet' : 'Produção'}`);
    
    return NextResponse.json({
      success: true,
      message: 'Chaves API salvas com segurança no servidor',
      mode: testnet ? 'testnet' : 'production',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Erro ao salvar chaves API:', error);
    return NextResponse.json(
      { success: false, error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}

// GET - Verificar status das chaves no servidor
export async function GET() {
  try {
    const currentEnv = readEnvFile();
    
    const hasKeys = !!(currentEnv['BINANCE_API_KEY'] && currentEnv['BINANCE_SECRET_KEY']);
    const isTestnet = currentEnv['BINANCE_TESTNET'] === 'true';
    const isConfigured = currentEnv['API_KEYS_CONFIGURED'] === 'true';
    const lastUpdate = currentEnv['LAST_API_UPDATE'];

    // Se há chaves, tentar descriptografar para validar
    let keysValid = false;
    if (hasKeys) {
      try {
        const decryptedApiKey = decrypt(currentEnv['BINANCE_API_KEY']);
        const decryptedSecretKey = decrypt(currentEnv['BINANCE_SECRET_KEY']);
        keysValid = decryptedApiKey.length >= 20 && decryptedSecretKey.length >= 20;
      } catch (error) {
        console.error('Erro ao validar chaves:', error);
        keysValid = false;
      }
    }

    return NextResponse.json({
      hasKeys,
      keysValid,
      isConfigured,
      isTestnet,
      lastUpdate,
      mode: isTestnet ? 'testnet' : 'production'
    });

  } catch (error) {
    console.error('Erro ao verificar status:', error);
    return NextResponse.json(
      { hasKeys: false, keysValid: false, isConfigured: false },
      { status: 500 }
    );
  }
}

// DELETE - Remover chaves API do servidor
export async function DELETE() {
  try {
    const currentEnv = readEnvFile();

    // Remover chaves API e configurações relacionadas
    delete currentEnv['BINANCE_API_KEY'];
    delete currentEnv['BINANCE_SECRET_KEY'];
    delete currentEnv['BINANCE_TESTNET'];
    delete currentEnv['API_KEYS_CONFIGURED'];
    delete currentEnv['LAST_API_UPDATE'];

    // Definir modo mock
    currentEnv['USE_MOCK_DATA'] = 'true';
    currentEnv['MODE'] = 'demo';
    currentEnv['ENVIRONMENT'] = 'development';

    // Se não há mais variáveis, remover o arquivo
    const relevantKeys = Object.keys(currentEnv).filter(key => 
      !key.startsWith('NEXT_') && key !== 'NODE_ENV'
    );

    if (relevantKeys.length === 0) {
      if (existsSync(ENV_PATH)) {
        unlinkSync(ENV_PATH);
        console.log('🗑️ Arquivo .env.local removido (estava vazio)');
      }
    } else {
      writeEnvFile(currentEnv);
      console.log('🔄 Chaves API removidas do servidor');
    }

    return NextResponse.json({
      success: true,
      message: 'Chaves API removidas com sucesso',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Erro ao remover chaves:', error);
    return NextResponse.json(
      { success: false, error: 'Erro ao remover chaves' },
      { status: 500 }
    );
  }
}

// PUT - Atualizar chaves existentes
export async function PUT(request: NextRequest) {
  try {
    // Primeiro, remover as chaves antigas
    await DELETE();
    
    // Depois, adicionar as novas
    const result = await POST(request);
    
    const resultData = await result.json();
    
    if (resultData.success) {
      return NextResponse.json({
        ...resultData,
        message: 'Chaves API atualizadas com sucesso'
      });
    }
    
    return result;

  } catch (error) {
    console.error('Erro ao atualizar chaves:', error);
    return NextResponse.json(
      { success: false, error: 'Erro ao atualizar chaves' },
      { status: 500 }
    );
  }
}