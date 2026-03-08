import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { userId } = await req.json();
    if (!userId) throw new Error("userId required");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("name, gender, age, goal")
      .eq("user_id", userId)
      .maybeSingle();

    // Fetch nutrition goals
    const { data: settings } = await supabase
      .from("user_settings")
      .select("preferences")
      .eq("user_id", userId)
      .maybeSingle();

    const prefs = (settings?.preferences as Record<string, unknown>) || {};
    const ng = (prefs.nutritionGoals as Record<string, unknown>) || {};

    if (!ng.bmr) {
      return new Response(JSON.stringify({ error: "영양 목표가 설정되지 않았습니다" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch today's intake so far
    // Use KST (UTC+9) for Korea timezone
    const now = new Date(Date.now() + 9 * 60 * 60 * 1000);
    const today = now.toISOString().split("T")[0];
    const { data: meals } = await supabase
      .from("meal_logs")
      .select("food_name, meal_type, calories, carbs, protein, fat")
      .eq("user_id", userId)
      .eq("log_date", today);

    const todayIntake = {
      calories: (meals || []).reduce((s: number, m: Record<string, unknown>) => s + (Number(m.calories) || 0), 0),
      carbs: (meals || []).reduce((s: number, m: Record<string, unknown>) => s + (Number(m.carbs) || 0), 0),
      protein: (meals || []).reduce((s: number, m: Record<string, unknown>) => s + (Number(m.protein) || 0), 0),
      fat: (meals || []).reduce((s: number, m: Record<string, unknown>) => s + (Number(m.fat) || 0), 0),
    };

    const eatenMeals = (meals || []).map((m: Record<string, unknown>) => `${m.meal_type}: ${m.food_name} (${m.calories}kcal)`).join(", ");

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const gender = profile?.gender === "female" ? "여성" : "남성";
    const age = profile?.age || "알 수 없음";
    const goalType = ng.goalType === "diet" ? "다이어트" : ng.goalType === "bulk" ? "벌크업" : "유지";

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: `You are a Korean nutritionist and fitness trainer. Based on the user's nutrition goals and today's intake, recommend the next meal. Be specific with Korean food recommendations and portion sizes. Use the provided tool to return structured data.`,
          },
          {
            role: "user",
            content: `회원 정보:
- 성별: ${gender}, 나이: ${age}세
- 목표: ${goalType}
- 일일 목표: ${ng.bmr}kcal BMR, 활동계수 ${ng.activityLevel}

오늘 섭취: 칼로리 ${todayIntake.calories}kcal, 탄수화물 ${todayIntake.carbs}g, 단백질 ${todayIntake.protein}g, 지방 ${todayIntake.fat}g
오늘 먹은 음식: ${eatenMeals || "아직 없음"}

남은 영양소를 채울 수 있는 다음 식사를 추천해주세요. 한국 음식 위주로 구체적인 메뉴와 양을 알려주세요.`,
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "recommend_meal",
              description: "Recommend next meal based on remaining nutrition goals",
              parameters: {
                type: "object",
                properties: {
                  meal_type: { type: "string", description: "아침/점심/저녁/간식" },
                  menu: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string", description: "음식 이름" },
                        portion: { type: "string", description: "양 (예: 1공기, 150g)" },
                        calories: { type: "number" },
                        carbs: { type: "number" },
                        protein: { type: "number" },
                        fat: { type: "number" },
                      },
                      required: ["name", "portion", "calories", "carbs", "protein", "fat"],
                      additionalProperties: false,
                    },
                  },
                  total_calories: { type: "number" },
                  advice: { type: "string", description: "트레이너 식단 조언 (2-3문장)" },
                },
                required: ["meal_type", "menu", "total_calories", "advice"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "recommend_meal" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "요청이 너무 많습니다. 잠시 후 다시 시도해주세요." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI 크레딧이 부족합니다." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI error:", response.status, t);
      throw new Error("AI request failed");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (toolCall?.function?.arguments) {
      const parsed = JSON.parse(toolCall.function.arguments);
      return new Response(JSON.stringify(parsed), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error("No recommendation generated");
  } catch (e) {
    console.error("recommend-meal error:", e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
