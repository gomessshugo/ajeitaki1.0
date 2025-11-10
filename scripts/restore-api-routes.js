#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const API_DIR = path.join(__dirname, '../src/app/api');
const TEMP_API_DIR = path.join(__dirname, '../src/app/_api_temp');

// Rotas dinâmicas que serão restauradas
const DYNAMIC_ROUTES = [
  { temp: path.join(__dirname, '../src/app/_temp_chat/[chatId]'), original: path.join(__dirname, '../src/app/chat/[chatId]') },
  { temp: path.join(__dirname, '../src/app/_temp_pedidos/[id]'), original: path.join(__dirname, '../src/app/pedidos/[id]') },
  { temp: path.join(__dirname, '../src/app/_temp_professional/jobs/[id]'), original: path.join(__dirname, '../src/app/professional/jobs/[id]') }
];

// Restaurar rotas de API
if (fs.existsSync(TEMP_API_DIR)) {
  if (fs.existsSync(API_DIR)) {
    fs.rmSync(API_DIR, { recursive: true, force: true });
  }
  fs.renameSync(TEMP_API_DIR, API_DIR);
  console.log('✅ Rotas de API restauradas');
}

// Restaurar rotas dinâmicas
DYNAMIC_ROUTES.forEach(({ temp, original }) => {
  if (fs.existsSync(temp)) {
    const originalDir = path.dirname(original);
    if (!fs.existsSync(originalDir)) {
      fs.mkdirSync(originalDir, { recursive: true });
    }
    if (fs.existsSync(original)) {
      fs.rmSync(original, { recursive: true, force: true });
    }
    fs.renameSync(temp, original);
    console.log(`✅ Rota dinâmica restaurada: ${path.basename(original)}`);
  }
});

// Limpar diretórios temporários vazios
const tempDirs = [
  path.join(__dirname, '../src/app/_temp_chat'),
  path.join(__dirname, '../src/app/_temp_pedidos'),
  path.join(__dirname, '../src/app/_temp_professional')
];

tempDirs.forEach(dir => {
  if (fs.existsSync(dir)) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch (e) {
      // Ignorar erros
    }
  }
});

console.log('✅ Todas as rotas restauradas');

