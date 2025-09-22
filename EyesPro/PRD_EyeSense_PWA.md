# Product Requirements Document (PRD): EyeSense Progressive Web App (PWA)

* **Document Version:** 2.0 (Web Pivot)
* **Date:** 18 de Setembro de 2025
* **Author:** Gemini AI (Product Manager)
* **Status:** In Kick-off

---

### 1. Introdução

#### 1.1. Visão do Produto
O EyeSense é um **Aplicativo Web Progressivo (PWA)** que visa democratizar o acesso a uma triagem oftalmológica primária. Acessível via qualquer navegador moderno em qualquer dispositivo (celular, tablet ou desktop), ele utilizará a câmera e algoritmos de Inteligência Artificial no navegador para fornecer uma estimativa da refração ocular do usuário (SPH, CYL, AXIS).

#### 1.2. Declaração de Pivô Técnico
Esta versão do PRD adapta o projeto EyeSense para a plataforma web, priorizando **acessibilidade universal e distribuição instantânea**. A principal mudança técnica é a **remoção da dependência da técnica de fotorefração**, devido à impossibilidade de controlar o flash (LED) do celular de forma confiável via navegador. O novo foco algorítmico será na **análise do reflexo corneano (imagens de Purkinje)** utilizando a luz ambiente capturada pela câmera.

### 2. Metas e Métricas de Sucesso

* **Meta Primária:** Oferecer uma triagem ocular **altamente acessível**, que possa ser completada em menos de 2 minutos a partir de um simples link, sem necessidade de instalação.
* **Meta Secundária:** Validar o interesse do mercado por uma ferramenta de triagem baseada na web e coletar dados anônimos para refinar o modelo de IA focado em análise com luz ambiente.
* **Métricas de Sucesso:**
    * Taxa de conclusão do teste > 60%.
    * Número de usuários que "instalam" o PWA na tela inicial.
    * Tráfego orgânico via buscadores (SEO) e taxa de compartilhamento do link.
    * Acima de 10.000 testes anônimos enviados ao backend no primeiro trimestre pós-lançamento.

### 3. User Stories (Histórias de Usuário)

* **US-01 (Onboarding):** Como um **novo usuário**, eu quero entender o propósito e as limitações do aplicativo e consentir com o uso da câmera e a política de privacidade, para que eu possa usar o app com confiança e segurança.
* **US-02 (Calibração):** Como um **usuário**, eu quero receber instruções claras e interativas sobre como posicionar meu rosto, para garantir que a captura da imagem seja da mais alta qualidade possível.
* **US-03 (Captura):** Como um **usuário**, eu quero que o aplicativo me forneça feedback em tempo real durante a captura, para que eu possa fazer ajustes e concluir o teste com sucesso.
* **US-04 (Resultados):** Como um **usuário**, eu quero ver meus resultados de refração de forma simples e visual, para que eu possa entender minha condição ocular potencial sem precisar de conhecimento técnico.
* **US-05 (Educação):** Como um **usuário**, eu quero receber informações sobre saúde ocular e ter a opção de encontrar um profissional, para que eu possa tomar os próximos passos de forma informada.

### 4. Especificações Técnicas e Arquitetura

* **Plataforma:** Web (Navegadores modernos em Desktop e Mobile - Chrome, Safari, Firefox).
* **Frontend:** Framework JavaScript **React.js (com Next.js)**, HTML5, CSS3.
* **Modelo IA:** **TensorFlow.js (TF.js)**, com processamento 100% no cliente (browser).
* **Experiência "App":** PWA (Progressive Web App) com Service Workers para cache offline e Web App Manifest para "instalação".
* **Backend:** Supabase (PostgreSQL, Storage, Auth).
* **Hospedagem:** Vercel ou Netlify.

### 5. Configuração do Ambiente de Desenvolvimento (VSCode)

