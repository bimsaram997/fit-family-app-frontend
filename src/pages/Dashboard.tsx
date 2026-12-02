// src/pages/Dashboard.tsx
import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Typography, Paper, Box, Button, Divider, Chip, List, ListItem, ListItemText
} from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import Layout from '../components/Layout';
import { User, AiPlan, ManualPlan } from '../types';
import { authService } from '../api/auth';
import { getAiStatus } from '../api/ai';
import { getManualPlans } from '../api/manualPlan';

type ActivePlan = AiPlan | ManualPlan;

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [activePlan, setActivePlan] = useState<ActivePlan | null>(null);
  const [loadingPlan, setLoadingPlan] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');

    if (!token) {
      navigate('/login');
      return;
    }

    if (savedUser) {
      setUser(JSON.parse(savedUser));
      setLoadingPlan(true);
      setActivePlan(null);

      const fetchPlan = async () => {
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

      fetchPlan();
    }
  }, [navigate]);

  const handleLogout = () => {
    authService.logout();
    navigate('/login');
  };

  if (!user) return <div className="p-8 text-center">Loading...</div>;

  const isAiPlan = (plan: ActivePlan): plan is AiPlan => 'durationWeeks' in plan;

  const getNextWorkout = () => {
    if (!activePlan) return null;

    if (isAiPlan(activePlan)) {
      return activePlan.workoutData?.exercises?.[0] ?? null;
    }

    return activePlan.exercises?.exercises?.[0] ?? null;
  };

  const nextWorkout = getNextWorkout();

  return (
    <Layout>
      {/* Header */}
      <Box className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <Typography variant="h4">Welcome back, {user.name}!</Typography>
          <Typography variant="subtitle1" color="text.secondary">
            Activity Level: {user.activityLevel}
          </Typography>
        </div>
        <Button variant="outlined" color="error" onClick={handleLogout}>
          Logout
        </Button>
      </Box>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <Paper elevation={2} className="p-6 border-t-4 border-blue-500">
          <Typography variant="h6" color="text.secondary">Daily Calories</Typography>
          <Typography variant="h3" className="font-bold mt-2">
            {user.dailyCalorieTarget}
          </Typography>
          <Typography variant="body2" color="text.secondary">kcal / day</Typography>
        </Paper>

        <Paper elevation={2} className="p-6 border-t-4 border-green-500">
          <Typography variant="h6" color="text.secondary">Current Weight</Typography>
          <Typography variant="h3" className="font-bold mt-2">
            {user.weightKg} <span className="text-xl">kg</span>
          </Typography>
          <Typography variant="body2" color="text.secondary">Target: {user.goalWeightKg} kg</Typography>
        </Paper>
      </div>

      {/* Active Plan Section */}
      <Typography variant="h5" className="mb-4 font-bold">Your Active Plan</Typography>

      {loadingPlan ? (
        <Typography>Loading plan...</Typography>
      ) : activePlan ? (
        <Paper elevation={3} className="p-6">
          <Box className="flex justify-between items-center mb-4">
            <div>
              <Typography variant="h6" color="primary">{activePlan.name}</Typography>

              {isAiPlan(activePlan) ? (
                <Typography variant="body2" color="text.secondary">
                  Duration: {activePlan.durationWeeks} Weeks
                </Typography>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  Schedule: {activePlan.exercises?.schedule ?? 'Custom Manual Split'}
                </Typography>
              )}
            </div>
            <Chip
              label={isAiPlan(activePlan) ? 'Active AI Plan' : 'Active Manual Plan'}
              color="success"
              size="small"
            />
          </Box>

          <Divider className="mb-4" />

          <Typography variant="subtitle1" className="font-bold mb-2">
            Up Next:
          </Typography>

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
            <Button
              component={Link}
              to={isAiPlan(activePlan) ? '/manual-plans' : '/ai-trainer'}
              variant="outlined"
              color={isAiPlan(activePlan) ? 'primary' : 'secondary'}
              startIcon={isAiPlan(activePlan) ? <FitnessCenterIcon /> : <AutoAwesomeIcon />}
            >
              {isAiPlan(activePlan) ? 'Switch to Manual Plan' : 'Switch to AI Plan'}
            </Button>

            <Button
              component={Link}
              to={isAiPlan(activePlan) ? '/ai-trainer' : '/manual-plans'}
              variant="contained"
              color="secondary"
            >
              View & Edit Full Plan
            </Button>
          </Box>
        </Paper>
      ) : (
        <Paper elevation={3} className="p-6 text-center">
          <Typography variant="h6" color="text.secondary" gutterBottom>
            You don't have an active plan yet.
          </Typography>
          <Box className="flex justify-center gap-4 mt-4">
            <Button
              component={Link}
              to="/ai-trainer"
              variant="contained"
              color="secondary"
              startIcon={<AutoAwesomeIcon />}
            >
              Generate AI Plan
            </Button>
            <Button
              component={Link}
              to="/manual-plans"
              variant="outlined"
              color="primary"
              startIcon={<FitnessCenterIcon />}
            >
              Create Manual Plan
            </Button>
          </Box>
        </Paper>
      )}
    </Layout>
  );
}