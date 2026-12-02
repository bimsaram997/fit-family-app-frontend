// src/pages/AiTrainer.tsx
import { useState, useEffect, ChangeEvent } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Typography, Paper, Box, TextField, Button,
  Alert, CircularProgress, IconButton, Chip, Dialog, 
  DialogTitle, DialogContent, DialogContentText, DialogActions,
  MenuItem
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import Layout from '../components/Layout';
import { AiPlan, AiExercise } from '../types';
import {
  getAiStatus,
  getUploadUrls,
  uploadImageToStorage,
  generateAiPlan,
  updateAiPlan
} from '../api/ai';

import { aiPromptSchema, editPlanSchema } from '../validators/authSchemas';

type AiPromptForm = z.infer<typeof aiPromptSchema>;
type EditPlanForm = z.infer<typeof editPlanSchema>;

const addExerciseSchema = z.object({
  day: z.string().min(1, "Day is required"),
  exerciseName: z.string().min(1, "Exercise name is required"),
  sets: z.number().min(1, "Sets required"),
  reps: z.string().min(1, "Reps required"),
  notes: z.string(),
});
type AddExerciseForm = z.infer<typeof addExerciseSchema>;

export default function AiTrainer() {
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [activePlan, setActivePlan] = useState<AiPlan | null>(null);
  const [editExercises, setEditExercises] = useState<AiExercise[]>([]);

  const [showConfirmDialog, setShowConfirmDialog] = useState<boolean>(false);
  const [pendingPrompt, setPendingPrompt] = useState<AiPromptForm | null>(null);
  const [showAddDialog, setShowAddDialog] = useState<boolean>(false);

  const { control: promptControl, handleSubmit: handlePromptSubmit, formState: { errors: promptErrors } } = useForm<AiPromptForm>({
    resolver: zodResolver(aiPromptSchema),
    defaultValues: { prompt: 'I am 99kg, 5ft 11in, returning after 1 year off. Goal: 78kg in 5 months.' }
  });

  const { control: editControl, handleSubmit: handleEditSubmit, reset: resetEditForm, formState: { errors: editErrors } } = useForm<EditPlanForm>({
    resolver: zodResolver(editPlanSchema),
    defaultValues: { name: '', durationWeeks: 0, nextAnalysisDate: '' }
  });

  const { control: addControl, handleSubmit: handleAddSubmit, reset: resetAddForm, formState: { errors: addErrors } } = useForm<AddExerciseForm>({
    resolver: zodResolver(addExerciseSchema),
    defaultValues: { day: '', exerciseName: '', sets: 3, reps: '10', notes: '' }
  });

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const data = await getAiStatus();
        if (!data.needsNewPlan && data.plan) {
          setActivePlan(data.plan);
          populateEditForm(data.plan);
        }
      } catch (err) {
        console.error('Error fetching AI status:', err);
        setError('Failed to load plan status. Please try again later.');
      }
    };
    fetchStatus();
  }, []);

  const populateEditForm = (plan: AiPlan) => {
    resetEditForm({
      name: plan.name,
      durationWeeks: plan.durationWeeks,
      nextAnalysisDate: new Date(plan.nextAnalysisDate).toISOString().split('T')[0],
    });
    setEditExercises([...plan.workoutData.exercises]);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      if (filesArray.length > 3) {
        setError('You can upload a maximum of 3 images.');
        return;
      }
      setImageFiles(filesArray);
      setError('');
    }
  };

  const onGenerateSubmit = async (data: AiPromptForm) => {
    if (activePlan && activePlan.isActive) {
      setPendingPrompt(data);
      setShowConfirmDialog(true);
      return;
    }
    await executeGeneration(data, false);
  };

