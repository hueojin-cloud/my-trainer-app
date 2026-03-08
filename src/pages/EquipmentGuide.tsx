import { useState, useEffect, useMemo } from "react";
import Layout from "@/components/Layout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { BookOpen, ChevronDown, ChevronUp, AlertTriangle, CheckCircle, Plus, Pencil, Trash2, X, Search, Dumbbell, Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import ExerciseEditForm from "@/components/ExerciseEditForm";

export interface Exercise {
  id: string;
  name: string;
  category: string;
  target_muscle: string;
  difficulty: string;
  description: string;
  steps: string[];
  tips: string[];
  media_url?: string;
}

const difficultyColor: Record<string, string> = {
  "초급": "bg-primary/15 text-primary border-primary/30",
  "중급": "bg-warning/15 text-warning border-warning/30",
  "고급": "bg-destructive/15 text-destructive border-destructive/30",
};

const MACHINE_BRANDS = ["파나타", "뉴텍", "해머스트랭스", "아틀란티스", "부티빌더", "짐레코", "프라임", "아스날", "마스터프로", "로저스", "짐80", "케이블", "기타"];
const FREE_WEIGHT_BRANDS = ["프리웨이트"];
const SMITH_MACHINE_BRANDS = ["스미스머신"];

const EquipmentGuide = () => {
  const { isAdmin } = useAuth();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [editForm, setEditForm] = useState<Partial<Exercise>>({});
  const [activeTab, setActiveTab] = useState("machine");

  const fetchExercises = async () => {
    const { data } = await supabase.from("exercises").select("*").order("name");
    setExercises((data as Exercise[]) || []);
    setLoading(false);
  };

  useEffect(() => { fetchExercises(); }, []);

  const isSearching = searchQuery.trim().length > 0;

  const filterByTab = (list: Exercise[]) => {
    if (activeTab === "freeweight") return list.filter((e) => FREE_WEIGHT_BRANDS.includes(e.category));
    if (activeTab === "smith") return list.filter((e) => SMITH_MACHINE_BRANDS.includes(e.category));
    return list.filter((e) => !FREE_WEIGHT_BRANDS.includes(e.category) && !SMITH_MACHINE_BRANDS.includes(e.category));
  };

  const filtered = useMemo(() => {
    let result = exercises;
    if (isSearching) {
      // 검색 시 탭 무관하게 전체 검색
      const q = searchQuery.toLowerCase();
      return result.filter(
        (e) => e.name.toLowerCase().includes(q) || e.category?.toLowerCase().includes(q) || e.target_muscle?.toLowerCase().includes(q)
      );
    }
    return filterByTab(result);
  }, [exercises, searchQuery, activeTab, isSearching]);

  const grouped = useMemo(() => {
    const map = new Map<string, Exercise[]>();
    filtered.forEach((e) => {
      const cat = e.category || "기타";
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(e);
    });
    const brandOrder =
      activeTab === "freeweight" ? FREE_WEIGHT_BRANDS :
      activeTab === "smith" ? SMITH_MACHINE_BRANDS :
      MACHINE_BRANDS;
    const sorted = new Map<string, Exercise[]>();
    brandOrder.forEach((b) => { if (map.has(b)) sorted.set(b, map.get(b)!); });
    map.forEach((v, k) => { if (!sorted.has(k)) sorted.set(k, v); });
    return sorted;
  }, [filtered, activeTab]);

  const startEdit = (ex: Exercise) => {
    setEditingId(ex.id);
    setEditForm({ ...ex });
    setExpandedId(ex.id);
  };

  const startAdd = () => {
    setShowAdd(true);
    const defaultCategory =
      activeTab === "freeweight" ? "프리웨이트" :
      activeTab === "smith" ? "스미스머신" :
      "";
    setEditForm({ name: "", category: defaultCategory, target_muscle: "", difficulty: "초급", description: "", steps: [""], tips: [""], media_url: "" });
  };

  const cancelEdit = () => { setEditingId(null); setShowAdd(false); setEditForm({}); };

  const saveEdit = async () => {
    if (!editForm.name?.trim()) { toast.error("운동 이름을 입력해주세요"); return; }
    const payload = {
      name: editForm.name!, category: editForm.category || "", target_muscle: editForm.target_muscle || "",
      difficulty: editForm.difficulty || "초급", description: editForm.description || "",
      steps: (editForm.steps || []).filter((s) => s.trim()), tips: (editForm.tips || []).filter((t) => t.trim()),
      media_url: "",
    };
    if (showAdd) {
      const { error } = await supabase.from("exercises").insert(payload);
      if (error) { toast.error("추가 실패"); return; }
      toast.success("운동이 추가되었습니다!");
    } else if (editingId) {
      const { error } = await supabase.from("exercises").update(payload).eq("id", editingId);
      if (error) { toast.error("수정 실패"); return; }
      toast.success("수정되었습니다!");
    }
    cancelEdit();
    fetchExercises();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("정말 삭제하시겠습니까?")) return;
    const { error } = await supabase.from("exercises").delete().eq("id", id);
    if (error) toast.error("삭제 실패");
    else { toast.success("삭제되었습니다"); fetchExercises(); }
  };

  const updateStep = (idx: number, val: string) => {
    const steps = [...(editForm.steps || [])]; steps[idx] = val;
    setEditForm({ ...editForm, steps });
  };
  const updateTip = (idx: number, val: string) => {
    const tips = [...(editForm.tips || [])]; tips[idx] = val;
    setEditForm({ ...editForm, tips });
  };

  // 스미스머신 기본 운동 Supabase에 시드
  const seedSmithMachineExercises = async () => {
    const smithExercises = [
      { name: "스미스머신 스쿼트", category: "스미스머신", target_muscle: "[다리] 하체 (대퇴사두근, 둔근)", difficulty: "초급",
        description: "고정된 바 궤도 덕분에 균형 잡기 쉬워 스쿼트 입문에 적합합니다. 자유바에 비해 안전하게 깊은 가동 범위를 연습할 수 있습니다.",
        steps: ["바를 승모근 위에 올리고 발을 바 아래 또는 약간 앞에 어깨 너비로 놓습니다.", "안전 후크를 풀고 등을 곧게 세웁니다.", "엉덩이를 뒤로 빼며 천천히 앉습니다.", "허벅지가 바닥과 평행이 될 때까지 내려갑니다.", "발 뒤꿈치로 밀며 일어서 시작 위치로 돌아옵니다."],
        tips: ["발을 몸 앞으로 내밀수록 둔근, 수직에 가까울수록 대퇴사두근에 자극됩니다.", "무릎이 발끝 방향과 일치하도록 유지하세요.", "완료 후 반드시 안전 후크를 걸어두세요."], media_url: "" },
      { name: "스미스머신 런지", category: "스미스머신", target_muscle: "[다리] 하체 (대퇴사두근, 둔근, 햄스트링)", difficulty: "초급",
        description: "스미스머신의 고정 궤도를 활용해 런지 자세를 안전하게 연습할 수 있습니다. 균형에 덜 집중할 수 있어 근육 자극에 더 집중 가능합니다.",
        steps: ["바를 승모근에 올리고 한 발을 뒤로 뻗어 앞 발 위치를 잡습니다.", "양 발은 앞뒤로 어깨 너비 간격으로 벌립니다.", "앞 무릎이 90도가 될 때까지 몸을 내립니다.", "뒷 무릎이 바닥 가까이 내려올 때까지 내립니다.", "앞 발 뒤꿈치로 밀며 일어납니다. 세트 후 반대편 반복."],
        tips: ["앞 무릎이 발끝을 크게 벗어나지 않도록 하세요.", "상체를 곧게 유지하고 코어에 힘을 주세요."], media_url: "" },
      { name: "스미스머신 힙 쓰러스트", category: "스미스머신", target_muscle: "[다리] 둔근 (대둔근), 햄스트링", difficulty: "초급",
        description: "스미스머신으로 바 높이를 고정해 골반 추진을 극대화하는 힙업 운동입니다. 초보자도 안정적으로 배울 수 있습니다.",
        steps: ["벤치에 상부 등을 기대고 앉은 자세에서 바를 골반 위에 내립니다.", "발을 어깨 너비로 바닥에 평평하게 놓습니다.", "발 뒤꿈치로 바닥을 밀며 골반을 위로 올립니다.", "골반이 지면과 평행이 될 때까지 올리고 대둔근을 쥐어짭니다.", "천천히 내려 시작 자세로 돌아옵니다."],
        tips: ["최상단에서 1~2초 수축을 유지하세요.", "바 아래에 패드를 대면 골반 부담이 줄어듭니다.", "허리가 과신전되지 않도록 코어를 유지하세요."], media_url: "" },
      { name: "스미스머신 벤치프레스", category: "스미스머신", target_muscle: "[가슴] 대흉근, 삼두근, 어깨 전면", difficulty: "초급",
        description: "스미스머신 고정 궤도로 벤치프레스를 안전하게 수행합니다. 스팟 없이도 고중량 훈련이 가능합니다.",
        steps: ["벤치를 스미스머신 아래에 위치시키고 눕습니다.", "바가 가슴 중앙 위에 오도록 조정합니다.", "견갑골을 모아 가슴을 열고 어깨 너비보다 넓게 바를 잡습니다.", "바를 가슴 중앙까지 천천히 내립니다.", "가슴에 힘을 주며 바를 위로 밀어 올립니다."],
        tips: ["자유 바와 궤도가 다르므로 처음엔 가벼운 무게로 적응하세요.", "손목이 꺾이지 않도록 주의하세요."], media_url: "" },
      { name: "스미스머신 인클라인 프레스", category: "스미스머신", target_muscle: "[가슴] 대흉근 상부, 어깨 전면", difficulty: "초급",
        description: "경사 벤치와 스미스머신으로 가슴 상부를 집중 공략합니다.",
        steps: ["벤치를 30~45도로 설정하고 스미스머신 아래에 놓습니다.", "바가 가슴 상부에 오도록 위치를 맞춥니다.", "견갑골을 모아 가슴을 올리고 바를 잡습니다.", "바를 가슴 상부까지 천천히 내립니다.", "가슴 상부 힘으로 바를 밀어 올립니다."],
        tips: ["경사가 너무 높으면 어깨 운동이 됩니다 – 30~40도가 적절합니다."], media_url: "" },
      { name: "스미스머신 숄더프레스", category: "스미스머신", target_muscle: "[어깨] 삼각근 전면·측면, 삼두근", difficulty: "초급",
        description: "스미스머신으로 안정적인 궤도에서 삼각근을 집중 단련합니다.",
        steps: ["시트에 앉아 바가 어깨 높이에 오도록 조정합니다.", "어깨 너비로 오버핸드 그립으로 바를 잡습니다.", "후크를 풀고 어깨 힘으로 바를 머리 위로 밀어 올립니다.", "팔이 거의 펴지면 잠시 멈춥니다.", "천천히 어깨 높이까지 내려옵니다."],
        tips: ["허리를 과도하게 젖히지 마세요.", "팔꿈치를 약간 앞으로 유지하면 어깨 부상을 예방할 수 있습니다."], media_url: "" },
      { name: "스미스머신 바벨 로우", category: "스미스머신", target_muscle: "[등] 광배근, 능형근, 승모근 중하부", difficulty: "중급",
        description: "상체를 숙이고 스미스머신 바를 당겨 등 두께를 만드는 운동입니다.",
        steps: ["바를 허리 높이에 세팅하고 발을 어깨 너비로 벌립니다.", "엉덩이를 뒤로 빼고 상체를 45~60도 기울입니다.", "오버핸드 그립으로 바를 잡습니다.", "견갑골을 모으며 바를 배꼽 방향으로 당깁니다.", "수축 후 천천히 내려 팔을 완전히 펴줍니다."],
        tips: ["허리가 둥글게 말리지 않도록 등을 평평하게 유지하세요.", "팔이 아닌 등으로 당기는 느낌에 집중하세요."], media_url: "" },
      { name: "스미스머신 카프 레이즈", category: "스미스머신", target_muscle: "[다리] 종아리 (비복근, 가자미근)", difficulty: "초급",
        description: "스미스머신으로 무거운 중량을 안전하게 올려 종아리를 집중 단련합니다.",
        steps: ["바를 승모근에 올리고 발 앞꿈치를 플레이트 위에 올립니다.", "발 뒤꿈치를 최대한 내려 스트레칭합니다.", "종아리 힘으로 발 뒤꿈치를 최대한 높이 올립니다.", "최고점에서 1~2초 수축을 유지합니다.", "천천히 내려 완전히 스트레칭합니다."],
        tips: ["완전한 가동 범위를 활용하세요.", "발 방향을 안쪽/바깥쪽으로 바꾸면 자극 부위가 달라집니다."], media_url: "" },
    ];

    for (const ex of smithExercises) {
      const { error } = await supabase.from("exercises").insert(ex);
      if (error) { toast.error(`추가 실패: ${ex.name}`); return; }
    }
    toast.success("스미스머신 기본 운동 8개가 추가되었습니다!");
    fetchExercises();
  };

  if (loading) return <Layout><div className="text-center text-muted-foreground py-12">로딩 중...</div></Layout>;

  return (
    <Layout>
      <div className="mb-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
          <BookOpen className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground">운동 방법</h1>
          <p className="text-muted-foreground text-sm">기구 사용법과 프리웨이트 가이드를 확인하세요</p>
        </div>
      </div>

      <Tabs defaultValue="machine" className="space-y-4" onValueChange={setActiveTab}>
        <TabsList className="bg-card border border-border">
          <TabsTrigger value="machine" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            🏋️ 기구
          </TabsTrigger>
          <TabsTrigger value="smith" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            🔩 스미스머신
          </TabsTrigger>
          <TabsTrigger value="freeweight" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Dumbbell className="w-4 h-4 mr-1" /> 프리웨이트
          </TabsTrigger>
        </TabsList>

        {/* Search — 탭 무관 통합 검색 */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="전체 통합 검색 (이름, 근육, 브랜드)..."
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-card border border-border text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        {isSearching && (
          <div className="text-xs text-muted-foreground px-1">
            전체 {filtered.length}개 결과 (탭 구분 없이 통합 검색 중)
          </div>
        )}

        {isAdmin && !showAdd && (
          <button onClick={startAdd} className="w-full py-3 rounded-xl border border-dashed border-primary/30 text-primary hover:bg-primary/5 transition-colors flex items-center justify-center gap-2 text-sm font-medium">
            <Plus className="w-4 h-4" /> 운동 추가
          </button>
        )}

        {showAdd && <ExerciseEditForm form={editForm} setForm={setEditForm} onSave={saveEdit} onCancel={cancelEdit} updateStep={updateStep} updateTip={updateTip} />}

        <TabsContent value="machine" className="space-y-8 mt-0">
          <ExerciseList grouped={grouped} expandedId={expandedId} setExpandedId={setExpandedId} editingId={editingId} isAdmin={isAdmin} startEdit={startEdit} handleDelete={handleDelete} editForm={editForm} setEditForm={setEditForm} saveEdit={saveEdit} cancelEdit={cancelEdit} updateStep={updateStep} updateTip={updateTip} searchQuery={searchQuery} showAdd={showAdd} />
        </TabsContent>
        <TabsContent value="smith" className="space-y-8 mt-0">
          {/* 스미스머신 운동이 없을 때 시드 버튼 */}
          {!isSearching && exercises.filter((e) => SMITH_MACHINE_BRANDS.includes(e.category)).length === 0 && isAdmin && !showAdd && (
            <div className="glass-card p-8 text-center space-y-4">
              <div className="text-4xl">🔩</div>
              <p className="text-muted-foreground text-sm">스미스머신 운동이 아직 없습니다</p>
              <button
                onClick={seedSmithMachineExercises}
                className="mx-auto flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
              >
                <Download className="w-4 h-4" /> 기본 운동 8개 불러오기
              </button>
            </div>
          )}
          <ExerciseList grouped={grouped} expandedId={expandedId} setExpandedId={setExpandedId} editingId={editingId} isAdmin={isAdmin} startEdit={startEdit} handleDelete={handleDelete} editForm={editForm} setEditForm={setEditForm} saveEdit={saveEdit} cancelEdit={cancelEdit} updateStep={updateStep} updateTip={updateTip} searchQuery={searchQuery} showAdd={showAdd} />
        </TabsContent>
        <TabsContent value="freeweight" className="space-y-8 mt-0">
          <ExerciseList grouped={grouped} expandedId={expandedId} setExpandedId={setExpandedId} editingId={editingId} isAdmin={isAdmin} startEdit={startEdit} handleDelete={handleDelete} editForm={editForm} setEditForm={setEditForm} saveEdit={saveEdit} cancelEdit={cancelEdit} updateStep={updateStep} updateTip={updateTip} searchQuery={searchQuery} showAdd={showAdd} />
        </TabsContent>
      </Tabs>
    </Layout>
  );
};

