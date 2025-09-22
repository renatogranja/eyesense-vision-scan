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
