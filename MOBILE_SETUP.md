# 📱 Guia de Configuração Mobile - AjeitaKi

Este guia explica como transformar a plataforma AjeitaKi em aplicativos nativos para iOS e Android usando Capacitor.

## 📋 Pré-requisitos

### Para iOS:
- macOS (necessário para desenvolvimento iOS)
- Xcode 14+ instalado
- CocoaPods instalado: `sudo gem install cocoapods`
- Conta Apple Developer (para publicar na App Store)

### Para Android:
- Android Studio instalado
- Java JDK 11+ instalado
- Variáveis de ambiente configuradas:
  - `ANDROID_HOME` apontando para o SDK do Android
  - `JAVA_HOME` apontando para o JDK

## 🚀 Instalação e Configuração

### 1. Instalar Dependências
```bash
npm install
```

### 2. Build para Mobile
```bash
npm run build:mobile
```

Este comando:
- Faz o build do Next.js em modo estático (export)
- Gera os arquivos na pasta `out/`

### 3. Sincronizar com Capacitor
```bash
npm run cap:sync
```

Este comando:
- Copia os arquivos web para as plataformas nativas
- Atualiza as dependências nativas
- Sincroniza plugins

## 📱 Adicionar Plataformas

### iOS
```bash
npx cap add ios
npm run cap:sync
```

### Android
```bash
npx cap add android
npm run cap:sync
```

## 🔨 Build e Execução

### iOS
```bash
# Build e abrir no Xcode
npm run mobile:ios

# Ou manualmente:
npm run build:mobile
npm run cap:sync
npx cap open ios
```

No Xcode:
1. Selecione um simulador ou dispositivo físico
2. Clique em "Run" (▶️) ou pressione `Cmd + R`
3. O app será instalado e executado

### Android
```bash
# Build e abrir no Android Studio
npm run mobile:android

# Ou manualmente:
npm run build:mobile
npm run cap:sync
npx cap open android
```

No Android Studio:
1. Aguarde o Gradle sync finalizar
2. Selecione um emulador ou dispositivo físico
3. Clique em "Run" (▶️) ou pressione `Shift + F10`
4. O app será instalado e executado

## 📦 Publicação

### iOS (App Store)

1. **Configurar Certificados:**
   - Abra o projeto no Xcode
   - Vá em "Signing & Capabilities"
   - Selecione seu Team e Bundle Identifier

2. **Arquivo de Configuração:**
   - Configure o `Info.plist` com as permissões necessárias
   - Adicione descrições de uso para câmera, localização, etc.

3. **Build para Produção:**
   - No Xcode: Product > Archive
   - Organizer > Distribute App
   - Siga o assistente para upload na App Store

### Android (Google Play Store)

1. **Gerar Keystore:**
   ```bash
   keytool -genkey -v -keystore ajeitaki-release.keystore -alias ajeitaki -keyalg RSA -keysize 2048 -validity 10000
   ```

2. **Configurar Gradle:**
   - Edite `android/app/build.gradle`
   - Configure signing configs com o keystore

3. **Build APK/AAB:**
   ```bash
   cd android
   ./gradlew assembleRelease  # Para APK
   ./gradlew bundleRelease    # Para AAB (recomendado)
   ```

4. **Upload na Play Store:**
   - Acesse Google Play Console
   - Crie novo app ou versão
   - Faça upload do AAB

## 🔧 Comandos Úteis

```bash
# Build apenas web (sem mobile)
npm run build

# Build para mobile
npm run build:mobile

# Sincronizar Capacitor
npm run cap:sync

# Atualizar Capacitor
npm run cap:update

# Copiar arquivos web
npm run cap:copy

# Abrir iOS no Xcode
npm run cap:ios

# Abrir Android no Android Studio
npm run cap:android

# Build completo e abrir iOS
npm run mobile:ios

# Build completo e abrir Android
npm run mobile:android
```

## 📝 Configurações Importantes

### Capacitor Config (`capacitor.config.ts`)
- `appId`: Identificador único do app (com.ajeitaki.app)
- `appName`: Nome do app
- `webDir`: Pasta com os arquivos web (out/)
- `server`: Configurações de servidor e navegação

### Permissões

O app solicita as seguintes permissões:
- **Câmera**: Para tirar fotos dos serviços
- **Localização**: Para encontrar profissionais próximos
- **Notificações**: Para receber atualizações

### Plugins Instalados

- `@capacitor/app`: Controle do ciclo de vida do app
- `@capacitor/camera`: Acesso à câmera
- `@capacitor/geolocation`: Localização GPS
- `@capacitor/keyboard`: Controle do teclado
- `@capacitor/push-notifications`: Notificações push
- `@capacitor/splash-screen`: Tela de splash
- `@capacitor/status-bar`: Barra de status
- `@capacitor/haptics`: Feedback háptico

## 🐛 Troubleshooting

### Erro: "Capacitor not found"
```bash
npm install @capacitor/core @capacitor/cli
```

### Erro: "Platform not found"
```bash
npx cap add ios
npx cap add android
npm run cap:sync
```

### Erro no build iOS: "Pod install failed"
```bash
cd ios/App
pod install
cd ../..
```

### Erro no build Android: "Gradle sync failed"
- Verifique se o Android SDK está instalado
- Verifique as variáveis de ambiente
- Tente: `cd android && ./gradlew clean`

### App não carrega no dispositivo
- Verifique se o build foi feito: `npm run build:mobile`
- Sincronize novamente: `npm run cap:sync`
- Limpe o cache: `npm run clean && npm run build:mobile`

## 📚 Recursos

- [Documentação Capacitor](https://capacitorjs.com/docs)
- [Documentação Next.js](https://nextjs.org/docs)
- [Guia iOS](https://capacitorjs.com/docs/ios)
- [Guia Android](https://capacitorjs.com/docs/android)

## ✅ Checklist de Publicação

### iOS
- [ ] Certificados configurados
- [ ] Bundle ID único
- [ ] Ícones e splash screen configurados
- [ ] Permissões descritas no Info.plist
- [ ] Testado em dispositivo físico
- [ ] Screenshots para App Store
- [ ] Descrição e keywords configuradas

### Android
- [ ] Keystore gerado e seguro
- [ ] Package name único
- [ ] Ícones e splash screen configurados
- [ ] Permissões no AndroidManifest.xml
- [ ] Testado em dispositivo físico
- [ ] Screenshots para Play Store
- [ ] Descrição e keywords configuradas

## 🎉 Pronto!

Agora você tem tudo configurado para transformar o AjeitaKi em apps nativos para iOS e Android!