const executeGeneration = async (data: AiPromptForm, force: boolean) => {
    setLoading(true);
    setError('');
    setSuccessMsg('');
    setShowConfirmDialog(false);

    try {
      let imageKeys: string[] = [];
      if (imageFiles.length > 0) {
        const contentTypes = imageFiles.map(file => file.type);
        const uploadData = await getUploadUrls(contentTypes);
        await Promise.all(uploadData.map((upload, index) =>
          uploadImageToStorage(upload.uploadUrl, imageFiles[index])
        ));
        imageKeys = uploadData.map((upload) => upload.imageKey);
      }

      const plan = await generateAiPlan(data.prompt, imageKeys, force);
      setActivePlan(plan);
      populateEditForm(plan);
      setSuccessMsg('New plan generated! Old plan has been deactivated.');
      setPendingPrompt(null);
    } catch (err: any) {
      if (err.response?.data?.error === 'ACTIVE_PLAN_EXISTS') {
        setPendingPrompt(data);
        setShowConfirmDialog(true);
      } else {
        setError(err.response?.data?.error || 'Failed to generate plan.');
        setPendingPrompt(null);
      }
    } finally {
      setLoading(false);
    }
  };
  const handleConfirmNewPlan = () => {
    if (pendingPrompt) {
      executeGeneration(pendingPrompt, true);
    }
  };

  const onEditSubmit = async (data: EditPlanForm) => {
    if (!activePlan) return;
    setLoading(true);
    setError('');
    setSuccessMsg('');

    try {
      const updatedWorkoutData = {
        ...activePlan.workoutData,
        exercises: editExercises
      };

      const updatedPlan = await updateAiPlan(activePlan.id, {
        ...data,
        workoutData: updatedWorkoutData
      });

      setActivePlan(updatedPlan);
      setSuccessMsg('Plan saved successfully as Active!');
    } catch (error: any) {
      console.error("Backend error:", error.response?.data || error);
      setError(error.response?.data?.error || 'Failed to save plan.');
    } finally {
      setLoading(false);
    }
  };

  const handleExerciseChange = (index: number, field: keyof AiExercise, value: string | number) => {
    const updated = [...editExercises];
    updated[index] = { ...updated[index], [field]: value };
    setEditExercises(updated);
  };

  const handleDeleteExercise = (index: number) => {
    setEditExercises(editExercises.filter((_, i) => i !== index));
  };

  const onAddExerciseSubmit = (data: AddExerciseForm) => {
    setEditExercises([...editExercises, data]);
    setShowAddDialog(false);
    resetAddForm();
  };

  const groupedExercises = editExercises.reduce((acc, ex) => {
    if (!acc[ex.day]) acc[ex.day] = [];
    acc[ex.day].push(ex);
    return acc;
  }, {} as Record<string, AiExercise[]>);

  const availableDays = Object.keys(groupedExercises);

  return (
    <Layout fullWidth>
      {/* Full-screen background with a comfortable centered max width */}
      <Box className="w-full min-h-full px-4 md:px-8 py-6 pb-28 bg-gray-100 box-border">
        <Box className="w-full max-w-7xl mx-auto">

          {/* AI GENERATOR FORM */}
          <Paper className="w-full p-6 mb-8 shadow-md">
            <Typography variant="h5" gutterBottom color="primary">AI Trainer</Typography>
            <Typography variant="body2" color="text.secondary" className="mb-4">
              Generate a brand new workout split using AI.
            </Typography>

            {error && <Alert severity="error" className="mb-4">{error}</Alert>}
            {successMsg && <Alert severity="success" className="mb-4">{successMsg}</Alert>}

            <form onSubmit={handlePromptSubmit(onGenerateSubmit)} className="flex flex-col gap-4 w-full">
              <Controller
                name="prompt"
                control={promptControl}
                render={({ field }) => (
                  <TextField {...field} label="Describe your goals" multiline rows={4} fullWidth error={!!promptErrors.prompt} helperText={promptErrors.prompt?.message} />
                )}
              />
              
              <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
                <Button variant="outlined" component="label">
                  Upload Photos (Max 3)
                  <input type="file" hidden multiple accept="image/*" onChange={handleFileChange} />
                </Button>
                {imageFiles.length > 0 && <Typography variant="body2" color="success.main">{imageFiles.length} attached ✓</Typography>}
              </div>

              <Button type="submit" variant="contained" color="secondary" size="large" disabled={loading} startIcon={loading ? <CircularProgress size={20} /> : <AutoAwesomeIcon />}>
                {loading ? 'Processing...' : 'Generate New Plan'}
              </Button>
            </form>
          </Paper>

          {/* EDITABLE PLAN */}
          {activePlan && (
            <Paper className="w-full p-6 bg-gray-50 shadow-md">
              <Box className="flex justify-between items-center mb-4">
                <Typography variant="h5" color="primary">Edit Your Plan</Typography>
                <Chip label={activePlan.isActive ? "Active Plan" : "Inactive Plan"} color={activePlan.isActive ? "success" : "default"} />
              </Box>

              {activePlan.workoutData.bodyAnalysis && (
                <Alert severity="info" className="mb-6">
                  <strong>AI Analysis:</strong> {activePlan.workoutData.bodyAnalysis}
                </Alert>
              )}

              <form id="edit-plan-form" onSubmit={handleEditSubmit(onEditSubmit)} className="flex flex-col gap-6 w-full">
                
                {/* Metadata */}
                <Paper className="p-4 border border-gray-200 w-full">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Controller name="name" control={editControl} render={({ field }) => <TextField {...field} label="Plan Name" fullWidth error={!!editErrors.name} helperText={editErrors.name?.message} />} />
                    <Controller name="durationWeeks" control={editControl} render={({ field }) => <TextField {...field} label="Duration (Weeks)" type="number" fullWidth error={!!editErrors.durationWeeks} helperText={editErrors.durationWeeks?.message} />} />
                    <Controller
                      name="nextAnalysisDate"
                      control={editControl}
                      render={({ field }) => (
                        <TextField {...field} label="Next Analysis Date" type="date" fullWidth slotProps={{ inputLabel: { shrink: true } }} error={!!editErrors.nextAnalysisDate} helperText={editErrors.nextAnalysisDate?.message} />
                      )}
                    />
                  </div>
                </Paper>

                {/* Grouped Exercises */}
                <div className="flex flex-col gap-6 w-full">
                  {Object.entries(groupedExercises).map(([day, exercises]) => (
                    <Paper key={day} className="p-4 border-l-4 border-blue-500 shadow-sm w-full">
                      <Typography variant="h6" className="mb-4 bg-blue-50 p-2 rounded">{day}</Typography>
                      
                      <div className="flex flex-col gap-4">
                        {exercises.map((ex) => {
                          const globalIndex = editExercises.findIndex(e => e === ex);
                          return (
                            <div key={globalIndex} className="border border-gray-200 rounded p-3 bg-white md:border-none md:p-0 md:bg-transparent">
                              
                              <div className="flex flex-col md:flex-row gap-3 items-start md:items-center w-full">
                                <TextField label="Exercise Name" size="small" className="w-full md:w-1/3" value={ex.exerciseName} onChange={(e) => handleExerciseChange(globalIndex, 'exerciseName', e.target.value)} />
                                <TextField label="Sets" type="number" size="small" className="w-full md:w-24" value={ex.sets} onChange={(e) => handleExerciseChange(globalIndex, 'sets', Number(e.target.value))} />
                                <TextField label="Reps" size="small" className="w-full md:w-28" value={ex.reps} onChange={(e) => handleExerciseChange(globalIndex, 'reps', e.target.value)} />
                                <TextField label="Notes" size="small" className="w-full md:flex-grow" value={ex.notes} onChange={(e) => handleExerciseChange(globalIndex, 'notes', e.target.value)} />
                                <IconButton color="error" onClick={() => handleDeleteExercise(globalIndex)} className="self-end md:self-center"><DeleteIcon /></IconButton>
                              </div>

                            </div>
                          );
                        })}
                      </div>
                    </Paper>
                  ))}
                </div>

              </form>
            </Paper>
          )}

        </Box>

        {/* --- FIXED BOTTOM ACTION BAR --- */}
        {activePlan && (
          <div className="fixed bottom-0 left-0 right-0 w-full bg-white border-t border-gray-300 px-4 md:px-8 py-3 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] z-50">
            <div className="w-full max-w-7xl mx-auto flex justify-between items-center">
              <Button 
                type="button" 
                startIcon={<AddIcon />} 
                variant="outlined" 
                onClick={() => setShowAddDialog(true)}
              >
                Add Exercise
              </Button>
              
              <div className="flex gap-4">
                <Button 
                  type="button"
                  variant="text" 
                  color="inherit"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                >
                  Back to Top
                </Button>
                <Button 
                  type="submit" 
                  form="edit-plan-form"
                  startIcon={<SaveIcon />} 
                  variant="contained" 
                  color="success" 
                  disabled={loading}
                >
                  {loading ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* --- DIALOGS --- */}
        <Dialog open={showConfirmDialog} onClose={() => setShowConfirmDialog(false)}>
          <DialogTitle>Active Plan Exists</DialogTitle>
          <DialogContent>
            <DialogContentText>
              You already have an active plan. Do you want to deactivate your current plan and generate a new one?
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowConfirmDialog(false)} color="primary">Cancel</Button>
            <Button onClick={handleConfirmNewPlan} color="error" variant="contained" disabled={loading}>
              {loading ? 'Processing...' : 'Yes, Replace Plan'}
            </Button>
          </DialogActions>
        </Dialog>

        <Dialog open={showAddDialog} onClose={() => setShowAddDialog(false)} fullWidth maxWidth="sm">
          <DialogTitle>Add New Exercise</DialogTitle>
          <form onSubmit={handleAddSubmit(onAddExerciseSubmit)}>
            <DialogContent>
              <div className="flex flex-col gap-4 mt-2">
                <Controller
                  name="day"
                  control={addControl}
                  render={({ field }) => (
                    <TextField {...field} select label="Select Day" fullWidth error={!!addErrors.day} helperText={addErrors.day?.message}>
                      {availableDays.map((day) => (
                        <MenuItem key={day} value={day}>{day}</MenuItem>
                      ))}
                    </TextField>
                  )}
                />
                <Controller name="exerciseName" control={addControl} render={({ field }) => <TextField {...field} label="Exercise Name" fullWidth error={!!addErrors.exerciseName} helperText={addErrors.exerciseName?.message} />} />
                <div className="flex gap-4">
                  <Controller name="sets" control={addControl} render={({ field }) => <TextField {...field} label="Sets" type="number" fullWidth error={!!addErrors.sets} helperText={addErrors.sets?.message} />} />
                  <Controller name="reps" control={addControl} render={({ field }) => <TextField {...field} label="Reps" fullWidth error={!!addErrors.reps} helperText={addErrors.reps?.message} />} />
                </div>
                <Controller name="notes" control={addControl} render={({ field }) => <TextField {...field} label="Notes (Optional)" fullWidth multiline rows={2} />} />
              </div>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setShowAddDialog(false)}>Cancel</Button>
              <Button type="submit" variant="contained" color="primary">Add Exercise</Button>
            </DialogActions>
          </form>
        </Dialog>

      </Box>
    </Layout>
  );
}