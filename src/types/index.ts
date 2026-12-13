// src/types/index.ts

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'very_active';

export interface User {
  id: number;
  name: string;
  email: string;
  age: number;
  gender: 'male' | 'female';
  weightKg: number;
  heightCm: number;
  goalWeightKg: number;
  activityLevel: ActivityLevel;
  dailyCalorieTarget: number;
  createdAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  message: string;
  token: string;
  user: User;
}

export interface ApiError {
  error?: string;
  errors?: string[];
}

// src/types/index.ts

export interface AiExercise {
  day: string;
  exerciseName: string;
  sets: number;
  reps: string;
  notes: string;
}

export interface AiPlan {
  id: number;
  name: string;
  durationWeeks: number;
  nextAnalysisDate: string;
  workoutData: {
    schedule: string;
    bodyAnalysis?: string;
    exercises: AiExercise[];
  };
  isActive: boolean;
}

// src/types/index.ts
export interface ManualPlan {
  id: number;
  name: string;
   durationWeeks: number;
  nextAnalysisDate: string;
  exercises: {
    schedule: string;
    bodyAnalysis: string;
    exercises: AiExercise[];
  };
  isActive: boolean;
  createdAt: string;
  images?: { id: number; imageKey: string }[];
}