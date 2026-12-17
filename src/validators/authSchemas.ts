import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  
  // Use preprocess to handle the HTML string -> number conversion cleanly
  age: z.preprocess((val) => Number(val), z.number().int().positive("Age must be a positive number")),
  gender: z.enum(["male", "female"]),
  weight_kg: z.preprocess((val) => Number(val), z.number().positive("Weight must be a positive number")),
  height_cm: z.preprocess((val) => Number(val), z.number().positive("Height must be a positive number")),
  goal_weight_kg: z.preprocess((val) => Number(val), z.number().positive("Goal weight must be a positive number")),
   targetDate: z.string().min(1, "Target date is required"),
  activityLevel: z.enum(["sedentary", "light", "moderate", "very_active"]),
});

export type RegisterFormData = z.infer<typeof registerSchema>;

export const aiPromptSchema = z.object({
  prompt: z.string().min(10, "Please provide a bit more detail (at least 10 characters)."),
});

export const editPlanSchema = z.object({
  name: z.string().min(3, "Plan name must be at least 3 characters"),
  durationWeeks: z.number().min(1, "Must be at least 1 week"),
  nextAnalysisDate: z.string().min(1, "Date is required"),
});