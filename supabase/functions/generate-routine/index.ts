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

    // Fetch user profile
    const { data: profile } = await supabase.from("profiles").select("name, gender, age, goal").eq("user_id", userId).maybeSingle();

    // Fetch recent workout logs (last 4 weeks)
    const fourWeeksAgo = new Date();
    fourWeeksAgo.setDate(fourWeeksAgo.getDate() - 28);
    const { data: logs } = await supabase
      .from("workout_logs")
      .select("id, log_date")
      .eq("user_id", userId)
      .gte("log_date", fourWeeksAgo.toISOString().split("T")[0])
      .order("log_date", { ascending: true });

    let exerciseSummary = "운동 기록 없음";
    if (logs && logs.length > 0) {
      const logIds = logs.map((l: any) => l.id);
      const { data: sets } = await supabase.from("workout_sets").select("exercise_name, weight, reps, workout_log_id").in("workout_log_id", logIds);

      // Build summary
      const exerciseFreq = new Map<string, { count: number; maxWeight: number }>();
      (sets || []).forEach((s: any) => {
        const existing = exerciseFreq.get(s.exercise_name) || { count: 0, maxWeight: 0 };
        existing.count++;
        existing.maxWeight = Math.max(existing.maxWeight, Number(s.weight));
        exerciseFreq.set(s.exercise_name, existing);
      });

      const weeklyFreq = logs.length;
      const avgPerWeek = (weeklyFreq / 4).toFixed(1);

      exerciseSummary = `최근 4주간 총 ${weeklyFreq}회 운동 (주 평균 ${avgPerWeek}회)\n`;
      exerciseSummary += Array.from(exerciseFreq.entries())
        .sort((a, b) => b[1].count - a[1].count)
        .map(([name, info]) => `- ${name}: ${info.count}세트, 최대 ${info.maxWeight}kg`)
        .join("\n");
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const gender = profile?.gender === "female" ? "여성" : "남성";
    const age = profile?.age || "알 수 없음";
    const goal = profile?.goal || "일반 피트니스";

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are a professional Korean fitness trainer. Based on the user's actual workout history, profile, and goals, create a personalized weekly workout routine. The routine should consider their exercise frequency, the exercises they actually do, and their strength levels. Respond using the provided tool.`,
          },
          {
            role: "user",
            content: `회원 정보:\n- 성별: ${gender}\n- 나이: ${age}\n- 목표: ${goal}\n\n운동 기록:\n${exerciseSummary}\n\n이 회원에게 맞는 주간 운동 루틴을 추천해주세요.`,
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "recommend_routine",
              description: "Generate a personalized weekly workout routine",
              parameters: {
                type: "object",
                properties: {
                  level: { type: "string", description: "초보자/중급자/상급자" },
                  frequency: { type: "string", description: "예: 주 3회" },
                  days: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        day: { type: "string", description: "예: Day A" },
                        focus: { type: "string", description: "운동 부위" },
                        exercises: {
                          type: "array",
                          items: {
                            type: "object",
                            properties: {
                              name: { type: "string" },
                              sets: { type: "number" },
                              reps: { type: "string", description: "예: 8-12" },
                              note: { type: "string", description: "짧은 팁" },
                            },
                            required: ["name", "sets", "reps"],
                            additionalProperties: false,
                          },
                        },
                      },
                      required: ["day", "focus", "exercises"],
                      additionalProperties: false,
                    },
                  },
                  advice: { type: "string", description: "트레이너 조언 (2-3문장)" },
                },
                required: ["level", "frequency", "days", "advice"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "recommend_routine" } },
      }),
    });

    if (!response.ok) {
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

    throw new Error("No routine generated");
  } catch (e) {
    console.error("generate-routine error:", e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
