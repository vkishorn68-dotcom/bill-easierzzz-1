interface NodeLikeRes {
  statusCode?: number;
  status?: (code: number) => NodeLikeRes;
  json?: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: (chunk?: string) => void;
}

export default function handler(_req: unknown, res: NodeLikeRes) {
  const payload = {
    ok: true,
    hasGeminiKey: Boolean((process.env.GEMINI_API_KEY || "").trim()),
    node: process.version,
  };
  if (typeof res.status === "function" && typeof res.json === "function") {
    const target = res.status(200);
    if (typeof target.json === "function") {
      target.json(payload);
      return;
    }
  }
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}
