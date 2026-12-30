import dotenv from "dotenv";
import express from "express";
import fs from "fs";
import path from "path";
import scanNotebookStreamHandler from "./api/scan-notebook-stream.js";
import scanNotebookHandler from "./api/scan-notebook.js";
import calculateBillHandler from "./api/calculate-bill.js";
import healthHandler from "./api/health.js";
import readPhotoLocationHandler from "./api/read-photo-location.js";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

app.set("trust proxy", 1);
app.use(express.json({ limit: "12mb" }));

app.post("/api/scan-notebook-stream", (req, res) => {
  void scanNotebookStreamHandler(req, res);
});

app.post("/api/scan-notebook", (req, res) => {
  void scanNotebookHandler(req, res);
});

app.get("/api/health", (req, res) => {
  healthHandler(req, res);
});

app.post("/api/calculate-bill", (req, res) => {
  calculateBillHandler(req, res);
});

app.post("/api/read-photo-location", (req, res) => {
  void readPhotoLocationHandler(req, res);
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build not found");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Bill Easierzz server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
