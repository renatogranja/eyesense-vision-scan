export function ensureEnv() {
  const required = ["DATABASE_URL","JWT_SECRET","S3_REGION","S3_BUCKET"];
  const missing = required.filter(k => !process.env[k]);
  if (missing.length) throw new Error("Missing env: " + missing.join(", "));
}
