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
