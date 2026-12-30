interface NodeLikeReq {
  method?: string;
  body?: unknown;
}

interface NodeLikeRes {
  statusCode?: number;
  status?: (code: number) => NodeLikeRes;
  json?: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: (chunk?: string) => void;
}

function sendJson(res: NodeLikeRes, code: number, data: unknown) {
  if (typeof res.status === "function" && typeof res.json === "function") {
    const target = res.status(code);
    if (typeof target.json === "function") {
      target.json(data);
      return;
    }
  }
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(data));
}

export default function handler(req: NodeLikeReq, res: NodeLikeRes) {
  if (req.method === "OPTIONS") {
    res.setHeader("Allow", "POST, OPTIONS");
    if (typeof res.status === "function") res.status(204).end();
    else {
      res.statusCode = 204;
      res.end();
    }
    return;
  }
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }
  try {
    const raw = req.body;
    const body =
      typeof raw === "string"
        ? (JSON.parse(raw) as Record<string, unknown>)
        : raw && typeof raw === "object"
          ? (raw as Record<string, unknown>)
          : {};

    const items = Array.isArray(body.items) ? body.items : [];
    const extraExpenses = body.extraExpenses ?? 0;
    const advance = body.advance ?? 0;
    const taxPercent = body.taxPercent ?? 0;
    const roundOffRupee = Boolean(body.roundOffRupee);

    const roundHalfUp = (num: number, den: number) =>
      Math.sign(num) * Math.floor((Math.abs(num) + den / 2) / den);

    let subtotalPaise = 0;
    const computedItems = items.map((item: Record<string, unknown>) => {
      const ratePaise = Math.round((Number(item.rate) || 0) * 100);
      const minutes = Number(item.minutes);
      const qty = Number(item.netHours ?? item.quantity ?? 0);
      const mode = String(item.mode || "hourly");
      let linePaise = 0;
      if (mode === "hourly" && Number.isFinite(minutes) && minutes > 0) {
        linePaise = roundHalfUp(minutes * ratePaise, 60);
      } else if (mode === "fixed") {
        linePaise = ratePaise;
      } else {
        linePaise = Math.round(qty * ratePaise);
      }
      subtotalPaise += linePaise;
      return { ...item, amountPaise: linePaise, amountRupees: linePaise / 100 };
    });

    const extraPaise = Math.round((Number(extraExpenses) || 0) * 100);
    const advancePaise = Math.round((Number(advance) || 0) * 100);
    const taxPct = Number(taxPercent) || 0;
    const taxPaise = taxPct > 0 ? roundHalfUp((subtotalPaise + extraPaise) * taxPct, 100) : 0;
    const beforeRound = subtotalPaise + extraPaise + taxPaise;
    const finalTotalPaise = roundOffRupee ? roundHalfUp(beforeRound, 100) * 100 : beforeRound;
    const balancePaise = finalTotalPaise - advancePaise;

    sendJson(res, 200, {
      items: computedItems,
      subtotalPaise,
      extraExpensesPaise: extraPaise,
      taxPaise,
      finalTotalPaise,
      advancePaise,
      balancePaise,
      finalTotalRupees: finalTotalPaise / 100,
      balanceRupees: balancePaise / 100,
    });
  } catch (err: unknown) {
    sendJson(res, 400, { error: err instanceof Error ? err.message : "Calculation failed" });
  }
}
