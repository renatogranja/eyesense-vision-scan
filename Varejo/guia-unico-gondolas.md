
# 📦 Guia Único — App de Auditoria de Gôndolas (Node.js + React Native/Expo)

> Data: 2025-09-14 — Autor: Renato Granja (@bocanight)  
> Stack: **Backend Node.js (TypeScript + Express + Prisma + PostgreSQL + Redis + S3)** · **Mobile React Native (Expo)** · **OCR/VC via serviços desacoplados**  

Este documento **único** reúne PRD, arquitetura, backlog, modelos, **especificação de APIs**, **prompts de IA**, **estruturas de pastas**, e **boilerplates executáveis** (código em blocos) para iniciar o projeto no VSCode sem depender de outros arquivos. Copie/cole os trechos conforme indicado.

---

## 1) Visão & Contexto

**Objetivo:** Aplicativo móvel para promotores capturarem imagens de gôndolas no PDV, com análise automática (visão + OCR) de:
- **Planograma** (aderência ao layout ideal)
- **Rupturas** (SKU esperado ausente)
- **Preços** (OCR de etiquetas)
- **Share de espaço** (por frentes e evolução p/ cm lineares)
- **Validades** (quando visíveis)
- **Concorrência** (marcas externas)

**Papéis:**
- **Promotor**: check-in geolocalizado, captura de gôndolas, revisão e correção.
- **Supervisor**: indicadores detalhados por promotor/loja/visita; auditoria por confiança; exportações.
- **Gerente da loja**: relatórios gerenciais e alertas configuráveis.

**Escopo inicial:** 100 promotores · 5 supervisores · 100 lojas (escalável).  
**Fonte de verdade do planograma:** **Gôndola Virtual** cadastrada no sistema (JSON versionado).  
**Integrações/saídas:** Exportações CSV/JSON e webhooks para ERP/CRM/BI.

---

## 2) Fases e Roadmap

1. **MVP Base**
   - App (login, check-in com GPS, captura assistida, fila offline).
   - Backend (auth JWT, CRUDs principais, upload para S3, fila de jobs, processamento OCR/VC assíncrono).
   - Dashboard inicial (relatórios simples via exports).
2. **Supervisão & Auditoria**
   - Painel supervisor, fila de baixa confiança, aprovações/ajustes com trilha.
3. **Relatórios & Alertas**
   - Síntese por visita/período, alertas configuráveis (ruptura/aderência/preço).
4. **Escala & Integrações**
   - Multi-cliente, webhooks, tuning de modelos e métricas.

---

## 3) Arquitetura (alto nível)

```mermaid
flowchart TD
    App[App RN/Expo] -- REST/JWT --> API[API Node/Express]
    App -- Upload img --> S3[(Storage S3)]
    API -- Enfileira --> Q[Fila Redis/BullMQ]
    Q --> OCR[Serviço OCR]
    Q --> VC[Serviço Visão]
    OCR --> DB[(PostgreSQL)]
    VC --> DB
    API --> DB
    API --> Exports[CSV/JSON/Webhooks]
```

**Decisões:** processamento pesado na **nuvem** (devices modestos), fila com **BullMQ/Redis**, **Prisma + PostgreSQL**, **S3** para imagens, **JWT + RBAC**. Offline-first no app com **AsyncStorage/SQLite**.

---

## 4) Modelo de Dados (Prisma)

> Cole o schema abaixo em `prisma/schema.prisma` quando criar o backend.

