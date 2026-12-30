import { GoogleGenAI } from "@google/genai";

interface NodeLikeReq {
  method?: string;
  body?: unknown;
  [Symbol.asyncIterator]?: () => AsyncIterator<Buffer | string>;
}

interface NodeLikeRes {
  headersSent?: boolean;
  writableEnded?: boolean;
  statusCode?: number;
  status?: (code: number) => NodeLikeRes;
  json?: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: (chunk?: string) => void;
}

function sendJson(res: NodeLikeRes, code: number, data: unknown): void {
  if (typeof res.status === "function") {
    const target = res.status(code);
    if (typeof target.json === "function") {
      target.json(data);
      return;
    }
  }
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(data));
}

async function readJsonBody(req: NodeLikeReq): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === "object") {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (typeof req[Symbol.asyncIterator] !== "function") {
    return {};
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req as AsyncIterable<Buffer | string>) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function toFiniteCoord(raw: unknown, min: number, max: number): number | null {
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= min && raw <= max) {
    return Number(raw.toFixed(6));
  }
  if (typeof raw === "string") {
    const n = parseFloat(raw.replace(/[^0-9.\-]/g, ""));
    if (Number.isFinite(n) && n >= min && n <= max) {
      return Number(n.toFixed(6));
    }
  }
  return null;
}

export default async function handler(req: NodeLikeReq, res: NodeLikeRes): Promise<void> {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method not allowed" });
    return;
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      sendJson(res, 200, { found: false, reason: "missing_key" });
      return;
    }

    const body = await readJsonBody(req);
    const imageBase64 = typeof body.imageBase64 === "string" ? body.imageBase64 : "";
    const mimeType =
      typeof body.mimeType === "string" && body.mimeType.startsWith("image/")
        ? body.mimeType
        : "image/jpeg";

    if (!imageBase64) {
      sendJson(res, 400, { error: "Missing image data" });
      return;
    }

    const cleanBase64 = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });

    const interaction = await ai.interactions.create({
      model: "gemini-3.5-flash-lite",
      system_instruction:
        "You extract ONLY location details visibly printed/stamped inside a photo (for example GPS Map Camera watermarks, latitude, longitude, altitude, village/town/city/district/address text, and date/time stamp). Do NOT guess coordinates from scenery. Return ONLY a single valid JSON object with keys: latitude (number or null), longitude (number or null), altitude (number in meters or null), placeName (short village/town/district string or null), capturedAt (string or null). Handle S/W hemispheres as negative decimal degrees.",
      input: [
        { type: "image", mime_type: mimeType, data: cleanBase64 },
        {
          type: "text",
          text: 'Read any GPS coordinates, altitude, village/address/place name, and timestamp printed on this photo. Return JSON only: {"latitude":null,"longitude":null,"altitude":null,"placeName":null,"capturedAt":null}',
        },
      ],
      generation_config: {
        thinking_level: "minimal",
      },
      store: false,
    });

    const rawText = (interaction.output_text || "")
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let parsed: Record<string, unknown> = {};
    try {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      parsed = JSON.parse(jsonMatch ? jsonMatch[0] : rawText) as Record<string, unknown>;
    } catch {
      sendJson(res, 200, { found: false });
      return;
    }

    const latitude = toFiniteCoord(parsed.latitude, -90, 90);
    const longitude = toFiniteCoord(parsed.longitude, -180, 180);
    const validPair =
      latitude !== null &&
      longitude !== null &&
      !(Math.abs(latitude) < 0.0001 && Math.abs(longitude) < 0.0001);

    let altitude: number | null = null;
    if (typeof parsed.altitude === "number" && Number.isFinite(parsed.altitude)) {
      altitude = Math.round(parsed.altitude * 10) / 10;
    } else if (typeof parsed.altitude === "string") {
      const n = parseFloat(parsed.altitude.replace(/[^0-9.\-]/g, ""));
      if (Number.isFinite(n)) altitude = Math.round(n * 10) / 10;
    }

    const placeName =
      typeof parsed.placeName === "string" && parsed.placeName.trim()
        ? parsed.placeName.trim().slice(0, 120)
        : null;
    const capturedAt =
      typeof parsed.capturedAt === "string" && parsed.capturedAt.trim()
        ? parsed.capturedAt.trim().slice(0, 60)
        : null;

    if (!validPair && !placeName) {
      sendJson(res, 200, { found: false });
      return;
    }

    sendJson(res, 200, {
      found: true,
      latitude: validPair ? latitude : null,
      longitude: validPair ? longitude : null,
      altitude,
      placeName,
      capturedAt,
    });
  } catch {
    sendJson(res, 200, { found: false });
  }
}
