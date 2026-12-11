import { ReactNode } from 'react';
import { AppBar, Toolbar, Typography, Button, Box, Container } from '@mui/material';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../api/auth';

interface LayoutProps {
  children: ReactNode;
  fullWidth?: boolean;
}

export default function Layout({ children, fullWidth = false }: LayoutProps) {
  const navigate = useNavigate();

  const handleLogout = () => {
    authService.logout();
    navigate('/login');
  };

  return (
    <Box className="min-h-screen bg-gray-100 flex flex-col">
      {/* Top Navigation Bar */}
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Fit Family
          </Typography>
          <Button color="inherit" component={Link} to="/tracker">Tracker</Button>
          <Button color="inherit" component={Link} to="/history">History</Button>
          <Button color="inherit" onClick={handleLogout}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      {/* Main Content Area */}
      {fullWidth ? (
        <Box className="w-full flex-grow">
          {children}
        </Box>
      ) : (
        <Container maxWidth="lg" className="py-8 flex-grow">
          {children}
        </Container>
      )}
    </Box>
  );
}