```prisma
// prisma/schema.prisma
generator client {{ provider = "prisma-client-js" }}
datasource db {{ provider = "postgresql", url = env("DATABASE_URL") }}

enum Role {{ PROMOTOR, SUPERVISOR, GERENTE, ADMIN }}

model User {{
  id           String  @id @default(cuid())
  email        String  @unique
  passwordHash String
  name         String
  role         Role    @default(PROMOTOR)
  supervisorId String?
  supervisor   User?   @relation("SupervisorPromotores", fields: [supervisorId], references: [id])
  promotores   User[]  @relation("SupervisorPromotores")
  createdAt    DateTime @default(now())
}}

model Store {{
  id        String  @id @default(cuid())
  name      String
  address   String?
  latitude  Float?
  longitude Float?
  createdAt DateTime @default(now())
}}

model Planogram {{
  id        String   @id @default(cuid())
  storeId   String?
  store     Store?   @relation(fields: [storeId], references: [id])
  category  String
  json      Json     // definição da gôndola virtual
  version   Int      @default(1)
  active    Boolean  @default(true)
  createdAt DateTime @default(now())
}}

model Visit {{
  id         String   @id @default(cuid())
  promoterId String
  promoter   User     @relation(fields: [promoterId], references: [id])
  storeId    String
  store      Store    @relation(fields: [storeId], references: [id])
  checkinAt  DateTime @default(now())
  checkinLat Float?
  checkinLng Float?
  status     String   @default("OPEN") // OPEN, SYNCED, CLOSED
  startedAt  DateTime @default(now())
  endedAt    DateTime?
  Captures   Capture[]
}}

model Capture {{
  id        String   @id @default(cuid())
  visitId   String
  visit     Visit    @relation(fields: [visitId], references: [id])
  category  String
  imageUrl  String   // S3 URL
  qualityIssue Boolean @default(false)
  meta      Json?
  createdAt DateTime @default(now())
  Readings  Reading[]
}}

model Reading {{
  id          String   @id @default(cuid())
  captureId   String
  capture     Capture  @relation(fields: [captureId], references: [id])
  skuId       String?
  brand       String?
  faces       Int?     // frentes detectadas
  price       Float?
  priceConf   Float?
  productConf Float?
  expiry      String?
  bbox        Json?
  competitor  Boolean  @default(false)
  approvedBy  String?  // supervisor
  approvedAt  DateTime?
  createdAt   DateTime @default(now())
}}

model Discrepancy {{
  id         String   @id @default(cuid())
  captureId  String
  type       String   // ruptura, fora_de_posicao, preco_diff, etc
  severity   String   // baixa, media, alta
  payload    Json?
  createdAt  DateTime @default(now())
}}

model Correction {{
  id         String   @id @default(cuid())
  readingId  String
  authorId   String
  field      String
  oldValue   String?
  newValue   String?
  createdAt  DateTime @default(now())
}}
```

---

## 5) Especificação de API (OpenAPI-resumo)

> Rotas chave. Implemente com Express + Zod (validação).

```yaml
openapi: 3.0.0
info:
  title: Gondolas API
  version: 1.0.0
security:
  - bearerAuth: []
paths:
  /auth/login:
    post:
      summary: Login com email/senha
  /users/me:
    get:
      summary: Dados do usuário logado
  /stores:
    get: {{ summary: Listar lojas }}
    post: {{ summary: Criar loja (admin) }}
  /planograms:
    get: {{ summary: Listar planogramas }}
    post: {{ summary: Criar/atualizar planograma }}
  /visits:
    post: {{ summary: Criar visita (check-in) }}
    get: {{ summary: Listar visitas (filtros) }}
  /captures:
    post: {{ summary: Registrar captura e URL da imagem }}
  /process/queue:
    post: {{ summary: Enfileirar job OCR/VC para captura }}
  /readings/{captureId}:
    get: {{ summary: Leituras de uma captura }}
  /corrections:
    post: {{ summary: Registrar correção manual }}
  /reports/visit/{visitId}:
    get: {{ summary: Síntese por visita }}
  /exports/csv:
    get: {{ summary: Exportar CSV por período/filtro }}
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
```

---

## 6) Prompts de IA (Sistema/Tarefa/Correção/Síntese)

**Prompt de Sistema (serviço OCR/VC):**
```
Você é um serviço de visão computacional e OCR para varejo.
Entrada: imagem de gôndola, metadados (loja, categoria, planograma virtual).
Objetivos: detectar SKUs, contar frentes, estimar share, OCR de preço, checar planograma, rupturas, concorrência, validade se visível.
Responda JSON determinístico, com confidências e recomendações quando conf < 0.7. Sinalize quality_issue quando necessário.
```

