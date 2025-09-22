# Gondolas Backend

## Setup
```bash
npm install
cp .env.example .env
npx prisma migrate dev --name init
npm run dev
```

Healthcheck: `GET /health`
