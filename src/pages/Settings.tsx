import { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import Layout from "@/components/Layout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import BodyCompositionForm from "@/components/BodyCompositionForm";
import CharacterSelector from "@/components/CharacterSelector";
import EvolutionViewer from "@/components/EvolutionViewer";
import MenstrualCycleTracker from "@/components/MenstrualCycleTracker";
import NutritionGoalSettings from "@/components/NutritionGoalSettings";
import BeforeAfterPhotos from "@/components/BeforeAfterPhotos";
import { toast } from "sonner";
import { Settings as SettingsIcon, User, Activity } from "lucide-react";

const Settings = () => {
  const { userId: paramUserId } = useParams();
  const { user, profile: myProfile, isAdmin, refreshProfile, signOut } = useAuth();
  const isViewingOther = !!paramUserId && paramUserId !== user?.id;
  const canEdit = !isViewingOther || isAdmin;
  const targetUserId = paramUserId || user?.id;
  
  const [targetProfile, setTargetProfile] = useState<any>(null);
  const profile = isViewingOther ? targetProfile : myProfile;
  const [name, setName] = useState(profile?.name || "");
  const [gender, setGender] = useState<string>(profile?.gender || "");
  const [age, setAge] = useState<string>(profile?.age?.toString() || "");
  const [goal, setGoal] = useState(profile?.goal || "");
  const [saving, setSaving] = useState(false);
  const [beforePhotos, setBeforePhotos] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [sharedBmr, setSharedBmr] = useState<string>("");
  const [afterPhotos, setAfterPhotos] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (isViewingOther && targetUserId) {
      supabase.from("profiles").select("*").eq("user_id", targetUserId).maybeSingle()
        .then(({ data }) => setTargetProfile(data));
    }
  }, [isViewingOther, targetUserId]);

  useEffect(() => {
    if (profile) {
      setName(profile.name || "");
      setGender(profile.gender || "");
      setAge(profile.age?.toString() || "");
      setGoal(profile.goal || "");
      setBeforePhotos((profile as any).before_photos || []);
      setAfterPhotos((profile as any).after_photos || {});
    }
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !canEdit) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        name,
        gender: gender || null,
        age: age ? parseInt(age) : null,
        goal,
      })
      .eq("user_id", targetUserId);
    if (error) toast.error("프로필 저장 실패: " + error.message);
    else {
      toast.success("프로필이 저장되었습니다");
      await refreshProfile();
    }
    setSaving(false);
  };


  return (
    <Layout>
      <div className="mb-8 flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
          <SettingsIcon className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">
            {isViewingOther ? `${profile?.name || "회원"}님 설정` : "설정"}
          </h1>
          <p className="text-muted-foreground text-sm">
            {isViewingOther ? "회원 프로필 및 체성분 정보" : "프로필 및 체성분 기록을 관리하세요"}
          </p>
        </div>
      </div>

      <div className="space-y-8 max-w-2xl">
        {/* Profile Section */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <User className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-display font-semibold text-foreground">프로필 정보</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-muted-foreground block mb-1">이름</label>
              <input
                type="text"
                value={name}
                readOnly={!canEdit}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-secondary border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="text-sm text-muted-foreground block mb-1">성별</label>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => canEdit && setGender("male")}
                  className={`flex-1 py-3 rounded-xl border text-sm font-medium transition-all ${
                    gender === "male"
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                >
                  🙋‍♂️ 남성
                </button>
                <button
                  type="button"
                  onClick={() => canEdit && setGender("female")}
                  className={`flex-1 py-3 rounded-xl border text-sm font-medium transition-all ${
                    gender === "female"
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                >
                  🙋‍♀️ 여성
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-muted-foreground block mb-1">나이</label>
                <input
                  type="number"
                  value={age}
                  readOnly={!canEdit}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="예: 28"
                  className="w-full px-4 py-3 rounded-xl bg-secondary border border-border text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div>
                <label className="text-sm text-muted-foreground block mb-1">목표</label>
                <input
                  type="text"
                  value={goal}
                  readOnly={!canEdit}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="예: 근육 증량"
                  className="w-full px-4 py-3 rounded-xl bg-secondary border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>
            {canEdit && (
              <form onSubmit={handleSaveProfile}>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-3 rounded-xl gradient-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {saving ? "저장 중..." : "프로필 저장"}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Before & After Photos */}
        {targetUserId && (
          <BeforeAfterPhotos
            userId={targetUserId}
            beforePhotos={beforePhotos}
            afterPhotos={afterPhotos}
            canEdit={canEdit}
            onUpdate={(b, a) => { setBeforePhotos(b); setAfterPhotos(a); refreshProfile(); }}
          />
        )}

        {/* Body Composition Section - only show form for own profile */}
        {canEdit && (
          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-display font-semibold text-foreground">체성분 기록</h2>
            </div>
            <BodyCompositionForm onBmrChange={setSharedBmr} targetUserId={targetUserId} />
          </div>
        )}

        {/* Nutrition Goal Settings */}
        {canEdit && <NutritionGoalSettings externalBmr={sharedBmr} profileAge={age} profileGender={gender} />}

        {/* Character Selection - only for own profile */}
        {!isViewingOther && <CharacterSelector />}
        {!isViewingOther && <EvolutionViewer />}

        {/* Menstrual Cycle - Only for female */}
        {profile?.gender === "female" && (
          <MenstrualCycleTracker />
        )}

        {/* Logout */}
        <div className="glass-card p-6">
          <button
            onClick={signOut}
            className="w-full py-3 rounded-xl bg-destructive/10 text-destructive font-semibold hover:bg-destructive/20 transition-colors"
          >
            로그아웃
          </button>
        </div>
      </div>
    </Layout>
  );
};

export default Settings;
