// src/pages/History.tsx
import { useState, useEffect } from 'react';
import { 
  Typography, Paper, Box, CircularProgress, 
  Accordion, AccordionSummary, AccordionDetails, 
  Chip, Alert, Divider
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import Layout from '../components/Layout';
import { getRoundHistory } from '../api/logs';

export default function History() {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const data = await getRoundHistory();
        setHistory(data);
      } catch (err) {
        console.error(err);
        setError('Failed to load workout history.');
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const formatRoundDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', { 
      year: 'numeric', month: 'short', day: 'numeric' 
    });
  };

  const formatLogDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', { 
      month: 'short', day: 'numeric' 
    });
  };

  if (loading) {
    return <Layout><Box className="flex justify-center py-20"><CircularProgress /></Box></Layout>;
  }

  return (
    <Layout>
      <Box  className="w-full px-4 md:px-8 py-6 pb-24">
        <Typography variant="h4" color="primary" gutterBottom>Workout History</Typography>
        <Typography variant="body1" color="text.secondary" className="mb-6">
          Look back at all your past workout rounds and the weights you lifted.
        </Typography>

        {error && <Alert severity="error" className="mb-4">{error}</Alert>}

        {history.length === 0 && !error ? (
          <Paper className="p-8 text-center bg-gray-50 border-2 border-dashed border-gray-300">
            <Typography variant="h6" color="text.secondary">No past rounds found.</Typography>
            <Typography color="text.secondary">Complete a round in the Tracker to see your history here.</Typography>
          </Paper>
        ) : (
          history.map((round) => (
            <Accordion key={round.id} className="mb-4 shadow-sm">
              <AccordionSummary expandIcon={<ExpandMoreIcon />} className="bg-blue-50">
                <Box className="flex flex-col md:flex-row justify-between w-full md:items-center gap-2 pr-4">
                  <Typography variant="h6" className="font-bold text-blue-800">
                    Round: {formatRoundDate(round.startDate)}
                  </Typography>
                  <Chip 
                    label={`${round.logs.length} Exercises`} 
                    size="small" 
                    color="primary" 
                    className="self-start md:self-auto"
                  />
                </Box>
              </AccordionSummary>
              
              <AccordionDetails className="bg-white p-0">
                {round.logs.map((log: any, index: number) => (
                  <div key={log.id}>
                    {/* Using CSS Grid for perfect alignment */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 p-4 items-center hover:bg-gray-50 transition-colors">
                      
                      {/* Exercise Name & Day (Left Side) */}
                      <div className="md:col-span-6">
                        <Typography variant="subtitle1" className="font-bold text-gray-800 break-words">
                          {log.exerciseName}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" className="break-words">
                          {log.planName} • {formatLogDate(log.date)}
                        </Typography>
                      </div>

                      {/* Sets & Reps (Middle) */}
                      <div className="md:col-span-3 mt-2 md:mt-0 bg-gray-100 md:bg-transparent p-2 md:p-0 rounded md:rounded-none">
                        <Typography variant="body2" color="text.secondary" className="font-medium">
                          {log.sets} Sets x {log.reps} Reps
                        </Typography>
                      </div>

                      {/* Weight (Right Side) */}
                      <div className="md:col-span-3 text-left md:text-right mt-1 md:mt-0">
                        <Typography variant="h6" className="font-bold text-blue-600">
                          {log.weightKg ? `${log.weightKg} kg` : 'Bodyweight'}
                        </Typography>
                      </div>

                    </div>
                    {index < round.logs.length - 1 && <Divider />}
                  </div>
                ))}
              </AccordionDetails>
            </Accordion>
          ))
        )}
      </Box>
    </Layout>
  );
}