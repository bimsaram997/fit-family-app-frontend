// src/api/weight.ts
import apiClient from './client';

export interface WeightLog {
  id: number;
  weightKg: number;
  date: string;
}

export async function saveWeight(weightKg: number): Promise<WeightLog> {
  const response = await apiClient.post('/weight', { weightKg });
  return response.data;
}

export async function getWeightHistory(): Promise<WeightLog[]> {
  const response = await apiClient.get('/weight');
  return response.data;
}