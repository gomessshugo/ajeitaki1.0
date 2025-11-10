#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const API_DIR = path.join(__dirname, '../src/app/api');
const TEMP_API_DIR = path.join(__dirname, '../src/app/_api_temp');

// Rotas dinâmicas que serão movidas temporariamente
const DYNAMIC_ROUTES = [
  path.join(__dirname, '../src/app/chat/[chatId]'),
  path.join(__dirname, '../src/app/pedidos/[id]'),
  path.join(__dirname, '../src/app/professional/jobs/[id]')
];

// Mover rotas de API para pasta temporária
if (fs.existsSync(API_DIR)) {
  if (fs.existsSync(TEMP_API_DIR)) {
    fs.rmSync(TEMP_API_DIR, { recursive: true, force: true });
  }
  fs.renameSync(API_DIR, TEMP_API_DIR);
  console.log('✅ Rotas de API movidas para pasta temporária');
}

// Mover rotas dinâmicas problemáticas
DYNAMIC_ROUTES.forEach(route => {
  const tempRoute = route.replace('/src/app/', '/src/app/_temp_');
  if (fs.existsSync(route)) {
    const tempDir = path.dirname(tempRoute);
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
    if (fs.existsSync(tempRoute)) {
      fs.rmSync(tempRoute, { recursive: true, force: true });
    }
    fs.renameSync(route, tempRoute);
    console.log(`✅ Rota dinâmica movida: ${path.basename(route)}`);
  }
});

console.log('✅ Build mobile preparado');

