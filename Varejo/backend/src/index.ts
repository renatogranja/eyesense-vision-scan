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
