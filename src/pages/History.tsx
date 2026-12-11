// src/pages/History.tsx
import { useState, useEffect } from 'react';
import { 
  Typography, Paper, Box, CircularProgress, 
  Accordion, AccordionSummary, AccordionDetails, List, ListItem, ListItemText
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import Layout from '../components/Layout';
import { getRoundHistory } from '../api/logs';

export default function History() {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const data = await getRoundHistory();
        setHistory(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  if (loading) return <Layout><CircularProgress /></Layout>;

  return (
    <Layout>
      <Box className="max-w-4xl mx-auto py-6">
        <Typography variant="h4" color="primary" gutterBottom>Workout History</Typography>
        
        {history.length === 0 ? (
          <Paper className="p-6 text-center">
            <Typography>No past rounds found. Complete a round to see your history!</Typography>
          </Paper>
        ) : (
          history.map((round) => (
            <Accordion key={round.id} className="mb-4">
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="h6">
                  Round started: {new Date(round.startDate).toLocaleDateString()}
                </Typography>
              </AccordionSummary>
              <AccordionDetails>
                <List>
                  {round.logs.map((log: any) => (
                    <ListItem key={log.id} divider>
                      <ListItemText
                        primary={`${log.planName} - ${log.exerciseName}`}
                        secondary={`${log.sets} sets x ${log.reps} reps | Weight: ${log.weightKg ? log.weightKg + ' kg' : 'Bodyweight'}`}
                      />
                    </ListItem>
                  ))}
                </List>
              </AccordionDetails>
            </Accordion>
          ))
        )}
      </Box>
    </Layout>
  );
}