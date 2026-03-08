import quokkaStage1 from "@/assets/quokka-stage1.png";
import quokkaStage2 from "@/assets/quokka-stage2.png";
import quokkaStage3 from "@/assets/quokka-stage3.png";
import quokkaStage4 from "@/assets/quokka-stage4.png";
import quokkaStage5 from "@/assets/quokka-stage5.png";
import chickStage1 from "@/assets/chick-stage1.png";
import chickStage2 from "@/assets/chick-stage2.png";
import chickStage3 from "@/assets/chick-stage3.png";
import chickStage4 from "@/assets/chick-stage4.png";
import chickStage5 from "@/assets/chick-stage5.png";
import bullStage1 from "@/assets/bull-stage1.png";
import bullStage2 from "@/assets/bull-stage2.png";
import bullStage3 from "@/assets/bull-stage3.png";
import bullStage4 from "@/assets/bull-stage4.png";
import bullStage5 from "@/assets/bull-stage5.png";
import personStage1 from "@/assets/person-stage1.png";
import personStage2 from "@/assets/person-stage2.png";
import personStage3 from "@/assets/person-stage3.png";
import personStage4 from "@/assets/person-stage4.png";
import personStage5 from "@/assets/person-stage5.png";

export type CharacterType = "quokka" | "chick" | "bull" | "person";

// 5 stages per character: baby (lv1-3), growing (lv4-6), athletic (lv7-9), strong (lv10-12), legendary (lv13-15)
const CHARACTER_STAGE_IMAGES: Record<CharacterType, [string, string, string, string, string]> = {
  quokka: [quokkaStage1, quokkaStage2, quokkaStage3, quokkaStage4, quokkaStage5],
  chick: [chickStage1, chickStage2, chickStage3, chickStage4, chickStage5],
  bull: [bullStage1, bullStage2, bullStage3, bullStage4, bullStage5],
  person: [personStage1, personStage2, personStage3, personStage4, personStage5],
};

export const CHARACTER_INFO: Record<CharacterType, { label: string; emoji: string; description: string }> = {
  quokka: { label: "쿼카", emoji: "🐹", description: "세상에서 가장 행복한 동물" },
  chick: { label: "병아리 → 닭", emoji: "🐣", description: "알에서 불사조까지 진화" },
  bull: { label: "황소", emoji: "🐂", description: "송아지에서 전설의 황소로" },
  person: { label: "사람", emoji: "🧑", description: "꼬마에서 전설의 챔피언으로" },
};

interface LevelDef {
  level: number;
  minXp: number;
  names: Record<CharacterType, string>;
  emoji: string;
}

export const LEVEL_CONFIG: LevelDef[] = [
  { level: 1, minXp: 0, emoji: "👶", names: { quokka: "아기 쿼카", chick: "알", bull: "아기 송아지", person: "꼬마 헬린이" } },
  { level: 2, minXp: 300, emoji: "🧒", names: { quokka: "호기심 쿼카", chick: "금 간 알", bull: "풀 뜯는 송아지", person: "호기심 헬린이" } },
  { level: 3, minXp: 700, emoji: "🏃", names: { quokka: "산책 쿼카", chick: "아기 병아리", bull: "꼬마 황소", person: "러닝 초보" } },
  { level: 4, minXp: 1200, emoji: "💪", names: { quokka: "러닝 쿼카", chick: "삐약 병아리", bull: "돌진 황소", person: "스트레칭 마스터" } },
  { level: 5, minXp: 2000, emoji: "🔥", names: { quokka: "점프 쿼카", chick: "모이 병아리", bull: "투우 황소", person: "헬스 입문자" } },
  { level: 6, minXp: 3000, emoji: "⚡", names: { quokka: "근력 쿼카", chick: "날갯짓 병아리", bull: "파워 황소", person: "근력 트레이니" } },
  { level: 7, minXp: 4500, emoji: "🦾", names: { quokka: "파워 쿼카", chick: "청소년 닭", bull: "머슬 황소", person: "파워 리프터" } },
  { level: 8, minXp: 6500, emoji: "🏋️", names: { quokka: "머슬 쿼카", chick: "근육 닭", bull: "아이언 황소", person: "머슬맨" } },
  { level: 9, minXp: 9000, emoji: "🥊", names: { quokka: "피지크 쿼카", chick: "수탉 파이터", bull: "타이탄 황소", person: "피지크 선수" } },
  { level: 10, minXp: 12000, emoji: "🏆", names: { quokka: "챔피언 쿼카", chick: "철인 닭", bull: "황소 킹", person: "챔피언" } },
  { level: 11, minXp: 16000, emoji: "🦸", names: { quokka: "히어로 쿼카", chick: "불닭 워리어", bull: "미노타우로스", person: "히어로" } },
  { level: 12, minXp: 21000, emoji: "🗿", names: { quokka: "타이탄 쿼카", chick: "피닉스 닭", bull: "번개 황소", person: "타이탄" } },
  { level: 13, minXp: 27000, emoji: "👑", names: { quokka: "레전드 쿼카", chick: "전설의 수탉", bull: "전설의 황소", person: "레전드" } },
  { level: 14, minXp: 34000, emoji: "⚡", names: { quokka: "갓 쿼카", chick: "닭신", bull: "황소 갓", person: "갓오브머슬" } },
  { level: 15, minXp: 42000, emoji: "🌟", names: { quokka: "쿼카 더 그레이트", chick: "불사조", bull: "제우스 황소", person: "더 그레이트" } },
];

