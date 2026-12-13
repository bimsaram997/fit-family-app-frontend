// src/components/Layout.tsx
import { useState, ReactNode } from 'react';
import { 
  AppBar, Toolbar, Typography, Button, Box, Container, 
  IconButton, Drawer, List, ListItem, 
  ListItemButton, ListItemText, Divider
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { authService } from '../api/auth';

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleLogout = () => {
    authService.logout();
    navigate('/login');
  };

  const navLinks = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'AI Trainer', path: '/ai-trainer' },
    { label: 'My Plans', path: '/manual-plans' },
    { label: 'Tracker', path: '/tracker' },
    { label: 'History', path: '/history' },
    { label: 'Weight', path: '/weight' },
  ];

  // The menu content that will be inside the side drawer
  const drawer = (
    <Box sx={{ textAlign: 'center' }}>
      {/* Clickable Logo inside the drawer */}
      <Typography 
        variant="h6" 
        component={Link} 
        to="/dashboard"
        onClick={handleDrawerToggle}
        sx={{ 
          display: 'block', 
          py: 2, 
          color: 'primary.main', 
          fontWeight: 'bold',
          textDecoration: 'none'
        }}
      >
        Fit Family
      </Typography>
      <Divider />
      <List>
        {navLinks.map((link) => (
          <ListItem key={link.label} disablePadding>
            <ListItemButton 
              component={Link} 
              to={link.path}
              onClick={handleDrawerToggle}
              selected={location.pathname === link.path}
              sx={{
                '&.Mui-selected': {
                  backgroundColor: '#e3f2fd',
                  color: '#1976d2',
                  fontWeight: 'bold',
                  borderRight: '4px solid #1976d2'
                }
              }}
            >
              <ListItemText primary={link.label} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Box>
  );

  return (
    <Box className="min-h-screen bg-gray-100 flex flex-col">
      {/* Top Navigation Bar */}
      <AppBar position="static" className="bg-blue-600 shadow-md">
        <Toolbar>
          {/* Hamburger Menu Icon */}
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2 }}
          >
            <MenuIcon />
          </IconButton>
          
          {/* Clickable Logo in the Top Bar */}
          <Typography 
            variant="h6" 
            component={Link} 
            to="/dashboard"
            sx={{ 
              flexGrow: 1, 
              fontWeight: 'bold', 
              color: 'white', 
              textDecoration: 'none',
              '&:hover': { opacity: 0.8 }
            }}
          >
            Fit Family
          </Typography>

          {/* Logout Button */}
          <Button color="inherit" onClick={handleLogout} sx={{ color: '#ffcccc' }}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      {/* Side Drawer Navigation */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{ keepMounted: true }} 
        sx={{
          '& .MuiDrawer-paper': { boxSizing: 'border-box', width: 260 },
        }}
      >
        {drawer}
      </Drawer>

      {/* Main Content Area */}
      <Container maxWidth={false} className="py-6 flex-grow px-4 md:px-8">
        {children}
      </Container>
    </Box>
  );
}