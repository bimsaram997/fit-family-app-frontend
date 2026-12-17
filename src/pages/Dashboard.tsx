// src/pages/Dashboard.tsx
import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Typography, Paper, Box, Button, Divider, Chip, List, ListItem, ListItemText, Alert
} from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import EventNoteIcon from '@mui/icons-material/EventNote';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import Layout from '../components/Layout';
import MiniWeightChart from '../components/MiniWeightChart';
import { User, AiPlan, ManualPlan } from '../types';
import { authService } from '../api/auth';
import { getAiStatus, updateAiPlan } from '../api/ai'; 
import { getManualPlans, updateManualPlan } from '../api/manualPlan';
import { getWeightHistory, WeightLog } from '../api/weight';

type ActivePlan = AiPlan | ManualPlan;

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [activePlan, setActivePlan] = useState<ActivePlan | null>(null);
  const [loadingPlan, setLoadingPlan] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [weightHistory, setWeightHistory] = useState<WeightLog[]>([]);

  const navigate = useNavigate();

  const loadPlan = async () => {
    setLoadingPlan(true);
    try {
      const aiData = await getAiStatus();
      if (!aiData.needsNewPlan && aiData.plan) {
        setActivePlan(aiData.plan);
      } else {
        const manualPlans = await getManualPlans();
        if (manualPlans.length > 0) {
          setActivePlan(manualPlans[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load plan', err);
    } finally {
      setLoadingPlan(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');

    if (!token) {
      navigate('/login');
      return;
    }

    if (savedUser) {
      setUser(JSON.parse(savedUser));
      loadPlan();

      const fetchWeights = async () => {
        try {
          const data = await getWeightHistory();
          setWeightHistory(data.slice(-7)); 
        } catch (err) {
          console.error("Failed to load weights", err);
        }
      };
      fetchWeights();
    }
  }, [navigate]);

  const handleLogout = () => {
    authService.logout();
    navigate('/login');
  };

  if (!user) return <div className="p-8 text-center">Loading...</div>;

  const isAiPlan = (plan: ActivePlan): plan is AiPlan => 'workoutData' in plan;

  const getNextWorkout = () => {
    if (!activePlan) return null;
    if (isAiPlan(activePlan)) return activePlan.workoutData?.exercises?.[0] ?? null;
    return activePlan.exercises?.exercises?.[0] ?? null;
  };

  const checkPlanExpiry = () => {
    if (!activePlan || !activePlan.nextAnalysisDate) return { isExpiring: false, daysLeft: 0, dateStr: '' };
    const nextDate = new Date(activePlan.nextAnalysisDate);
    const today = new Date();
    const diffTime = nextDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return {
      isExpiring: diffDays <= 7,
      daysLeft: diffDays,
      dateStr: nextDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    };
  };

  const handleQuickExtend = async () => {
    if (!activePlan) return;
    const weeksToAdd = window.prompt("How many weeks do you want to extend this plan by?", "2");
    if (!weeksToAdd || isNaN(Number(weeksToAdd))) return;

    setUpdating(true);
    try {
      const currentDate = new Date(activePlan.nextAnalysisDate || new Date());
      currentDate.setDate(currentDate.getDate() + (Number(weeksToAdd) * 7));
      const newDateStr = currentDate.toISOString().split('T')[0];

      if (isAiPlan(activePlan)) {
        await updateAiPlan(activePlan.id, {
          name: activePlan.name,
          durationWeeks: activePlan.durationWeeks + Number(weeksToAdd),
          nextAnalysisDate: newDateStr,
          workoutData: activePlan.workoutData
        });
      } else {
        await updateManualPlan(activePlan.id, {
          name: activePlan.name,
          durationWeeks: (activePlan.durationWeeks || 0) + Number(weeksToAdd),
          nextAnalysisDate: newDateStr,
          workoutData: activePlan.exercises
        });
      }
      await loadPlan(); 
    } catch (err) {
      console.error("Failed to extend plan", err);
      alert("Failed to extend plan.");
    } finally {
      setUpdating(false);
    }
  };
  
  const formatActivityLevel = (level: string) => {
    return level
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const nextWorkout = getNextWorkout();
  const expiryInfo = checkPlanExpiry();

  // Use the latest weight from history, or fallback to user profile
  const latestWeight = weightHistory.length > 0 
    ? weightHistory[weightHistory.length - 1].weightKg 
    : user.weightKg;

  return (
    <Layout>
      {/* Header */}
         {/* Header */}
      <Box className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <Typography variant="h4" className="font-bold text-gray-800">
            Welcome back, {user.name}!
          </Typography>
          <Box className="flex items-center gap-2 mt-1">
            <Typography variant="body2" color="text.secondary">
              Activity Level:
            </Typography>
            <Chip 
              label={formatActivityLevel(user.activityLevel)} 
              size="small" 
              color="primary" 
              variant="outlined" 
              className="font-medium"
            />
          </Box>
        </div>
        <Button variant="outlined" color="error" onClick={handleLogout}>
          Logout
        </Button>
      </Box>

      {/* EXPIRY WARNING ALERT */}
      {activePlan && expiryInfo.isExpiring && (
        <Alert severity="warning" className="mb-6">
          <Typography variant="subtitle1" className="font-bold mb-2">
            Your plan is due for analysis in {expiryInfo.daysLeft} days ({expiryInfo.dateStr}).
          </Typography>
          <Typography variant="body2" className="mb-4">What would you like to do next?</Typography>
          <Box className="flex flex-wrap gap-3">
            <Button variant="contained" color="inherit" size="small" onClick={handleQuickExtend} disabled={updating}>
              {updating ? 'Updating...' : 'Extend Current Plan'}
            </Button>
            <Button variant="outlined" color="inherit" size="small" component={Link} to="/ai-trainer">
              Start New AI Plan
            </Button>
            <Button variant="outlined" color="inherit" size="small" component={Link} to="/manual-plans?new=true">
              Start New Manual Plan
            </Button>
          </Box>
        </Alert>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        
        {/* Card 1: Calories */}
        <Paper elevation={2} className="p-6 border-t-4 border-blue-500">
          <Typography variant="h6" color="text.secondary">Daily Calories</Typography>
          <Typography variant="h3" className="font-bold mt-2">
            {user.dailyCalorieTarget}
          </Typography>
          <Typography variant="body2" color="text.secondary">kcal / day</Typography>
        </Paper>

        {/* Card 2: Current Weight + Mini Chart */}
        <Paper elevation={2} className="p-6 border-t-4 border-green-500 relative overflow-hidden flex flex-col justify-between">
          <div>
            <Box className="flex justify-between items-start">
              <div>
                <Typography variant="h6" color="text.secondary">Current Weight</Typography>
                <Typography variant="h3" className="font-bold mt-2">
                  {latestWeight} <span className="text-xl">kg</span>
                </Typography>
              </div>
              <Chip 
                icon={<TrendingDownIcon />} 
                label={`Goal: ${user.goalWeightKg} kg`} 
                size="small" 
                variant="outlined" 
                color="success" 
              />
            </Box>
          </div>
          
          <div className="h-24 w-full mt-4 -mb-2">
            <MiniWeightChart data={weightHistory} />
          </div>
        </Paper>
      </div>

      {/* Active Plan Section */}
      <Typography variant="h5" className="mb-4 font-bold">Your Active Plan</Typography>

      {loadingPlan ? (
        <Typography>Loading plan...</Typography>
      ) : activePlan ? (
        <Paper elevation={3} className="p-6">
          <Box className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 gap-2">
            <div>
              <Typography variant="h6" color="primary">{activePlan.name}</Typography>
              <Box className="flex flex-col md:flex-row gap-2 md:gap-4 mt-1">
                {isAiPlan(activePlan) ? (
                  <Typography variant="body2" color="text.secondary">
                    Duration: {activePlan.durationWeeks} Weeks
                  </Typography>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    Schedule: {activePlan.exercises?.schedule ?? 'Custom Manual Split'}
                  </Typography>
                )}

                {expiryInfo.dateStr && (
                  <Typography variant="body2" color="text.secondary" className="flex items-center gap-1">
                    <EventNoteIcon fontSize="small" /> 
                    Analysis Date: <strong>{expiryInfo.dateStr}</strong>
                  </Typography>
                )}
              </Box>
            </div>
            <Chip label={isAiPlan(activePlan) ? 'Active AI Plan' : 'Active Manual Plan'} color="success" size="small" />
          </Box>

          <Divider className="mb-4" />

          <Typography variant="subtitle1" className="font-bold mb-2">Up Next:</Typography>

          {nextWorkout ? (
            <List>
              <ListItem>
                <ListItemText
                  primary={<strong>{nextWorkout.day}</strong>}
                  secondary={`${nextWorkout.exerciseName} - ${nextWorkout.sets} sets x ${nextWorkout.reps} reps`}
                />
              </ListItem>
            </List>
          ) : (
            <Typography>No exercises in this plan yet.</Typography>
          )}

          <Box className="flex flex-wrap justify-end gap-3 mt-4">
            <Button component={Link} to={isAiPlan(activePlan) ? '/manual-plans' : '/ai-trainer'} variant="outlined" color={isAiPlan(activePlan) ? 'primary' : 'secondary'} startIcon={isAiPlan(activePlan) ? <FitnessCenterIcon /> : <AutoAwesomeIcon />}>
              {isAiPlan(activePlan) ? 'Switch to Manual Plan' : 'Switch to AI Plan'}
            </Button>
            <Button component={Link} to={isAiPlan(activePlan) ? '/ai-trainer' : '/manual-plans'} variant="contained" color="secondary">
              View & Edit Full Plan
            </Button>
          </Box>
        </Paper>
      ) : (
        <Paper elevation={3} className="p-6 text-center">
          <Typography variant="h6" color="text.secondary" gutterBottom>You don't have an active plan yet.</Typography>
          <Box className="flex justify-center gap-4 mt-4">
            <Button component={Link} to="/ai-trainer" variant="contained" color="secondary" startIcon={<AutoAwesomeIcon />}>
              Generate AI Plan
            </Button>
            <Button component={Link} to="/manual-plans" variant="outlined" color="primary" startIcon={<FitnessCenterIcon />}>
              Create Manual Plan
            </Button>
          </Box>
        </Paper>
      )}
    </Layout>
  );
}