import { Apple, Beef, Droplets, Flame } from "lucide-react";

interface NutritionItem {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

const RECOMMENDED_FOODS: { category: string; icon: React.ReactNode; items: NutritionItem[] }[] = [
  {
    category: "🥩 단백질 추천",
    icon: <Beef className="w-4 h-4" />,
    items: [
      { name: "닭가슴살 (100g)", calories: 165, protein: 31, carbs: 0, fat: 3.6 },
      { name: "계란 2개", calories: 156, protein: 13, carbs: 1.1, fat: 10.6 },
      { name: "그릭요거트 (200g)", calories: 130, protein: 20, carbs: 8, fat: 0.7 },
      { name: "연어 (100g)", calories: 208, protein: 20, carbs: 0, fat: 13 },
      { name: "두부 (150g)", calories: 120, protein: 13, carbs: 3, fat: 6 },
      { name: "소고기 안심 (100g)", calories: 250, protein: 26, carbs: 0, fat: 15 },
    ],
  },
  {
    category: "🍚 탄수화물 추천",
    icon: <Apple className="w-4 h-4" />,
    items: [
      { name: "현미밥 (200g)", calories: 220, protein: 5, carbs: 46, fat: 1.8 },
      { name: "고구마 (150g)", calories: 135, protein: 2, carbs: 32, fat: 0.1 },
      { name: "오트밀 (50g)", calories: 190, protein: 7, carbs: 34, fat: 3.5 },
      { name: "바나나 1개", calories: 105, protein: 1.3, carbs: 27, fat: 0.4 },
      { name: "통밀빵 2장", calories: 180, protein: 7, carbs: 34, fat: 2.5 },
      { name: "퀴노아 (100g)", calories: 120, protein: 4.4, carbs: 21, fat: 1.9 },
    ],
  },
  {
    category: "🥑 지방 추천",
    icon: <Droplets className="w-4 h-4" />,
    items: [
      { name: "아보카도 반개", calories: 120, protein: 1.5, carbs: 6, fat: 11 },
      { name: "아몬드 (30g)", calories: 170, protein: 6, carbs: 6, fat: 15 },
      { name: "올리브오일 1T", calories: 120, protein: 0, carbs: 0, fat: 14 },
      { name: "호두 (30g)", calories: 196, protein: 4.6, carbs: 4, fat: 19.5 },
      { name: "땅콩버터 2T", calories: 190, protein: 7, carbs: 7, fat: 16 },
      { name: "치아씨드 (15g)", calories: 73, protein: 2.5, carbs: 6, fat: 4.6 },
    ],
  },
];

const NutritionRecommendation = () => {
  return (
    <div className="glass-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <Flame className="w-5 h-5 text-primary" />
        <h3 className="font-display font-semibold text-foreground">영양소별 추천 식품</h3>
      </div>
      <p className="text-xs text-muted-foreground mb-4">
        균형 잡힌 식단을 위해 각 영양소별 추천 식품과 대략적인 칼로리·성분 정보입니다.
      </p>

      <div className="space-y-5">
        {RECOMMENDED_FOODS.map((cat) => (
          <div key={cat.category}>
            <h4 className="text-sm font-semibold text-foreground mb-2">{cat.category}</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {cat.items.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 text-sm"
                >
                  <span className="font-medium text-foreground">{item.name}</span>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground shrink-0">
                    <span className="text-primary font-semibold">{item.calories}kcal</span>
                    <span>P {item.protein}g</span>
                    <span>C {item.carbs}g</span>
                    <span>F {item.fat}g</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default NutritionRecommendation;
