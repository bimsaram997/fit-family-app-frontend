// src/api/manualPlan.ts
import axios from 'axios';
import apiClient from './client';
import { ManualPlan, AiExercise } from '../types';

export interface CreateManualPlanPayload {
  name: string;
  workoutData: {
    schedule: string;
    bodyAnalysis: string;
    exercises: AiExercise[];
  };
  durationWeeks: number;
  imageKeys: string[];
  force?: boolean;
}

export async function getManualUploadUrls(contentTypes: string[]): Promise<{ uploadUrl: string; imageKey: string }[]> {
  const response = await apiClient.post('/manual/upload-url', { contentTypes });
  return response.data.uploadData;
}

export async function uploadImageToStorage(uploadUrl: string, file: File): Promise<void> {
  await axios.put(uploadUrl, file, {
    headers: { 'Content-Type': file.type }
  });
}

export async function getManualPlans(): Promise<ManualPlan[]> {
  const response = await apiClient.get('/manual/all-plans');
  return response.data;
}

export async function createManualPlan(payload: CreateManualPlanPayload): Promise<ManualPlan> {
  const response = await apiClient.post('/manual/create-plan', payload);
  return response.data.plan;
}

export async function deleteManualPlan(planId: number): Promise<void> {
  await apiClient.delete(`/manual/delete/${planId}`);
}

export const updateManualPlan = async (
  id: number,
  data: { 
    name?: string; 
    workoutData?: any; 
    isActive?: boolean;
    durationWeeks?: number;   // <-- Add this
    nextAnalysisDate?: string; // <-- Add this
  }
) => {
  const response = await apiClient.put(`/manual/${id}`, data);
  return response.data.plan ?? response.data;
};