**Entrada (tarefa por captura):**
```json
{
  "contexto": { "loja_id": "L-293", "categoria": "Cervejas", "planograma_esperado": { "version": 3 } },
  "imagem_uri": "s3://bucket/capturas/V-881/img_001.jpg",
  "parametros": { "ocr_preco": true, "limiar_confianca": 0.7 }
}
```

**Saída esperada (resumo):**
```json
{
  "quality_issue": false,
  "leituras": [{"sku_id":"SK-01","faces":3,"price":5.99,"priceConf":0.83,"productConf":0.91}],
  "concorrentes": [{"marca":"Marca Z","faces":4,"conf":0.88}],
  "planograma": {"aderencia":0.68,"violacoes":[{"tipo":"ruptura","sku_id":"SK-02"}]},
  "share": {"por_frentes": {"SK-01":0.27,"Marca Z":0.36,"Outros":0.37}}
}
```

**Correção (linguagem natural → ação):**
> “O SKU SK-02 tem 2 frentes e preço 6,49.”  
Resposta do orquestrador:
```json
{"acao":"aplicar_correcao","dados":{"sku_id":"SK-02","faces":2,"price":6.49},"nova_confianca_global":0.78}
```

**Síntese por visita:**
```json
{
  "kpis": {
    "share_espaco_categoria": {"Marca A":0.31,"Marca Z":0.36,"Outros":0.33},
    "rupturas": [{"sku_id":"SK-02"}],
    "aderencia_layout": 0.74,
    "preco_vs_ref": {"delta": -0.03}
  },
  "alertas": [{"tipo":"ruptura","severidade":"alta","mensagem":"Ruptura recorrente em SK-02"}]
}
```

---

## 7) Estrutura de Pastas (sugestão)

```
gondolas/
  backend/
  mobile/
  docs/
  .env.example
  README.md
```

---

## 8) Backend Node.js (TypeScript + Express + Prisma + BullMQ)

### 8.1 Comandos de setup
```bash
# criar pasta
mkdir -p gondolas/backend && cd gondolas/backend

# iniciar projeto
npm init -y
npm i express zod jsonwebtoken bcrypt js-cookie cors multer aws-sdk bullmq ioredis morgan pino pino-pretty
npm i -D typescript ts-node-dev @types/express @types/jsonwebtoken @types/cors @types/multer prisma @types/node

npx prisma init  # cole o schema da seção 4
# ajuste .env conforme abaixo, depois:
npx prisma migrate dev --name init
npx prisma generate
```

### 8.2 `.env.example` (copie para `.env` e ajuste)
```env
DATABASE_URL="postgresql://user:password@localhost:5432/gondolas"
JWT_SECRET="supersecret"
REDIS_URL="redis://localhost:6379"
S3_REGION="us-east-1"
S3_BUCKET="gondolas-bucket"
AWS_ACCESS_KEY_ID="..."
AWS_SECRET_ACCESS_KEY="..."
BASE_URL="http://localhost:4000"
```

### 8.3 `tsconfig.json`
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "dist",
    "rootDir": "src",
    "esModuleInterop": true,
    "strict": true,
    "skipLibCheck": true
  }
}
```

### 8.4 `package.json` scripts (adicione/ajuste)
```json
{
  "name": "gondolas-backend",
  "version": "1.0.0",
  "main": "dist/index.js",
  "type": "commonjs",
  "scripts": {
    "dev": "ts-node-dev --respawn --transpile-only src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js",
    "prisma:studio": "npx prisma studio"
  }
}
```

### 8.5 Código — `src/index.ts`
```ts
import express from "express";
import cors from "cors";
import morgan from "morgan";
import { json } from "express";
import { authRouter } from "./routes/auth";
import { userRouter } from "./routes/users";
import { storeRouter } from "./routes/stores";
import { planogramRouter } from "./routes/planograms";
import { visitRouter } from "./routes/visits";
import { captureRouter } from "./routes/captures";
import { exportRouter } from "./routes/exports";
import { ensureEnv } from "./utils/env";

