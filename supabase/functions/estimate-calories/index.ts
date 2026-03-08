import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // Weekly comprehensive report mode (diet + workout + goal-based)
    if (body.weekSummary && body.mealData) {
      const workoutData = body.workoutData || "운동 기록 없음";
      const userGoal = body.userGoal || "maintain";
      const goalLabel = userGoal === "diet" ? "다이어트(체중 감량)" : userGoal === "bulk" ? "벌크업(근육 증량)" : "유지(현 상태 유지)";
      
      const systemPrompt = `당신은 따뜻하고 전문적인 한국어 피트니스 트레이너입니다. 회원의 주간 식단과 운동 데이터를 분석하여 종합 리포트를 작성합니다.

회원의 현재 목표: ${goalLabel}

다음 형식으로 분석해주세요:

📊 주간 식단 분석
- 칼로리 섭취 패턴과 영양소 균형 분석
- 목표(${goalLabel})에 맞는 식단인지 평가

💪 운동 빈도 분석  
- 이번 주 운동 횟수와 패턴 평가
- 목표에 맞는 운동량인지 조언

🎯 목표 달성을 위한 조언
- ${goalLabel} 목표에 맞춘 구체적이고 현실적인 조언
- 잘한 점은 진심으로 칭찬하고, 개선할 점은 따뜻하지만 명확하게 전달

💬 트레이너 한마디
- 회원이 지치지 않도록 격려하는 따뜻한 마무리 메시지

주의사항:
- 잘하고 있는 부분은 구체적으로 칭찬해주세요
- 부족한 부분은 "~하면 더 좋을 것 같아요" 같은 부드러운 표현을 사용하세요
- 목표별 맞춤 조언: 다이어트면 칼로리 적자와 유산소 강조, 벌크업이면 충분한 칼로리와 근력운동 강조, 유지면 균형잡힌 생활 강조
- 운동 빈도가 부족하면 목표에 맞게 적극적으로 알려주세요
- 전체 5-8문장 이내로 간결하게 작성하세요`;

      const userMessage = `[식단 기록]\n${body.mealData}\n\n[운동 기록]\n${workoutData}`;

      const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-lite",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userMessage },
          ],
        }),
      });
      if (!resp.ok) {
        if (resp.status === 429) return new Response(JSON.stringify({ error: "요청이 너무 많습니다." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        if (resp.status === 402) return new Response(JSON.stringify({ error: "크레딧이 부족합니다." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        throw new Error("AI weekly summary failed");
      }
      const aiData = await resp.json();
      const summary = aiData.choices?.[0]?.message?.content || "분석 실패";
      return new Response(JSON.stringify({ summary }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // InBody photo analysis mode
    if (body.inbodyPhoto) {
      const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "system",
              content: `You are an expert at reading InBody body composition analysis sheets. Extract the following values from the photo: weight (kg), skeletal_muscle_mass (kg), body_fat (kg), bmr (kcal), body_fat_rate (%). Return them using the tool provided. If a value is not visible, use null.`,
            },
            {
              role: "user",
              content: [
                { type: "image_url", image_url: { url: body.inbodyPhoto } },
                { type: "text", text: "이 인바디 결과지에서 수치를 추출해줘." },
              ],
            },
          ],
          tools: [
            {
              type: "function",
              function: {
                name: "extract_inbody",
                description: "Extract body composition values from InBody sheet",
                parameters: {
                  type: "object",
                  properties: {
                    weight: { type: "number", description: "체중 (kg)" },
                    skeletal_muscle_mass: { type: "number", description: "골격근량 (kg)" },
                    body_fat: { type: "number", description: "체지방량 (kg)" },
                    bmr: { type: "number", description: "기초대사량 (kcal)" },
                    body_fat_rate: { type: "number", description: "체지방률 (%)" },
                  },
                  required: ["weight", "skeletal_muscle_mass", "body_fat", "bmr", "body_fat_rate"],
                  additionalProperties: false,
                },
              },
            },
          ],
          tool_choice: { type: "function", function: { name: "extract_inbody" } },
        }),
      });

      if (!resp.ok) {
        if (resp.status === 429) return new Response(JSON.stringify({ error: "요청이 너무 많습니다." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        if (resp.status === 402) return new Response(JSON.stringify({ error: "크레딧이 부족합니다." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        const t = await resp.text();
        console.error("AI inbody error:", resp.status, t);
        return new Response(JSON.stringify({ error: "인바디 분석 실패" }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      const data = await resp.json();
      const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
      if (toolCall?.function?.arguments) {
        const parsed = JSON.parse(toolCall.function.arguments);
        return new Response(JSON.stringify(parsed), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      return new Response(JSON.stringify({ error: "분석 결과 없음" }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Photo analysis mode
    if (body.photoBase64) {
      const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "system",
              content: `You are a Korean fitness trainer and nutrition expert. Analyze the food photo and identify all visible food items. For each item, estimate calories, carbs, protein, and fat for a typical serving. Also provide the total and a short trainer's advice in Korean. Use the tool provided.`,
            },
            {
              role: "user",
              content: [
                { type: "image_url", image_url: { url: body.photoBase64 } },
                { type: "text", text: "이 사진에 있는 음식을 분석해줘." },
              ],
            },
          ],
          tools: [
            {
              type: "function",
              function: {
                name: "analyze_nutrition",
                description: "Return nutrition analysis for food items in the photo",
                parameters: {
                  type: "object",
                  properties: {
                    items: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          name: { type: "string" },
                          calories: { type: "number" },
                          carbs: { type: "number" },
                          protein: { type: "number" },
                          fat: { type: "number" },
                        },
                        required: ["name", "calories", "carbs", "protein", "fat"],
                        additionalProperties: false,
                      },
                    },
                    total: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        calories: { type: "number" },
                        carbs: { type: "number" },
                        protein: { type: "number" },
                        fat: { type: "number" },
                      },
                      required: ["name", "calories", "carbs", "protein", "fat"],
                      additionalProperties: false,
                    },
                    advice: { type: "string" },
                  },
                  required: ["items", "total", "advice"],
                  additionalProperties: false,
                },
              },
            },
          ],
          tool_choice: { type: "function", function: { name: "analyze_nutrition" } },
        }),
      });

      if (!resp.ok) {
        if (resp.status === 429) return new Response(JSON.stringify({ error: "요청이 너무 많습니다." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        if (resp.status === 402) return new Response(JSON.stringify({ error: "크레딧이 부족합니다." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        const t = await resp.text();
        console.error("AI photo error:", resp.status, t);
        return new Response(JSON.stringify({ items: [], total: null, advice: "" }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      const data = await resp.json();
      const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
      if (toolCall?.function?.arguments) {
        const parsed = JSON.parse(toolCall.function.arguments);
        return new Response(JSON.stringify(parsed), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      return new Response(JSON.stringify({ items: [], total: null, advice: "" }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Text-based food analysis mode
    const foods: string[] = body.foods || (body.foodName ? [body.foodName] : []);

    if (foods.length === 0 || foods.every((f: string) => f.trim().length < 2)) {
      return new Response(JSON.stringify({ items: [], total: null, advice: "" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const foodList = foods.map((f: string) => f.trim()).join(", ");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          {
            role: "system",
            content: `You are a Korean fitness trainer and nutrition expert. When given food names (usually Korean), estimate the calories, carbs, protein, and fat for a typical single serving of each food. Also provide the total across all foods and a short trainer's advice in Korean about the nutritional balance. Use the tool provided.`,
          },
          { role: "user", content: foodList },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "analyze_nutrition",
              description: "Return nutrition analysis for multiple food items",
              parameters: {
                type: "object",
                properties: {
                  items: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        calories: { type: "number" },
                        carbs: { type: "number" },
                        protein: { type: "number" },
                        fat: { type: "number" },
                      },
                      required: ["name", "calories", "carbs", "protein", "fat"],
                      additionalProperties: false,
                    },
                  },
                  total: {
                    type: "object",
                    properties: {
                      name: { type: "string" },
                      calories: { type: "number" },
                      carbs: { type: "number" },
                      protein: { type: "number" },
                      fat: { type: "number" },
                    },
                    required: ["name", "calories", "carbs", "protein", "fat"],
                    additionalProperties: false,
                  },
                  advice: { type: "string" },
                },
                required: ["items", "total", "advice"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "analyze_nutrition" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error: "요청이 너무 많습니다." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (response.status === 402) return new Response(JSON.stringify({ error: "크레딧이 부족합니다." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const t = await response.text();
      console.error("AI error:", response.status, t);
      return new Response(JSON.stringify({ items: [], total: null, advice: "" }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (toolCall?.function?.arguments) {
      const parsed = JSON.parse(toolCall.function.arguments);
      return new Response(JSON.stringify(parsed), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ items: [], total: null, advice: "" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("estimate-calories error:", e);
    return new Response(JSON.stringify({ items: [], error: String(e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
