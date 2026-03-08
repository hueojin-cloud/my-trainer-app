import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    // Get last month key
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthKey = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, "0")}`;

    // Check if rewards already given
    const { data: existingRewards } = await supabase
      .from("xp_logs")
      .select("id")
      .eq("reason", `출석왕 보상 (${lastMonthKey})`)
      .limit(1);

    if (existingRewards && existingRewards.length > 0) {
      return new Response(JSON.stringify({ message: "Already rewarded" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get attendance counts for last month
    const { data: attendanceData } = await supabase
      .from("attendance_logs")
      .select("user_id")
      .eq("month_key", lastMonthKey);

    if (!attendanceData || attendanceData.length === 0) {
      return new Response(JSON.stringify({ message: "No attendance data" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const counts: Record<string, number> = {};
    attendanceData.forEach((a: any) => {
      counts[a.user_id] = (counts[a.user_id] || 0) + 1;
    });

    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const rewards = [500, 300, 100]; // Top 3 XP rewards
    const awarded: string[] = [];

    for (let i = 0; i < Math.min(3, sorted.length); i++) {
      const [userId, count] = sorted[i];
      const xpAmount = rewards[i];

      // Add XP
      const { data: levelData } = await supabase
        .from("user_levels")
        .select("total_xp")
        .eq("user_id", userId)
        .maybeSingle();

      if (levelData) {
        await supabase
          .from("user_levels")
          .update({ total_xp: levelData.total_xp + xpAmount })
          .eq("user_id", userId);
      }

      await supabase.from("xp_logs").insert({
        user_id: userId,
        xp_amount: xpAmount,
        reason: `출석왕 보상 (${lastMonthKey})`,
      });

      awarded.push(`${i + 1}등: ${userId} (${count}일, +${xpAmount}XP)`);
    }

    return new Response(JSON.stringify({ message: "Rewards given", awarded }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
