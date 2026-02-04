export interface Env {
	ALLOWED_ORIGIN: string;
}

const API_KEY = "web:a60a5a3f32a6e31ba00e5aa34257ec52";
const TARGET_BASE = "https://nps.sushiro.jp"; // 请确认这是正确的域名

export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
		const corsHeaders = {
			"Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
			"Access-Control-Allow-Methods": "POST, OPTIONS",
			"Access-Control-Allow-Headers": "Content-Type",
		};

		// 1. 处理 CORS 预检请求 (OPTIONS)
		if (request.method === "OPTIONS") {
			return new Response(null, { headers: corsHeaders });
		}

		if (request.method !== "POST") {
			return new Response("Method Not Allowed", { status: 405, headers: corsHeaders });
		}

		try {
			// 2. 解析前端发来的数据
			const body: any = await request.json();
			const { endpoint, payload } = body;

			if (!endpoint || !payload) {
				return new Response("Missing endpoint or payload", { status: 400, headers: corsHeaders });
			}

			// 3. 构造请求转发给 Sushiro
			const targetUrl = `${TARGET_BASE}/api/v1/surveys/${endpoint}`;

			const sushiroResponse = await fetch(targetUrl, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"Authorization": `Bearer ${API_KEY}`,
					// 伪装成 iOS Safari
					"User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1"
				},
				body: JSON.stringify(payload),
			});

			// 4. 返回结果给前端
			const data = await sushiroResponse.text(); // 先取 text 以防 JSON 解析失败

			return new Response(data, {
				status: sushiroResponse.status,
				headers: {
					...corsHeaders,
					"Content-Type": "application/json",
				},
			});

		} catch (error: any) {
			return new Response(JSON.stringify({ error: error.message }), {
				status: 500,
				headers: { ...corsHeaders, "Content-Type": "application/json" },
			});
		}
	},
};