#### 5.1. Pré-requisitos
* [Node.js](https://nodejs.org/) (versão LTS) e gerenciador de pacotes (npm ou yarn).
* Conta no [Supabase](https://supabase.com/).

#### 5.2. Extensões Recomendadas para VSCode
* `ESLint`: Para análise estática de código.
* `Prettier - Code formatter`: Para formatação automática de código.
* `GitLens`: Para uma melhor visualização do histórico do Git.
* `PostgreSQL` (by Chris Buckett): Para gerenciar o banco de dados Supabase.
* `npm IntelliSense`: Para autocompletar importações de pacotes npm.

#### 5.3. Inicialização do Projeto
1.  **Backend (Supabase):** (Mesmo processo anterior, via CLI do Supabase).
2.  **Frontend (React/Next.js):** No seu terminal (dentro do VSCode):
    ```bash
    # Cria um novo projeto Next.js (que inclui React)
    npx create-next-app@latest eyesense-web --typescript

    # Navegue para a pasta do projeto
    cd eyesense-web

    # Instale as dependências necessárias
    npm install @tensorflow/tfjs @supabase/supabase-js
    ```

### 6. Guia de Implementação Detalhada por Módulo

#### 6.1. Estrutura Base e Configuração
* **Estrutura de Pastas (Next.js):**
    ```
    eyesense-web/
    ├── pages/          # Rotas do app (index.js, results.js)
    ├── components/     # Componentes React reutilizáveis (CameraFeed.jsx, ResultCard.jsx)
    ├── public/         # Arquivos estáticos (manifest.json, icons, favicon.ico)
    ├── services/       # Lógica de negócio (CameraService.js, SupabaseService.js, MLService.js)
    └── hooks/          # Custom Hooks (useCamera.js)
    ```
* **Ação:** Configure o `manifest.json` e o `Service Worker` básico no diretório `public/` para habilitar a funcionalidade PWA.

#### 6.2. Módulo 1: Onboarding (US-01)
* **Arquivos:** `pages/index.js`, `components/OnboardingFlow.jsx`.
* **Lógica:**
    * Use um componente de carrossel (ex: `swiper.js`) para as telas de apresentação.
    * Use o estado do React (`useState`) para gerenciar a aceitação dos termos.
    * Armazene a conclusão do onboarding no `localStorage` do navegador.
    * A solicitação de permissão da câmera (`navigator.mediaDevices.getUserMedia()`) deve ser feita ao final do fluxo.

#### 6.3. Módulo 2: Câmera, Calibração e Análise (US-02, US-03)
* **Arquivos:** `components/CameraFeed.jsx`, `services/MLService.js`, `hooks/useCamera.js`.
* **Lógica (`useCamera.js`):**
    * Um custom hook que gerencia o stream da API `getUserMedia`.
    * Renderiza o stream em uma tag `<video>`.
    * Periodicamente (ex: a cada 200ms), desenha o frame atual do vídeo em uma tag `<canvas>` (que pode estar oculta).
* **Estimativa de Distância:**
    * No `MLService.js`, carregue um modelo pré-treinado do TensorFlow.js para detecção de face (ex: `face-landmarks-detection`).
    * Execute o detector de face no `<canvas>`. Com as coordenadas dos olhos, calcule a distância em pixels entre eles.
    * Use uma fórmula de semelhança de triângulos para **estimar** a distância real do usuário à câmera. Forneça feedback ("Aproxime-se", "Afaste-se") com base nessa estimativa.
* **Análise de Refração:**
    * Quando a calibração estiver correta, capture um frame de alta qualidade do `<canvas>`.
    * Passe os dados da imagem (`ImageData`) para o seu modelo principal do EyeSense (carregado via `TF.js`).
    * O modelo, treinado para análise de reflexo corneano, retornará a predição (SPH, CYL, AXIS).

#### 6.4. Módulo 3: Resultados e Backend (US-04, US-05)
* **Arquivos:** `pages/results.js`, `services/SupabaseService.js`.
* **Lógica:**
    * A página de resultados receberá a predição como propriedade e a exibirá em componentes visuais.
    * `SupabaseService.js` conterá uma função `uploadAnonymousResult` que usa a biblioteca `supabase-js` (via `fetch`) para enviar os dados anônimos.
* **Especificação da API (Supabase):**
    * A especificação do endpoint, headers e body do JSON permanece **idêntica** à do PRD nativo.

### 7. Modelo de Dados e Privacidade (Supabase)
*(Esta seção permanece idêntica à do PRD nativo, pois a estrutura do banco de dados não muda.)*

### 8. Roadmap de Desenvolvimento (Sprints)

* **Sprint 1 (2 semanas): Fundação Web e Onboarding**
    * Configurar o projeto Next.js, Supabase e o deploy inicial na Vercel.
    * Desenvolver todos os componentes de UI estáticos e o fluxo de Onboarding (US-01).
* **Sprint 2 (3 semanas): Câmera e IA**
    * Integrar a API `getUserMedia` para exibir o feed da câmera.
    * Implementar a lógica de calibração com **estimativa de distância** via detecção facial (US-02).
    * Carregar e executar o modelo TF.js principal no `canvas` (US-03).
* **Sprint 3 (2 semanas): Resultados e Backend**
    * Conectar a saída do modelo à tela de resultados (US-04).
    * Implementar a chamada à API do Supabase para envio de dados anônimos.
    * Criar a página de educação (US-05).
* **Sprint 4 (2 semanas): PWA, Testes e Lançamento**
    * Implementar o Service Worker para cache offline e funcionalidade PWA completa.
    * Realizar testes de compatibilidade em múltiplos navegadores (Chrome/Android, Safari/iOS, Firefox/Desktop).
    * Otimizações de performance e SEO. Lançamento público.

### Apêndice A: Links e Recursos

* **Protótipo Figma:** `[Link para o protótipo interativo do Figma aqui]`
* **Documentação TensorFlow.js:** `https://www.tensorflow.org/js/`
* **Documentação Next.js:** `https://nextjs.org/docs`
* **Documentação Web APIs (MDN):** `https://developer.mozilla.org/en-US/docs/Web/API/Navigator/mediaDevices`
* **Documentação Supabase.js:** `https://supabase.com/docs/library/js/`