const ExerciseList = ({ grouped, expandedId, setExpandedId, editingId, isAdmin, startEdit, handleDelete, editForm, setEditForm, saveEdit, cancelEdit, updateStep, updateTip, searchQuery, showAdd }: any) => (
  <>
    {Array.from(grouped.entries()).map(([brand, items]: [string, Exercise[]]) => (
      <div key={brand}>
        <h2 className="text-lg font-display font-bold text-foreground mb-3 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-primary" />
          {brand}
          <span className="text-xs text-muted-foreground font-normal">({items.length})</span>
        </h2>
        <div className="space-y-3">
          {items.map((eq: Exercise, i: number) => {
            const isExpanded = expandedId === eq.id;
            const isEditing = editingId === eq.id;
            return (
              <div key={eq.id} className="glass-card overflow-hidden animate-fade-in" style={{ animationDelay: `${i * 0.04}s` }}>
                <button
                  onClick={() => { if (!isEditing) setExpandedId(isExpanded ? null : eq.id); }}
                  className="w-full flex items-center justify-between p-4 text-left hover:bg-secondary/30 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <h3 className="font-display font-semibold text-foreground text-sm md:text-base truncate">{eq.name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-muted-foreground">{eq.target_muscle}</span>
                      <Badge variant="outline" className={`text-[10px] ${difficultyColor[eq.difficulty] || ""}`}>{eq.difficulty}</Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    {isAdmin && (
                      <>
                        <button onClick={(e) => { e.stopPropagation(); startEdit(eq); }} className="text-muted-foreground hover:text-primary p-1"><Pencil className="w-4 h-4" /></button>
                        <button onClick={(e) => { e.stopPropagation(); handleDelete(eq.id); }} className="text-muted-foreground hover:text-destructive p-1"><Trash2 className="w-4 h-4" /></button>
                      </>
                    )}
                    {isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                  </div>
                </button>

                {isExpanded && !isEditing && (
                  <div className="px-4 pb-4 border-t border-border/50">
                    <div className="space-y-4 mt-4">
                      <p className="text-foreground text-sm leading-relaxed">{eq.description}</p>
                      {eq.steps?.length > 0 && (
                        <div>
                          <h4 className="font-display font-semibold text-foreground mb-2 flex items-center gap-2 text-sm">
                            <CheckCircle className="w-4 h-4 text-primary" /> 수행 방법
                          </h4>
                          <ol className="space-y-2">
                            {eq.steps.map((step: string, idx: number) => (
                              <li key={idx} className="flex gap-2 text-sm text-foreground">
                                <span className="w-5 h-5 rounded-full bg-primary/15 text-primary flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">{idx + 1}</span>
                                <span>{step}</span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}
                      {eq.tips?.length > 0 && (
                        <div>
                          <h4 className="font-display font-semibold text-foreground mb-2 flex items-center gap-2 text-sm">
                            <AlertTriangle className="w-4 h-4 text-warning" /> 주의사항 & 팁
                          </h4>
                          <ul className="space-y-1.5">
                            {eq.tips.map((tip: string, idx: number) => (
                              <li key={idx} className="flex gap-2 text-sm text-muted-foreground">
                                <span className="text-warning shrink-0">•</span>{tip}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {isEditing && (
                  <div className="border-t border-border/50">
                    <ExerciseEditForm form={editForm} setForm={setEditForm} onSave={saveEdit} onCancel={cancelEdit} updateStep={updateStep} updateTip={updateTip} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    ))}
    {Array.from(grouped.entries()).length === 0 && !showAdd && (
      <p className="text-center text-muted-foreground py-12">
        {searchQuery ? `"${searchQuery}"에 대한 검색 결과가 없습니다` : "등록된 운동이 없습니다"}
      </p>
    )}
  </>
);

export default EquipmentGuide;
