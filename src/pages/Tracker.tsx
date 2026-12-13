// src/pages/Tracker.tsx
import { useState, useEffect } from 'react';
import { 
  Typography, Paper, Box, Button, TextField, 
  CircularProgress, Alert, List, ListItem, ListItemText,
  Select, MenuItem, InputLabel, FormControl, LinearProgress, Chip
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import Layout from '../components/Layout';
import { AiPlan, ManualPlan } from '../types';
import { getAiStatus } from '../api/ai';
import { getManualPlans } from '../api/manualPlan';
import { 
  saveWorkoutLog, 
  checkWeekLog, 
  checkOverallWeekProgress, 
  resetRound,
  getStartedDays
} from '../api/logs';

type ActivePlan = AiPlan | ManualPlan;

interface TrackerExercise {
  id: number;
  day: string;
  exerciseName: string;
  sets: number;
  reps: string;
  notes: string;
}

export default function Tracker() {
  const [activePlan, setActivePlan] = useState<ActivePlan | null>(null);
  const [groupedExercises, setGroupedExercises] = useState<Record<string, TrackerExercise[]>>({});
  const [availableDays, setAvailableDays] = useState<string[]>([]);
  const [selectedDay, setSelectedDay] = useState<string>('');
  
  const [loading, setLoading] = useState(true);
  const [loggingIndex, setLoggingIndex] = useState<number | null>(null);
  const [weightInput, setWeightInput] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  
  const [alreadyPlayedThisWeek, setAlreadyPlayedThisWeek] = useState(false);
  const [playedDate, setPlayedDate] = useState<string | null>(null);

  const [loggedIds, setLoggedIds] = useState<number[]>([]);
  const [previousLogs, setPreviousLogs] = useState<any[]>([]);
  const [weekProgress, setWeekProgress] = useState({ daysCompleted: 0, totalDaysRequired: 0, isFullRoundCompleted: false ,  completedDayNames: [] as string[] });
  
  // State for partially completed days
  const [startedDays, setStartedDays] = useState<string[]>([]);

  const refreshProgress = async (grouped: Record<string, TrackerExercise[]>) => {
    const structure: Record<string, number[]> = {};
    Object.keys(grouped).forEach(day => {
      structure[day] = grouped[day].map(ex => ex.id);
    });
    const progress = await checkOverallWeekProgress(structure);
    setWeekProgress(progress);
  };

  useEffect(() => {
    const fetchPlan = async () => {
      try {
        let rawExercises: any[] = [];
        
        const aiData = await getAiStatus();
        if (!aiData.needsNewPlan && aiData.plan) {
          setActivePlan(aiData.plan);
          rawExercises = aiData.plan.workoutData.exercises;
        } else {
          const manualPlans = await getManualPlans();
          if (manualPlans.length > 0) {
            setActivePlan(manualPlans[0]);
            rawExercises = manualPlans[0].exercises.exercises;
          }
        }

        const exercises: TrackerExercise[] = rawExercises.map((ex, index) => ({
          ...ex,
          id: ex.id || index 
        }));

        const grouped = exercises.reduce((acc, ex) => {
          if (!acc[ex.day]) acc[ex.day] = [];
          acc[ex.day].push(ex);
          return acc;
        }, {} as Record<string, TrackerExercise[]>);

        setGroupedExercises(grouped);
        const days = Object.keys(grouped);
        setAvailableDays(days);
        if (days.length > 0) setSelectedDay(days[0]);

        await refreshProgress(grouped);

      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchPlan();
  }, []);

  useEffect(() => {
    setSuccessMsg(''); 
    setErrorMsg('');
    setLoggingIndex(null);
    setWeightInput('');

    const checkStatus = async () => {
      if (!selectedDay || !groupedExercises[selectedDay]) return;
      const exerciseIds = groupedExercises[selectedDay].map(ex => ex.id);
      
      try {
        const { completedThisWeek, completedDate, loggedExerciseIds, logs } = await checkWeekLog(selectedDay, exerciseIds);
        
        setLoggedIds(Array.isArray(loggedExerciseIds) ? loggedExerciseIds : []);
        setPreviousLogs(Array.isArray(logs) ? logs : []);
        
        if (weekProgress.isFullRoundCompleted) {
          setAlreadyPlayedThisWeek(false);
          setPlayedDate(null);
        } else {
          setAlreadyPlayedThisWeek(completedThisWeek);
          setPlayedDate(completedDate);
        }

        // Fetch the started days here
        const days = await getStartedDays();
        setStartedDays(days);

      } catch (err) {
        console.error(err);
      }
    };
    checkStatus();
  }, [selectedDay, groupedExercises, weekProgress.isFullRoundCompleted]);

  const handleLogExercise = async (ex: TrackerExercise, index: number) => {
    if (!activePlan) return;

    const parsedWeight = Number(weightInput);
    if (weightInput === '' || isNaN(parsedWeight) || parsedWeight <= 0) {
      setErrorMsg("Weight must be a positive number greater than 0.");
      return;
    }

    setErrorMsg('');
    
    try {
      await saveWorkoutLog({
        planName: selectedDay, 
        exerciseId: ex.id,
        exerciseName: ex.exerciseName,
        sets: ex.sets,
        reps: ex.reps,
        weightKg: parsedWeight
      });
      
      setSuccessMsg(`Logged: ${ex.exerciseName}!`);
      setLoggingIndex(null);

      setLoggedIds((prev) => {
        const safePrev = Array.isArray(prev) ? prev : [];
        if (!safePrev.includes(ex.id)) return [...safePrev, ex.id];
        return safePrev;
      });

      setPreviousLogs((prev) => {
        const safePrev = Array.isArray(prev) ? prev : [];
        const existingIndex = safePrev.findIndex(log => log.exerciseId === ex.id);
        const newLog = { exerciseId: ex.id, weightKg: parsedWeight, sets: ex.sets, reps: ex.reps };

        if (existingIndex >= 0) {
          const newArray = [...safePrev];
          newArray[existingIndex] = newLog;
          return newArray;
        } else {
          return [...safePrev, newLog];
        }
      });

      setWeightInput('');
      await refreshProgress(groupedExercises);
      
      const exerciseIds = groupedExercises[selectedDay].map(e => e.id);
      const { completedThisWeek, completedDate } = await checkWeekLog(selectedDay, exerciseIds);
      
      setAlreadyPlayedThisWeek(completedThisWeek);
      setPlayedDate(completedDate);

      // Refresh started days to show the "In Progress" tag immediately
      const days = await getStartedDays();
      setStartedDays(days);
      
    } catch (err: any) {
      console.error("Failed to log", err);
      if (err.response?.data?.error) {
        setErrorMsg(err.response.data.error);
      } else {
        setErrorMsg("Failed to save log. Please try again.");
      }
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  };

  const handleStartNewRound = async () => {
    try {
      await resetRound();
      setWeekProgress({ ...weekProgress, daysCompleted: 0, isFullRoundCompleted: false });
      setAlreadyPlayedThisWeek(false);
      setPlayedDate(null);
      setLoggedIds([]); 
      setPreviousLogs([]);
      setStartedDays([]); // Clear started days for new round
      setSelectedDay(availableDays[0]); 
      setSuccessMsg("New round started! Let's get to work.");
    } catch (err) {
      console.error("Failed to reset round", err);
    }
  };

  if (loading) return <Layout><CircularProgress /></Layout>;
  if (!activePlan) return <Layout><Typography>No active plan found. Create one first.</Typography></Layout>;

  return (
    <Layout>
      <Box  className="w-full px-4 md:px-8 py-6 pb-24">
        
        {/* Progress Header */}
        <Paper className={`p-6 mb-6 border ${weekProgress.isFullRoundCompleted ? 'bg-green-50 border-green-300' : 'bg-blue-50 border-blue-200'}`}>
          <Box className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2 mb-2">
            <Typography variant="h5" color={weekProgress.isFullRoundCompleted ? "success.main" : "primary"}>
              Current Round Progress
            </Typography>
            <Chip 
              label={weekProgress.isFullRoundCompleted ? "Round Complete! 🎉" : "In Progress"} 
              color={weekProgress.isFullRoundCompleted ? "success" : "default"} 
            />
          </Box>
          <Typography variant="body1" className="mb-4">
            You have fully completed <strong>{weekProgress.daysCompleted}</strong> out of <strong>{weekProgress.totalDaysRequired}</strong> days in your plan this week.
          </Typography>
          <LinearProgress 
            variant="determinate" 
            value={weekProgress.totalDaysRequired > 0 ? (weekProgress.daysCompleted / weekProgress.totalDaysRequired) * 100 : 0} 
            style={{ height: 10, borderRadius: 5 }}
            color={weekProgress.isFullRoundCompleted ? "success" : "primary"}
          />
          
          {weekProgress.isFullRoundCompleted && (
            <Box className="flex justify-end mt-4">
              <Button variant="contained" color="success" startIcon={<RestartAltIcon />} onClick={handleStartNewRound}>
                Start New Round
              </Button>
            </Box>
          )}
        </Paper>

        <Typography variant="h4" color="primary" gutterBottom>Workout Tracker</Typography>
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <Typography variant="h6" className="break-words w-full md:w-auto">{activePlan.name}</Typography>
          
          <FormControl className="w-full md:w-64">
            <InputLabel>Select Workout Day</InputLabel>
            <Select
              value={selectedDay}
              label="Select Workout Day"
              onChange={(e) => setSelectedDay(e.target.value)}
            >
                       {availableDays.map((day) => {
                // Check if this day is started
                const isStarted = startedDays.includes(day);
                // Check if this day is fully completed
                const isFullyCompleted = weekProgress.completedDayNames.includes(day);
                
                const isCurrent = selectedDay === day; 
                
                // Only show the chip if it's started, NOT fully completed, NOT current, and the round isn't complete
                const showChip = isStarted && !isFullyCompleted && !isCurrent && !weekProgress.isFullRoundCompleted;

                return (
                  <MenuItem key={day} value={day} className="whitespace-normal break-words flex justify-between">
                    <span>{day}</span>
                    {showChip && (
                      <Chip 
                        label="⏳ Started" 
                        size="small" 
                        color="warning" 
                        className="ml-2 h-6 text-xs" 
                      />
                    )}
                  </MenuItem>
                );
              })}
            </Select>
          </FormControl>
        </div>

        {successMsg && <Alert severity="success" className="mb-4">{successMsg}</Alert>}
        {errorMsg && <Alert severity="error" className="mb-4">{errorMsg}</Alert>}

        {alreadyPlayedThisWeek && playedDate && (
          <Alert severity="warning" className="mb-4" sx={{ wordBreak: 'break-word' }}>
            You have fully completed <strong>{selectedDay}</strong> this week on <strong>{formatDate(playedDate)}</strong>. 
            Rest is just as important as training!
          </Alert>
        )}

        <Paper className="p-0 md:p-4">
          <List>
            {groupedExercises[selectedDay]?.map((ex, index) => {
              const safeLoggedIds = Array.isArray(loggedIds) ? loggedIds : [];
              const isLogged = safeLoggedIds.includes(ex.id);

              return (
              <div key={ex.id}>
                <ListItem className="flex flex-col md:flex-row justify-between border-b border-gray-100 py-4 px-4 md:px-0 items-start md:items-center gap-2">
                  <ListItemText 
                    primary={<strong className="break-words">{ex.exerciseName}</strong>}
                    secondary={`${ex.sets} sets x ${ex.reps} reps`}
                    className="m-0 w-full md:w-auto"
                  />
                  
                  {loggingIndex === index ? (
                    <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto mt-2 md:mt-0">
                      <TextField 
                        label="Weight (kg)" 
                        type="number" 
                        size="small" 
                        value={weightInput}
                        onChange={(e) => setWeightInput(e.target.value)}
                        className="w-full sm:w-32"
                        sx={{ min: "0.1", step: "0.1" }}
                        error={weightInput !== '' && Number(weightInput) <= 0} 
                        helperText={weightInput !== '' && Number(weightInput) <= 0 ? "Must be > 0" : ""} 
                      />
                      <div className="flex gap-2 w-full sm:w-auto">
                        <Button 
                          variant="contained" 
                          color="success" 
                          onClick={() => handleLogExercise(ex, index)} 
                          fullWidth
                          disabled={weightInput === '' || Number(weightInput) <= 0}
                        >
                          Save
                        </Button>
                        <Button variant="text" color="inherit" onClick={() => setLoggingIndex(null)} fullWidth>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button 
                      startIcon={isLogged ? <CheckCircleIcon /> : <RadioButtonUncheckedIcon />} 
                      variant={isLogged ? "contained" : "outlined"} 
                      color={isLogged ? "success" : "primary"}
                      onClick={() => {
                        if (isLogged) {
                          const oldLog = previousLogs.find(log => log.exerciseId === ex.id);
                          setWeightInput(oldLog && oldLog.weightKg ? String(oldLog.weightKg) : '');
                        } else {
                          setWeightInput('');
                        }
                        setLoggingIndex(index);
                      }}
                      className="mt-2 md:mt-0 w-full md:w-auto"
                    >
                      {isLogged ? "Update Log" : "Log Set"}
                    </Button>
                  )}
                </ListItem>
              </div>
            )})}
          </List>
        </Paper>
      </Box>
    </Layout>
  );
}