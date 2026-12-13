// src/api/logs.ts
import apiClient from './client';

export async function saveWorkoutLog(data: { planName: string, exerciseId: number, exerciseName: string, sets: number, reps: string, weightKg?: number }) {
  const response = await apiClient.post('/logs', data);
  return response.data.log;
}

// src/api/logs.ts
export async function checkWeekLog(planName: string, exerciseIds: number[]): Promise<{ 
  completedThisWeek: boolean, 
  completedDate: string | null, 
  loggedExerciseIds: number[],
  logs: any[] 
}> {
  const idsString = exerciseIds.join(',');
  const response = await apiClient.get(`/logs/status?planName=${encodeURIComponent(planName)}&exerciseIds=${idsString}`);
  return response.data;
}

export async function checkOverallWeekProgress(planStructure: Record<string, number[]>): Promise<{ daysCompleted: number,
   totalDaysRequired: number,
    isFullRoundCompleted: boolean,
   completedDayNames: string[]}> {
  const structureString = encodeURIComponent(JSON.stringify(planStructure));
  const response = await apiClient.get(`/logs/overall-progress?planStructure=${structureString}`);
  return response.data;
}

export async function getRoundHistory() {
  const response = await apiClient.get('/logs/history');
  return response.data;
}

export async function resetRound(): Promise<void> {
  await apiClient.post('/logs/reset-round');
}

export async function getStartedDays(): Promise<string[]> {
  const response = await apiClient.get('/logs/started-days');
  return response.data;
}