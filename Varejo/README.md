# Gondolas Monorepo

## Estrutura
- `backend/` — API Node/TS/Express/Prisma
- `mobile/` — App React Native (Expo)
- `docs/` — Documentação

## Passo a passo rápido
1) **Backend**
```bash
cd backend
npm install
cp .env.example .env
npx prisma migrate dev
npm run dev
```

2) **Mobile**
```bash
cd ../mobile/gondolas-app
npm install
npx expo start
```
