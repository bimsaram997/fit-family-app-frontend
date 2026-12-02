// src/pages/ManualPlans.tsx
import { useState, useEffect, ChangeEvent } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Typography, Paper, Box, TextField, Button, Alert,
  CircularProgress, IconButton, Dialog, DialogTitle,
  DialogContent, DialogContentText, DialogActions, MenuItem
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';
import Layout from '../components/Layout';
import { AiExercise } from '../types';
import {
  getManualPlans,
  createManualPlan,
  updateManualPlan,
  getManualUploadUrls,
  uploadImageToStorage
} from '../api/manualPlan';

const planSchema = z.object({
  name: z.string().min(3, "Name must be at least 3 characters"),
  schedule: z.string().min(1, "Schedule is required"),
});
type PlanForm = z.infer<typeof planSchema>;

interface DaySection {
  id: string;
  dayName: string;
}

const createDaySection = (dayName: string, index = 0): DaySection => ({
  id: `day-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
  dayName,
});

export default function ManualPlans() {
  const [fetching, setFetching] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [existingPlanId, setExistingPlanId] = useState<number | null>(null);
  const [daySections, setDaySections] = useState<DaySection[]>([]);
  const [formExercises, setFormExercises] = useState<AiExercise[]>([]);
  const [imageFiles, setImageFiles] = useState<File[]>([]);

  // Add exercise dialog state
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newExercise, setNewExercise] = useState<AiExercise>({
    day: '',
    exerciseName: '',
    sets: 3,
    reps: '10',
    notes: '',
  });

  // Confirmation Dialog State
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<any>(null);

  const { control, handleSubmit, reset, formState: { errors } } = useForm<PlanForm>({
    resolver: zodResolver(planSchema),
    defaultValues: { name: '', schedule: '5 days on, 2 off' }
  });

  // Load existing plan on mount
  useEffect(() => {
    const loadExistingPlan = async () => {
      try {
        const plans = await getManualPlans();
        if (plans.length > 0) {
          const plan = plans[0];
          const exercisesList: AiExercise[] = plan.exercises?.exercises || [];
          const uniqueDays = Array.from(
            new Set(exercisesList.map((ex) => ex.day).filter(Boolean))
          );

          setExistingPlanId(plan.id);
          reset({
            name: plan.name,
            schedule: plan.exercises?.schedule || '5 days on, 2 off',
          });
          setFormExercises([...exercisesList]);
          setDaySections(uniqueDays.map((dayName, idx) => createDaySection(dayName, idx)));
        }
      } catch (err) {
        setError('Failed to load plan data.');
      } finally {
        setFetching(false);
      }
    };
    loadExistingPlan();
  }, [reset]);

  const availableDays = daySections.map((section) => section.dayName).filter(Boolean);

  // --- Handlers ---
  const handleExerciseChange = (
    globalIndex: number,
    field: keyof AiExercise,
    value: string | number
  ) => {
    const updated = [...formExercises];
    updated[globalIndex] = { ...updated[globalIndex], [field]: value };
    setFormExercises(updated);
  };

  // Rename the Day while keeping section.id stable so the input never remounts
  const handleRenameDay = (sectionId: string, newDayName: string) => {
    setDaySections((prevSections) => {
      const target = prevSections.find((s) => s.id === sectionId);
      const oldDayName = target?.dayName ?? '';

      setFormExercises((prevExercises) =>
        prevExercises.map((ex) =>
          ex.day === oldDayName ? { ...ex, day: newDayName } : ex
        )
      );

      return prevSections.map((s) =>
        s.id === sectionId ? { ...s, dayName: newDayName } : s
      );
    });
  };

  const handleDeleteExercise = (globalIndex: number) => {
    setFormExercises(formExercises.filter((_, i) => i !== globalIndex));
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      if (filesArray.length > 3) {
        setError('Max 3 images allowed.');
        return;
      }
      setImageFiles(filesArray);
      setError('');
    }
  };

  const handleAddExerciseSubmit = () => {
    const trimmedDay = newExercise.day.trim();
    const trimmedName = newExercise.exerciseName.trim();

    if (!trimmedDay || !trimmedName) {
      setError("Day and Exercise name are required.");
      return;
    }

    const exerciseToAdd: AiExercise = {
      ...newExercise,
      day: trimmedDay,
      exerciseName: trimmedName,
    };

    setFormExercises((prev) => [...prev, exerciseToAdd]);
    setDaySections((prev) =>
      prev.some((s) => s.dayName === trimmedDay)
        ? prev
        : [...prev, createDaySection(trimmedDay, prev.length)]
    );

    setError('');
    setShowAddDialog(false);
    setNewExercise({
      day: trimmedDay,
      exerciseName: '',
      sets: 3,
      reps: '10',
      notes: '',
    });
  };

  // --- Submit ---
  const onSubmit = async (data: PlanForm) => {
    if (formExercises.length === 0) {
      setError("Please add at least one exercise.");
      return;
    }

    setLoading(true);
    setError('');
    setSuccessMsg('');

    try {
      let imageKeys: string[] = [];
      if (imageFiles.length > 0) {
        const contentTypes = imageFiles.map(f => f.type);
        const uploadData = await getManualUploadUrls(contentTypes);
        await Promise.all(uploadData.map((upload, index) =>
          uploadImageToStorage(upload.uploadUrl, imageFiles[index])
        ));
        imageKeys = uploadData.map((upload) => upload.imageKey);
      }

      const workoutData = {
        schedule: data.schedule,
        bodyAnalysis: "Manually created plan.",
        exercises: formExercises
      };

      if (existingPlanId) {
        await updateManualPlan(existingPlanId, {
          name: data.name,
          workoutData,
        });
        setSuccessMsg('Plan updated successfully!');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        const payload = {
          name: data.name,
          workoutData,
          imageKeys,
          force: false
        };
        await executeCreate(payload, false);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to save plan.');
    } finally {
      setLoading(false);
    }
  };

  const executeCreate = async (payload: any, force: boolean) => {
    try {
      const newPlan = await createManualPlan({ ...payload, force });
      const created =  newPlan;
      setExistingPlanId(created.id);
      setSuccessMsg('Plan created successfully!');
      setPendingPayload(null);
      setShowConfirmDialog(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      if (err.response?.data?.error === 'ACTIVE_PLAN_EXISTS') {
        setPendingPayload(payload);
        setShowConfirmDialog(true);
      } else {
        setError(err.response?.data?.error || 'Failed to create plan.');
        setPendingPayload(null);
      }
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <Layout>
        <Box className="flex justify-center items-center h-64">
          <CircularProgress />
        </Box>
      </Layout>
    );
  }

  return (
    <Layout>
      <Box className="w-full px-4 md:px-8 py-6 pb-24">

        <Box className="flex justify-between items-center mb-6">
          <Typography variant="h4" color="primary">
            {existingPlanId ? 'Edit Manual Plan' : 'Create Manual Plan'}
          </Typography>
        </Box>

        {error && <Alert severity="error" className="mb-4">{error}</Alert>}
        {successMsg && <Alert severity="success" className="mb-4">{successMsg}</Alert>}

        <Paper className="p-6 shadow-md border-t-4 border-blue-500 bg-gray-50">
          <form id="manual-plan-form" onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">

            {/* Metadata */}
            <Paper className="p-4 border border-gray-200">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Controller
                  name="name"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Plan Name"
                      fullWidth
                      error={!!errors.name}
                      helperText={errors.name?.message}
                    />
                  )}
                />
                <Controller
                  name="schedule"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Schedule (e.g., 5 days on, 2 off)"
                      fullWidth
                      error={!!errors.schedule}
                      helperText={errors.schedule?.message}
                    />
                  )}
                />
              </div>

              {!existingPlanId && (
                <Box className="flex flex-col gap-2 mt-4 pt-4 border-t border-gray-100">
                  <Typography variant="subtitle2" className="font-bold">Progress Photos (Optional)</Typography>
                  <Button variant="outlined" component="label" className="self-start">
                    Upload Photos (Max 3)
                    <input type="file" hidden multiple accept="image/*" onChange={handleFileChange} />
                  </Button>
                  {imageFiles.length > 0 && (
                    <Typography variant="body2" color="success.main">{imageFiles.length} attached ✓</Typography>
                  )}
                </Box>
              )}
            </Paper>

            {/* Grouped Exercises with Stable Day Section Keys */}
            <div className="flex flex-col gap-6">
              {daySections.map((section) => {
                const dayExercises = formExercises.filter((ex) => ex.day === section.dayName);

                return (
                  <Paper key={section.id} className="p-4 border-l-4 border-blue-500 shadow-sm">
                    {/* Editable Day Header */}
                    <div className="mb-4 bg-blue-50 p-2 rounded">
                      <TextField
                        value={section.dayName}
                        onChange={(e) => handleRenameDay(section.id, e.target.value)}
                        variant="standard"
                        fullWidth
                        placeholder="e.g., Day 1: Push"
                        slotProps={{
                          input: {
                            disableUnderline: false,
                            style: { fontSize: '1.25rem', fontWeight: 'bold', color: '#1976d2' },
                          },
                        }}
                      />
                    </div>

                    <div className="flex flex-col gap-4">
                      {dayExercises.map((ex) => {
                        const globalIndex = formExercises.indexOf(ex);
                        return (
                          <div
                            key={globalIndex}
                            className="border border-gray-200 rounded p-3 bg-white md:border-none md:p-0 md:bg-transparent"
                          >
                            <div className="flex flex-col md:flex-row gap-3 items-start md:items-center">
                              <TextField
                                label="Exercise Name"
                                size="small"
                                className="w-full md:w-1/3"
                                value={ex.exerciseName}
                                onChange={(e) => handleExerciseChange(globalIndex, 'exerciseName', e.target.value)}
                              />
                              <TextField
                                label="Sets"
                                type="number"
                                size="small"
                                className="w-full md:w-24"
                                value={ex.sets}
                                onChange={(e) => handleExerciseChange(globalIndex, 'sets', Number(e.target.value))}
                              />
                              <TextField
                                label="Reps"
                                size="small"
                                className="w-full md:w-28"
                                value={ex.reps}
                                onChange={(e) => handleExerciseChange(globalIndex, 'reps', e.target.value)}
                              />
                              <TextField
                                label="Notes"
                                size="small"
                                className="w-full md:flex-grow"
                                value={ex.notes}
                                onChange={(e) => handleExerciseChange(globalIndex, 'notes', e.target.value)}
                              />
                              <IconButton
                                color="error"
                                onClick={() => handleDeleteExercise(globalIndex)}
                                className="self-end md:self-center"
                              >
                                <DeleteIcon />
                              </IconButton>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Paper>
                );
              })}
            </div>
          </form>
        </Paper>

        {/* --- FIXED BOTTOM ACTION BAR --- */}
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-300 p-3 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] z-50 flex justify-between items-center">
          <Button
            type="button"
            startIcon={<AddIcon />}
            variant="outlined"
            onClick={() => {
              const defaultDay = availableDays.length > 0 ? availableDays[availableDays.length - 1] : '';
              setNewExercise({
                day: defaultDay,
                exerciseName: '',
                sets: 3,
                reps: '10',
                notes: '',
              });
              setShowAddDialog(true);
            }}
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
              form="manual-plan-form"
              startIcon={loading ? <CircularProgress size={20} /> : <SaveIcon />}
              variant="contained"
              color="success"
              disabled={loading}
            >
              {loading ? 'Saving...' : 'Save Plan'}
            </Button>
          </div>
        </div>

        {/* --- ADD EXERCISE DIALOG --- */}
        <Dialog open={showAddDialog} onClose={() => setShowAddDialog(false)} fullWidth maxWidth="sm">
          <DialogTitle>Add New Exercise</DialogTitle>
          <DialogContent>
            <div className="flex flex-col gap-4 mt-2">
              <TextField
                select
                label="Select Day"
                fullWidth
                value={availableDays.includes(newExercise.day) ? newExercise.day : 'New Day'}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'New Day') {
                    setNewExercise({ ...newExercise, day: '' });
                  } else {
                    setNewExercise({ ...newExercise, day: val });
                  }
                }}
              >
                {availableDays.map((day) => (
                  <MenuItem key={day} value={day}>{day}</MenuItem>
                ))}
                <MenuItem value="New Day">
                  <em>+ Add New Day</em>
                </MenuItem>
              </TextField>

              {!availableDays.includes(newExercise.day) && (
                <TextField
                  label="Enter New Day Name (e.g., Day 4: Arms)"
                  fullWidth
                  value={newExercise.day}
                  onChange={(e) => setNewExercise({ ...newExercise, day: e.target.value })}
                  autoFocus
                />
              )}

              <TextField
                label="Exercise Name"
                fullWidth
                value={newExercise.exerciseName}
                onChange={(e) => setNewExercise({ ...newExercise, exerciseName: e.target.value })}
              />
              <div className="flex gap-4">
                <TextField
                  label="Sets"
                  type="number"
                  fullWidth
                  value={newExercise.sets}
                  onChange={(e) => setNewExercise({ ...newExercise, sets: Number(e.target.value) })}
                />
                <TextField
                  label="Reps"
                  fullWidth
                  value={newExercise.reps}
                  onChange={(e) => setNewExercise({ ...newExercise, reps: e.target.value })}
                />
              </div>
              <TextField
                label="Notes"
                fullWidth
                multiline
                rows={2}
                value={newExercise.notes}
                onChange={(e) => setNewExercise({ ...newExercise, notes: e.target.value })}
              />
            </div>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowAddDialog(false)}>Cancel</Button>
            <Button onClick={handleAddExerciseSubmit} variant="contained" color="primary">
              Add Exercise
            </Button>
          </DialogActions>
        </Dialog>

        {/* --- CONFIRM REPLACE DIALOG --- */}
        <Dialog open={showConfirmDialog} onClose={() => setShowConfirmDialog(false)}>
          <DialogTitle>Active Plan Exists</DialogTitle>
          <DialogContent>
            <DialogContentText>
              You already have an active plan (Manual or AI). Do you want to deactivate it and replace it with this new manual plan?
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowConfirmDialog(false)} color="primary">Cancel</Button>
            <Button
              onClick={() => {
                if (pendingPayload) executeCreate(pendingPayload, true);
              }}
              color="error"
              variant="contained"
              disabled={loading}
            >
              {loading ? 'Replacing...' : 'Yes, Replace Plan'}
            </Button>
          </DialogActions>
        </Dialog>

      </Box>
    </Layout>
  );
}