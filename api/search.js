// api/search.js
import crypto from "crypto";

export default async function handler(req, res) {
  try {
    // 1) 쿼리 받기 (기본값: keyword=운동화, limit=10)
    const { keyword = "운동화", limit = "10" } = req.query ?? {};

    // 2) 환경변수에서 키 읽기 (Vercel에 저장할 예정)
    const accessKey = process.env.COUPANG_ACCESS_KEY;
    const secretKey = process.env.COUPANG_SECRET_KEY;

    if (!accessKey || !secretKey) {
      return res.status(500).json({ error: "Missing API keys" });
    }

    // 3) UTC 시각(쿠팡 포맷: yyyyMMdd'T'HHmmss'Z')
    const pad = (n) => n.toString().padStart(2, "0");
    const d = new Date();
    const signedDate =
      d.getUTCFullYear().toString() +
      pad(d.getUTCMonth() + 1) +
      pad(d.getUTCDate()) +
      "T" +
      pad(d.getUTCHours()) +
      pad(d.getUTCMinutes()) +
      pad(d.getUTCSeconds()) +
      "Z";

    // 4) 요청 메서드/경로/쿼리
    const method = "GET";
    const path = "/v2/providers/affiliate_open_api/apis/openapi/products/search";
    const queryString = new URLSearchParams({
      keyword: String(keyword),
      limit: String(limit),
    }).toString();

    // 5) HMAC 메시지 (쿠팡 포맷) : method \n path \n query \n signedDate
    const message = [method, path, queryString, signedDate].join("\n");

    // 6) 서명 생성
    const signature = crypto.createHmac("sha256", secretKey).update(message).digest("hex");

    // 7) Authorization 헤더 (쿠팡 포맷)
    const authorization =
      `CEA algorithm=HmacSHA256, access-key=${accessKey}, ` +
      `signed-date=${signedDate}, signature=${signature}`;

    // 8) 쿠팡 API 호출
    const url = `https://api-gateway.coupang.com${path}?${queryString}`;
    const coupang = await fetch(url, {
      method,
      headers: {
        Authorization: authorization,
        "Content-Type": "application/json",
      },
    });

    const data = await coupang.json();
    // 그대로 반환 (필요하면 여기서 가공 가능)
    return res.status(coupang.status).json(data);
  } catch (err) {
    return res.status(500).json({ error: err?.toString?.() ?? "Unknown error" });
  }
}
