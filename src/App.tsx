import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Register from './pages/Register';
import AiTrainer from './pages/AiTrainer';
import ManualPlans from './pages/manualPlan';
import Tracker from './pages/Tracker';
import History from './pages/History';
import WeightTracker from './pages/WeightTracker';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" />} />
      <Route path="/login" element={<Login />} />
       <Route path="/register" element={<Register />} /> {/* Add the route */}
     <Route path="/dashboard" element={<Dashboard />} />
     <Route path = "/ai-trainer" element={<AiTrainer />} />
     <Route path="/manual-plans" element={<ManualPlans />} />
     <Route path="/tracker" element={<Tracker />} />
     <Route path="/history" element={<History />} />
     <Route path="/weight" element={<WeightTracker />} />
    </Routes>
  );
}

export default App;