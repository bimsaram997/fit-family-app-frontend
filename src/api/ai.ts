// src/api/ai.ts
import axios from 'axios';
import apiClient from './client';
import { AiPlan, AiExercise } from '../types';

export interface UpdatePlanPayload {
  name: string;
  durationWeeks: number;
  nextAnalysisDate: string;
  workoutData: {
    schedule: string;
    bodyAnalysis?: string;
    exercises: AiExercise[];
  };
}

export async function getAiStatus(): Promise<{ needsNewPlan: boolean; plan?: AiPlan; daysRemaining?: number }> {
  const response = await apiClient.get('/ai/status');
  return response.data;
}

export async function getUploadUrls(contentTypes: string[]): Promise<{ uploadUrl: string; imageKey: string }[]> {
  const response = await apiClient.post('/ai/upload-url', { contentTypes });
  return response.data.uploadData;
}

export async function uploadImageToStorage(uploadUrl: string, file: File): Promise<void> {
  // Note: We use standard axios here, NOT apiClient, because we don't want our JWT token attached to the Neon Storage URL.
  await axios.put(uploadUrl, file, {
    headers: { 'Content-Type': file.type }
  });
}

export async function generateAiPlan(prompt: string, imageKeys: string[], force: boolean = false): Promise<AiPlan> {
  const response = await apiClient.post('/ai/generate-plan', { prompt, imageKeys, force });
  return response.data.plan;
}

export async function updateAiPlan(planId: number, payload: UpdatePlanPayload): Promise<AiPlan> {
  const response = await apiClient.put(`/ai/plan/${planId}`, payload);
  return response.data.plan;
}