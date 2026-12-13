// src/pages/WeightTracker.tsx
import { useState, useEffect } from 'react';
import { 
  Typography, Paper, Box, TextField, Button, 
  Alert, CircularProgress 
} from '@mui/material';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer 
} from 'recharts';
import Layout from '../components/Layout';
import { getWeightHistory, saveWeight, WeightLog } from '../api/weight';

export default function WeightTracker() {
  const [history, setHistory] = useState<WeightLog[]>([]);
  const [weightInput, setWeightInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const data = await getWeightHistory();
        setHistory(data);
      } catch (err) {
        setError('Failed to load history');
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const handleSave = async () => {
    const parsed = Number(weightInput);
    if (isNaN(parsed) || parsed <= 0) {
      setError('Weight must be a positive number');
      return;
    }

    setError('');
    setSuccess('');
    try {
      await saveWeight(parsed);
      setSuccess('Weight logged successfully!');
      setWeightInput('');
      
      // Refresh history
      const data = await getWeightHistory();
      setHistory(data);
    } catch (err) {
      setError('Failed to save weight');
    }
  };

  // Format data for the chart (format date to "MMM DD")
  const chartData = history.map(log => ({
    ...log,
    displayDate: new Date(log.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }));

  if (loading) return <Layout><CircularProgress /></Layout>;

  return (
    <Layout>
      <Box  className="w-full px-4 md:px-8 py-6 pb-24">
        <Typography variant="h4" color="primary" gutterBottom>Weight Tracker</Typography>
        
        {error && <Alert severity="error" className="mb-4">{error}</Alert>}
        {success && <Alert severity="success" className="mb-4">{success}</Alert>}

        <div className="flex flex-col md:flex-row gap-6">
          {/* Left Side: Input Form */}
          <Paper className="p-6 w-full md:w-1/3 h-fit">
            <Typography variant="h6" gutterBottom>Log Today's Weight</Typography>
            <div className="flex flex-col gap-4 mt-4">
              <TextField 
                label="Weight (kg)" 
                type="number" 
                fullWidth 
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                sx={{ step: "0.1", min: "1" }}
              />
              <Button variant="contained" color="primary" onClick={handleSave}>
                Save Weight
              </Button>
            </div>
          </Paper>

          {/* Right Side: The Chart */}
          <Paper className="p-6 w-full md:w-2/3">
            <Typography variant="h6" gutterBottom>Progress Chart</Typography>
            
            {history.length < 2 ? (
              <Box className="flex justify-center items-center h-64 text-center">
                <Typography color="text.secondary">
                  Log at least 2 weight entries to see your progress chart.
                </Typography>
              </Box>
            ) : (
              <Box className="w-full h-80 mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="displayDate" tick={{ fontSize: 12 }} />
                    <YAxis domain={['dataMin - 2', 'dataMax + 2']} tick={{ fontSize: 12 }} />
                    <Tooltip 
                      formatter={(value) => [`${value} kg`, 'Weight']}
                      labelStyle={{ color: '#1976d2' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="weightKg" 
                      stroke="#1976d2" 
                      strokeWidth={3} 
                      dot={{ r: 4, fill: '#1976d2' }} 
                      activeDot={{ r: 6 }} 
                    />
                  </LineChart>
                </ResponsiveContainer>
              </Box>
            )}
          </Paper>
        </div>
      </Box>
    </Layout>
  );
}