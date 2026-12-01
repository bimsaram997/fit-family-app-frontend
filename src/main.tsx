import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// @ts-ignore: Vite handles CSS imports at build time.
import './index.css'
import App from './App' // Note: No .tsx extension needed here
import { ThemeProvider, createTheme, CssBaseline } from "@mui/material";
import { BrowserRouter } from 'react-router-dom'; // NEW: Needed for routing

const theme = createTheme({
  palette: {
    primary: { main: "#1976d2" },
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter> {/* NEW: Wrap the app in Router */}
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <App />
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>
);