ensureEnv();
const app = express();
app.use(cors());
app.use(morgan("dev"));
app.use(json({ limit: "10mb" }));

app.get("/health", (_req, res) => res.json({ ok: true }));

app.use("/auth", authRouter);
app.use("/users", userRouter);
app.use("/stores", storeRouter);
app.use("/planograms", planogramRouter);
app.use("/visits", visitRouter);
app.use("/captures", captureRouter);
app.use("/exports", exportRouter);

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`API listening on http://localhost:${port}`));
```

### 8.6 Utilitários — `src/utils/*`
```ts
// src/utils/env.ts
export function ensureEnv() {
  const required = ["DATABASE_URL","JWT_SECRET","S3_REGION","S3_BUCKET"];
  const missing = required.filter(k => !process.env[k]);
  if (missing.length) throw new Error("Missing env: " + missing.join(", "));
}

// src/utils/jwt.ts
import jwt from "jsonwebtoken";
export const signJwt = (payload: object) => jwt.sign(payload, process.env.JWT_SECRET!, { expiresIn: "7d" });
export const verifyJwt = <T=any>(token: string) => jwt.verify(token, process.env.JWT_SECRET!) as T;
```

### 8.7 Prisma Client — `src/db.ts`
```ts
import { PrismaClient } from "@prisma/client";
export const prisma = new PrismaClient();
```

### 8.8 Middleware Auth — `src/mw/auth.ts`
```ts
import { Request, Response, NextFunction } from "express";
import { verifyJwt } from "../utils/jwt";

export function requireAuth(roles?: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const auth = req.headers.authorization || "";
    const token = auth.replace("Bearer ", "");
    try {
      const payload = verifyJwt(token) as any;
      (req as any).user = payload;
      if (roles && !roles.includes(payload.role)) return res.status(403).json({ error: "forbidden" });
      next();
    } catch (e) {
      return res.status(401).json({ error: "unauthorized" });
    }
  }
}
```

### 8.9 Rotas — exemplos principais

```ts
// src/routes/auth.ts
import { Router } from "express";
import bcrypt from "bcrypt";
import { prisma } from "../db";
import { signJwt } from "../utils/jwt";

export const authRouter = Router();
authRouter.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return res.status(400).json({ error: "invalid_credentials" });
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(400).json({ error: "invalid_credentials" });
  const token = signJwt({ id: user.id, role: user.role, name: user.name });
  res.json({ token });
});
```

```ts
// src/routes/users.ts
import { Router } from "express";
import { prisma } from "../db";
import { requireAuth } from "../mw/auth";

export const userRouter = Router();
userRouter.get("/me", requireAuth(), async (req, res) => {
  const me = (req as any).user;
  const user = await prisma.user.findUnique({ where: { id: me.id }, select: { id: true, name: true, role: true, email: true } });
  res.json(user);
});
```

```ts
// src/routes/stores.ts
import { Router } from "express";
import { prisma } from "../db";
import { requireAuth } from "../mw/auth";
export const storeRouter = Router();
storeRouter.get("/", requireAuth(), async (_req, res) => { res.json(await prisma.store.findMany()); });
storeRouter.post("/", requireAuth(["ADMIN"]), async (req, res) => {
  const store = await prisma.store.create({ data: req.body });
  res.json(store);
});
```

```ts
// src/routes/planograms.ts
import { Router } from "express";
import { prisma } from "../db";
import { requireAuth } from "../mw/auth";
export const planogramRouter = Router();
planogramRouter.get("/", requireAuth(), async (req, res) => {
  const { storeId, category } = req.query as any;
  const where: any = { };
  if (storeId) where.storeId = String(storeId);
  if (category) where.category = String(category);
  const list = await prisma.planogram.findMany({ where, orderBy: { createdAt: "desc" } });
  res.json(list);
});
planogramRouter.post("/", requireAuth(["ADMIN","SUPERVISOR"]), async (req, res) => {
  const pl = await prisma.planogram.create({ data: req.body });
  res.json(pl);
});
```

```ts
// src/routes/visits.ts
import { Router } from "express";
import { prisma } from "../db";
import { requireAuth } from "../mw/auth";
export const visitRouter = Router();

visitRouter.post("/", requireAuth(["PROMOTOR","SUPERVISOR"]), async (req, res) => {
  const user = (req as any).user;
  const { storeId, lat, lng } = req.body;
  const visit = await prisma.visit.create({
    data: { promoterId: user.id, storeId, checkinLat: lat, checkinLng: lng }
  });
  res.json(visit);
});

visitRouter.get("/", requireAuth(), async (req, res) => {
  const { storeId, promoterId } = req.query as any;
  const where: any = {};
  if (storeId) where.storeId = String(storeId);
  if (promoterId) where.promoterId = String(promoterId);
  const visits = await prisma.visit.findMany({ where, orderBy: { checkinAt: "desc" } });
  res.json(visits);
});
```

```ts
// src/routes/captures.ts
import { Router } from "express";
import { prisma } from "../db";
import { requireAuth } from "../mw/auth";
export const captureRouter = Router();

captureRouter.post("/", requireAuth(["PROMOTOR","SUPERVISOR"]), async (req, res) => {
  const { visitId, category, imageUrl, meta } = req.body;
  const cap = await prisma.capture.create({ data: { visitId, category, imageUrl, meta } });
  // Enfileirar job de processamento (OCR/VC) aqui (ex: BullMQ)
  res.json(cap);
});

captureRouter.get("/:id/readings", requireAuth(), async (req, res) => {
  const readings = await prisma.reading.findMany({ where: { captureId: req.params.id } });
  res.json(readings);
});
```

```ts
// src/routes/exports.ts
import { Router } from "express";
import { prisma } from "../db";
import { requireAuth } from "../mw/auth";
export const exportRouter = Router();
exportRouter.get("/csv", requireAuth(["SUPERVISOR","GERENTE","ADMIN"]), async (req, res) => {
  const rows = await prisma.reading.findMany({ take: 1000 });
  const csv = ["captureId,sku,faces,price,priceConf"].concat(
    rows.map(r => `${r.captureId},${r.skuId||""},${r.faces||0},${r.price||""},${r.priceConf||""}`)
  ).join("\n");
  res.header("Content-Type","text/csv");
  res.attachment("leitura.csv");
  res.send(csv);
});
```

---

## 9) Worker de Fila (BullMQ) — opcional no MVP

```ts
// src/queue/processor.ts
import { Queue, Worker, Job } from "bullmq";
import IORedis from "ioredis";
import { prisma } from "../db";

const connection = new IORedis(process.env.REDIS_URL!);
export const processQueue = new Queue("process-capture", { connection });

new Worker("process-capture", async (job: Job) => {
  const { captureId } = job.data;
  // Chamar OCR/VC externos aqui; salvar leituras no Prisma
  await prisma.reading.create({
    data: { captureId, skuId: "SK-01", faces: 3, price: 5.99, priceConf: 0.83, productConf: 0.9 }
  });
}, { connection });
```

---

## 10) Upload de Imagens (S3) — exemplo de uso

```ts
// src/services/s3.ts
import AWS from "aws-sdk";
const s3 = new AWS.S3({ region: process.env.S3_REGION });
export async function getPresignedUrl(key: string, type="image/jpeg") {
  return s3.getSignedUrlPromise("putObject", {
    Bucket: process.env.S3_BUCKET!, Key: key, Expires: 300, ContentType: type
  });
}
```

---

## 11) Mobile (React Native com Expo)

### 11.1 Setup inicial
```bash
# na raiz
cd .. && mkdir -p mobile && cd mobile
npx create-expo-app@latest gondolas-app --template blank
cd gondolas-app
npm i expo-camera expo-location expo-image-manipulator @react-navigation/native @react-navigation/native-stack
npx expo install react-native-safe-area-context react-native-screens
npm i axios @react-native-async-storage/async-storage
```

### 11.2 Estrutura recomendada
```
mobile/gondolas-app/
  app/
    _layout.tsx
    index.tsx
    login.tsx
    visit.tsx
    capture.tsx
    review.tsx
  src/
    api.ts
    auth.ts
    store.ts
    hooks/
    components/
```

### 11.3 Código — `src/api.ts`
```ts
import axios from "axios";
const api = axios.create({ baseURL: "http://localhost:4000" });
export function setToken(t?: string) { if (t) api.defaults.headers.common.Authorization = `Bearer ${t}`; }
export default api;
```

### 11.4 Código — `src/auth.ts`
```ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import api, { setToken } from "./api";

export async function login(email: string, password: string) {
  const { data } = await api.post("/auth/login", { email, password });
  await AsyncStorage.setItem("token", data.token);
  setToken(data.token);
  return data;
}
export async function bootstrapAuth() {
  const t = await AsyncStorage.getItem("token");
  if (t) setToken(t);
}
```

### 11.5 Navegação — `app/_layout.tsx`
```tsx
import { Stack } from "expo-router";
import { useEffect } from "react";
import { bootstrapAuth } from "../src/auth";

export default function RootLayout() {
  useEffect(() => { bootstrapAuth(); }, []);
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="login" />
      <Stack.Screen name="visit" />
      <Stack.Screen name="capture" />
      <Stack.Screen name="review" />
    </Stack>
  );
}
```

### 11.6 Tela de Login — `app/login.tsx`
```tsx
import React, { useState } from "react";
import { View, Text, TextInput, Button } from "react-native";
import { login } from "../src/auth";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string|undefined>();

  const onLogin = async () => {
    try { await login(email, password); setMsg("OK"); } catch (e: any) { setMsg("Erro de login"); }
  };

  return (
    <View style={{ padding: 16, gap: 12 }}>
      <Text style={{ fontSize: 24, fontWeight: "600" }}>Entrar</Text>
      <TextInput placeholder="email" value={email} onChangeText={setEmail} style={{ borderWidth:1, padding:8 }} />
      <TextInput placeholder="senha" secureTextEntry value={password} onChangeText={setPassword} style={{ borderWidth:1, padding:8 }} />
      <Button title="Entrar" onPress={onLogin} />
      {!!msg && <Text>{msg}</Text>}
    </View>
  );
}
```

### 11.7 Check-in & Visita — `app/visit.tsx`
```tsx
import React, { useState } from "react";
import { View, Text, Button } from "react-native";
import * as Location from "expo-location";
import api from "../src/api";

export default function Visit() {
  const [status, setStatus] = useState("");
  const [visit, setVisit] = useState<any>();

  const checkin = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return setStatus("Permissão negada");
    const loc = await Location.getCurrentPositionAsync({});
    const { data } = await api.post("/visits", { storeId: "STORE_ID", lat: loc.coords.latitude, lng: loc.coords.longitude });
    setVisit(data); setStatus("Check-in OK");
  };

  return (
    <View style={{ padding:16, gap:12 }}>
      <Text style={{ fontSize: 18 }}>Visita</Text>
      <Button title="Fazer check-in" onPress={checkin} />
      {!!status && <Text>{status}</Text>}
      {!!visit && <Text>Visita: {visit.id}</Text>}
    </View>
  );
}
```

### 11.8 Captura com Câmera — `app/capture.tsx`
```tsx
import React, { useRef, useState } from "react";
import { View, Text, Button, Image } from "react-native";
import { Camera, CameraType } from "expo-camera";
import * as ImageManipulator from "expo-image-manipulator";
import api from "../src/api";

export default function Capture() {
  const [perm, requestPerm] = Camera.useCameraPermissions();
  const [photo, setPhoto] = useState<any>();
  const camRef = useRef<Camera>(null);

  if (!perm) return <View/>;
  if (!perm.granted) return <Button title="Permitir câmera" onPress={requestPerm}/> as any;

  const take = async () => {
    const p = await camRef.current!.takePictureAsync({ skipProcessing: true, quality: 0.6 });
    const img = await ImageManipulator.manipulateAsync(p.uri, [{ resize: { width: 1280 } }], { compress: 0.7 });
    setPhoto(img);
  };

  const upload = async () => {
    // no MVP, envie a URI (futuro: presigned URL S3)
    const { data } = await api.post("/captures", { visitId: "VISIT_ID", category: "Cervejas", imageUrl: photo.uri });
    console.log(data);
  };

  return (
    <View style={{ flex:1, padding: 12 }}>
      {!photo && <Camera style={{ flex: 1 }} type={CameraType.back} ref={camRef} />}
      {!!photo && <Image source={{ uri: photo.uri }} style={{ flex:1 }} />}
      <Button title={!photo? "Fotografar" : "Enviar"} onPress={!photo? take : upload} />
      {!!photo && <Button title="Refazer" onPress={() => setPhoto(null)} />}
    </View>
  );
}
```

### 11.9 Review Rápida — `app/review.tsx`
```tsx
import React from "react";
import { View, Text, Button } from "react-native";
export default function Review() {
  // Consumir /captures/:id/readings e permitir correções
  return (
    <View style={{ padding:16, gap:8 }}>
      <Text style={{ fontSize:18 }}>Revisão</Text>
      <Button title="Corrigir exemplo SK-02 (2 frentes, 6.49)" onPress={() => {}} />
    </View>
  );
}
```

---

## 12) Backlog (com critérios de aceite)

- **US-01 Check-in GPS**: registrar visita com lat/lng, offline permitido. **Aceite**: visita criada, status `OPEN`.
- **US-02 Captura guiada**: foto aceita apenas se sem blur detectável (MVP: manual). **Aceite**: captura salva com `imageUrl`.
- **US-03 Processamento OCR/VC**: leitura criada com confidências. **Aceite**: leituras visíveis em `/captures/:id/readings`.
- **US-04 Correção manual**: ajustar faces/preço, registrar auditoria. **Aceite**: `Correction` salvo.
- **US-05 Relatório por visita**: KPIs (share, rupturas, aderência, preço). **Aceite**: JSON exportável.
- **US-06 Export CSV**: download com colunas definidas. **Aceite**: arquivo válido para BI.
- **US-07 Alertas**: regras parametrizáveis. **Aceite**: disparo simulado (log/webhook).

---

## 13) Segurança, Observabilidade, Qualidade

- **Segurança**: JWT, RBAC por papel, criptografia TLS, presigned URLs p/ upload, princípio do menor privilégio em S3.
- **Logs & métricas**: pino + morgan, tempos de fila, taxa de acertos da IA, % auditorias.
- **Qualidade de imagem**: guias de captura, compressão, retry offline.
- **Privacidade**: evitar PII, retenção mínima de dados, limpeza de imagens antigas se possível.

---

## 14) Comandos úteis (dev)

```bash
# Backend
cd gondolas/backend
npm run dev

# Prisma
npx prisma migrate dev
npx prisma studio

# Mobile (em outro terminal)
cd gondolas/mobile/gondolas-app
npx expo start
```

---

## 15) Anexos (esquemas CSV/JSON)

**CSV Preços:** `data,loja,visita,categoria,sku,preco,preco_conf,aprovado_por`  
**CSV Share:** `data,loja,categoria,marca,share_frentes,share_conf`

**JSON Síntese (visita):**
```json
{
  "visita_id": "V-001",
  "kpis": {
    "share_espaco_categoria": {"Marca A": 0.31},
    "rupturas": [{"sku_id":"SK-02"}],
    "aderencia_layout": 0.74,
    "preco_medio_vs_ref": {"delta": -0.03}
  },
  "alertas": [{"tipo":"ruptura","severidade":"alta"}]
}
```

---

### ✅ Pronto!
Este `.md` contém **100% do necessário** para iniciar: visão, APIs, DB, backend Node, app React Native/Expo e exemplos de código.  
Recomendo criar o monorepo `gondolas/` e colar os trechos nas pastas correspondentes.