export const getLevelInfo = (level: number, characterType: CharacterType = "quokka") => {
  const config = LEVEL_CONFIG[Math.min(level - 1, 14)];
  return { ...config, name: config.names[characterType] };
};

export const getNextLevelXp = (level: number): number => {
  if (level >= 15) return 42000;
  return LEVEL_CONFIG[level].minXp;
};

export const getCurrentLevelXp = (level: number): number => {
  return LEVEL_CONFIG[Math.min(level - 1, 14)].minXp;
};

export const getLevelProgress = (totalXp: number, level: number): number => {
  if (level >= 15) return 100;
  const current = getCurrentLevelXp(level);
  const next = getNextLevelXp(level);
  return Math.min(Math.round(((totalXp - current) / (next - current)) * 100), 100);
};

export const getLevelXpDisplay = (totalXp: number, level: number): { current: number; needed: number } => {
  if (level >= 15) return { current: totalXp, needed: totalXp };
  const currentLevelMin = getCurrentLevelXp(level);
  const nextLevelMin = getNextLevelXp(level);
  return {
    current: totalXp - currentLevelMin,
    needed: nextLevelMin - currentLevelMin,
  };
};

/** Get the character image for a given level and character type - 5 stages */
export const getCharacterImage = (level: number, characterType: CharacterType = "quokka"): string => {
  const stages = CHARACTER_STAGE_IMAGES[characterType];
  if (level <= 3) return stages[0];
  if (level <= 6) return stages[1];
  if (level <= 9) return stages[2];
  if (level <= 12) return stages[3];
  return stages[4];
};

/** Get preview image for character selector (stage 3 - mid level) */
export const getCharacterPreview = (characterType: CharacterType): string => {
  return CHARACTER_STAGE_IMAGES[characterType][2];
};

/** Get all 5 stage images for a character type */
export const getCharacterStages = (characterType: CharacterType): string[] => {
  return CHARACTER_STAGE_IMAGES[characterType];
};

/** Preset badge/title types */
export const BADGE_PRESETS = [
  { value: "attendance_king", label: "🏅 출석왕", color: "bg-yellow-500/10 text-yellow-600" },
  { value: "diet_king", label: "👑 다이어트킹", color: "bg-green-500/10 text-green-600" },
  { value: "bulk_king", label: "💪 벌크업킹", color: "bg-blue-500/10 text-blue-600" },
  { value: "consistency", label: "🔥 꾸준왕", color: "bg-orange-500/10 text-orange-600" },
  { value: "perfect_diet", label: "🌟 식단마스터", color: "bg-purple-500/10 text-purple-600" },
];

export const getBadgeLabel = (badgeType: string, customLabel?: string | null): string => {
  if (badgeType === "custom" && customLabel) return customLabel;
  const preset = BADGE_PRESETS.find(b => b.value === badgeType);
  return preset?.label || badgeType;
};

export const getBadgeColor = (badgeType: string): string => {
  const preset = BADGE_PRESETS.find(b => b.value === badgeType);
  return preset?.color || "bg-primary/10 text-primary";
};
