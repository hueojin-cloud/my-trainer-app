export interface Member {
  id: string;
  name: string;
  avatar: string;
  age: number;
  goal: string;
  joinDate: string;
  lastVisit: string;
  sessions: number;
  muscleChange: number;
  fatChange: number;
}

export interface WorkoutLog {
  id: string;
  date: string;
  exercises: Exercise[];
  notes: string;
  videoUrl?: string;
  trainerFeedback?: string;
}

export interface Exercise {
  name: string;
  sets: SetData[];
}

export interface SetData {
  reps: number;
  weight: number;
}

export interface BodyStats {
  date: string;
  weight: number;
  muscleMass: number;
  bodyFat: number;
  benchPress: number;
  squat: number;
  deadlift: number;
}

export interface Report {
  period: string;
  startDate: string;
  endDate: string;
  stats: BodyStats[];
  summary: string;
}
