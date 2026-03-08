import { Member, WorkoutLog, BodyStats } from "@/types/fitness";

export const mockMembers: Member[] = [
  { id: "1", name: "김민수", avatar: "MS", age: 28, goal: "근육 증량", joinDate: "2025-10-01", lastVisit: "2026-02-05", sessions: 48, muscleChange: 3.2, fatChange: -2.1 },
  { id: "2", name: "이서연", avatar: "SY", age: 32, goal: "체지방 감량", joinDate: "2025-11-15", lastVisit: "2026-02-04", sessions: 32, muscleChange: 1.5, fatChange: -4.8 },
  { id: "3", name: "박지훈", avatar: "JH", age: 25, goal: "스트렝스 향상", joinDate: "2025-09-01", lastVisit: "2026-02-06", sessions: 62, muscleChange: 4.1, fatChange: -1.3 },
  { id: "4", name: "최유진", avatar: "YJ", age: 30, goal: "체력 향상", joinDate: "2025-12-01", lastVisit: "2026-02-03", sessions: 24, muscleChange: 2.0, fatChange: -3.5 },
  { id: "5", name: "정하은", avatar: "HE", age: 27, goal: "다이어트", joinDate: "2026-01-05", lastVisit: "2026-02-06", sessions: 14, muscleChange: 0.8, fatChange: -1.9 },
];

export const mockWorkoutLogs: WorkoutLog[] = [
  {
    id: "w1", date: "2026-02-06",
    exercises: [
      { name: "벤치프레스", sets: [{ reps: 10, weight: 80 }, { reps: 8, weight: 85 }, { reps: 6, weight: 90 }] },
      { name: "인클라인 덤벨프레스", sets: [{ reps: 12, weight: 30 }, { reps: 10, weight: 32 }, { reps: 8, weight: 35 }] },
      { name: "케이블 크로스오버", sets: [{ reps: 15, weight: 20 }, { reps: 12, weight: 22 }] },
    ],
    notes: "오늘 컨디션 좋아서 벤치 90kg 성공! 💪",
    trainerFeedback: "벤치프레스 90kg 달성 축하합니다! 다음 주부터 92.5kg 도전해보겠습니다. 인클라인 자세가 많이 좋아졌어요.",
  },
  {
    id: "w2", date: "2026-02-04",
    exercises: [
      { name: "스쿼트", sets: [{ reps: 8, weight: 120 }, { reps: 6, weight: 130 }, { reps: 5, weight: 135 }] },
      { name: "레그프레스", sets: [{ reps: 12, weight: 200 }, { reps: 10, weight: 220 }] },
      { name: "레그컬", sets: [{ reps: 12, weight: 50 }, { reps: 10, weight: 55 }] },
    ],
    notes: "스쿼트 깊이 더 신경쓰기",
    videoUrl: "https://example.com/video1",
  },
  {
    id: "w3", date: "2026-02-02",
    exercises: [
      { name: "데드리프트", sets: [{ reps: 5, weight: 140 }, { reps: 5, weight: 150 }, { reps: 3, weight: 160 }] },
      { name: "바벨 로우", sets: [{ reps: 10, weight: 70 }, { reps: 8, weight: 75 }] },
    ],
    notes: "데드 160 3개 성공",
  },
];

export const mockBodyStats: BodyStats[] = [
  { date: "2025-10-01", weight: 78, muscleMass: 33.5, bodyFat: 18.2, benchPress: 70, squat: 100, deadlift: 120 },
  { date: "2025-10-15", weight: 77.5, muscleMass: 33.8, bodyFat: 17.8, benchPress: 72.5, squat: 105, deadlift: 125 },
  { date: "2025-11-01", weight: 77.8, muscleMass: 34.2, bodyFat: 17.3, benchPress: 75, squat: 110, deadlift: 130 },
  { date: "2025-11-15", weight: 77.2, muscleMass: 34.5, bodyFat: 16.9, benchPress: 77.5, squat: 115, deadlift: 135 },
  { date: "2025-12-01", weight: 77.5, muscleMass: 35.0, bodyFat: 16.5, benchPress: 80, squat: 120, deadlift: 140 },
  { date: "2025-12-15", weight: 77.0, muscleMass: 35.3, bodyFat: 16.2, benchPress: 82.5, squat: 122.5, deadlift: 142.5 },
  { date: "2026-01-01", weight: 77.3, muscleMass: 35.8, bodyFat: 15.8, benchPress: 85, squat: 127.5, deadlift: 147.5 },
  { date: "2026-01-15", weight: 76.8, muscleMass: 36.2, bodyFat: 15.5, benchPress: 87.5, squat: 130, deadlift: 150 },
  { date: "2026-02-01", weight: 76.5, muscleMass: 36.7, bodyFat: 15.1, benchPress: 90, squat: 135, deadlift: 155 },
];
