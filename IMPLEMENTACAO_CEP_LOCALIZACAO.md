# 📍 Implementação de CEP, Localização e Geolocalização

## ✅ Funcionalidades Implementadas

### 1. **Serviço de CEP** (`src/services/cep.ts`)
- ✅ Busca de endereço via API ViaCEP
- ✅ Validação de formato de CEP
- ✅ Formatação automática (00000-000)
- ✅ Busca de coordenadas (lat/lng) a partir do endereço
- ✅ Função completa que retorna endereço + coordenadas

**Funções principais:**
- `fetchCEP(cep: string)` - Busca dados do CEP
- `fetchCEPWithCoordinates(cep: string)` - Busca CEP + coordenadas
- `validateCEP(cep: string)` - Valida formato
- `formatCEP(cep: string)` - Formata para exibição
- `applyCEPMask(value: string)` - Aplica máscara enquanto digita
- `getCoordinatesFromAddress()` - Obtém coordenadas do endereço

### 2. **Serviço de Localização** (`src/services/location.ts`)
- ✅ Cálculo de distância entre dois pontos (Haversine)
- ✅ Formatação de distância (km ou metros)
- ✅ Verificação se ponto está dentro de raio
- ✅ Busca de pontos dentro de um raio
- ✅ Validação de coordenadas

**Funções principais:**
- `calculateDistance(point1, point2)` - Calcula distância em km
- `formatDistance(distance)` - Formata para exibição
- `isWithinRadius(center, point, radiusKm)` - Verifica se está no raio
- `findPointsWithinRadius()` - Busca pontos próximos

### 3. **Máscara de CEP** (`src/utils/cepMask.ts`)
- ✅ Aplicação automática de máscara (00000-000)
- ✅ Validação de CEP completo
- ✅ Hook para uso em inputs

### 4. **Integração no Formulário de Pedidos** (`src/app/request-service/page.tsx`)
- ✅ Campo CEP com máscara automática
- ✅ Busca automática de endereço ao completar CEP
- ✅ Preenchimento automático de rua, cidade e estado
- ✅ Botão para usar geolocalização do usuário
- ✅ Busca de coordenadas do endereço
- ✅ Salvamento de coordenadas no pedido
- ✅ Select de estados brasileiros completo
- ✅ Validação e feedback visual

### 5. **Integração no Perfil** (`src/app/perfil/page.tsx`)
- ✅ Campo CEP com máscara e busca automática
- ✅ Campos separados: CEP, Endereço, Cidade, Estado
- ✅ Select de estados brasileiros
- ✅ Busca automática ao preencher CEP
- ✅ Salvamento completo do endereço

### 6. **Filtro por Localização** (`src/services/serviceRequests.ts`)
- ✅ Filtro de pedidos por proximidade (raio de 50km)
- ✅ Cálculo de distância para cada pedido
- ✅ Ordenação por distância (mais próximo primeiro)
- ✅ Exibição de distância nos pedidos

### 7. **Exibição de Distância** 
- ✅ Dashboard do Profissional - mostra distância dos pedidos
- ✅ Página de Trabalhos - mostra distância dos pedidos
- ✅ Formatação amigável (ex: "2.5 km" ou "150 m")

## 🔧 Como Funciona

### **Fluxo de CEP:**
1. Usuário digita CEP no campo
2. Máscara é aplicada automaticamente (00000-000)
3. Quando CEP está completo (8 dígitos), busca automática na ViaCEP
4. Endereço é preenchido automaticamente (rua, cidade, estado)
5. Coordenadas são buscadas usando Nominatim (OpenStreetMap)
6. Tudo é salvo no Firestore

### **Fluxo de Geolocalização:**
1. Usuário clica no botão "Usar minha localização"
2. Navegador solicita permissão de localização
3. Coordenadas são obtidas (lat/lng)
4. Reverse geocoding converte coordenadas em endereço
5. Campos são preenchidos automaticamente
6. Coordenadas são salvas no pedido

### **Filtro por Proximidade:**
1. Profissional tem localização salva
2. Ao buscar pedidos, calcula distância de cada um
3. Filtra apenas pedidos dentro de 50km
4. Ordena por distância (mais próximo primeiro)
5. Exibe distância ao lado do endereço

## 📋 APIs Utilizadas

1. **ViaCEP** - Busca de endereço por CEP
   - URL: `https://viacep.com.br/ws/{cep}/json/`
   - Gratuita, sem autenticação

2. **Nominatim (OpenStreetMap)** - Geocoding e Reverse Geocoding
   - Geocoding: `https://nominatim.openstreetmap.org/search`
   - Reverse: `https://nominatim.openstreetmap.org/reverse`
   - Gratuita, requer User-Agent

## 🎯 Próximos Passos (Opcional)

- [ ] Integração com Google Maps API (se necessário)
- [ ] Cache de buscas de CEP
- [ ] Histórico de endereços do usuário
- [ ] Mapa interativo para seleção de localização
- [ ] Notificações de pedidos próximos
- [ ] Filtro de raio configurável pelo profissional

## 📝 Notas

- Todas as APIs utilizadas são gratuitas
- Coordenadas são opcionais (pedidos sem coordenadas ainda aparecem)
- Distância é calculada em tempo real
- Máscara de CEP funciona em tempo real enquanto digita
- Validação de CEP acontece automaticamente

