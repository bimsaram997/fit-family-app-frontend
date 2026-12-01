import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Register from './pages/Register';
import AiTrainer from './pages/AiTrainer';


function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" />} />
      <Route path="/login" element={<Login />} />
       <Route path="/register" element={<Register />} /> {/* Add the route */}
     <Route path="/dashboard" element={<Dashboard />} />
     <Route path = "/ai-trainer" element={<AiTrainer />} />
    </Routes>
  );
}

export default App;