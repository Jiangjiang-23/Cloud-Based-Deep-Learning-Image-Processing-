import { useState, useEffect } from 'react';
import { Navigate, Routes, Route, BrowserRouter } from "react-router-dom";
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { CssBaseline, Box } from '@mui/material';
import Register from "./pages/Register.jsx";
import Login from "./pages/Login.jsx";
import Dashboard from './pages/Dashboard.jsx';
import TrainAndInfer from './pages/TrainAndInfer.jsx';
import TrainPreview from './pages/TrainPreview.jsx';
import InferParameter from './pages/InferParameter.jsx';
import History from './pages/History.jsx';
import StartTask from './pages/StartTask.jsx';
import Profile from './pages/Profile.jsx'; 
import Preview from './pages/Preview.jsx';
import Preprocess from './pages/Preprocess.jsx';
import Output from './pages/Ouput.jsx';
import ForgetPassword from './pages/ForgetPassword.jsx';
import AdminPanel from "./pages/Admin.jsx";
import TrainingOptions from './pages/TrainingOptions.jsx'
import AdvancedTrainingOptions from './pages/AdvancedTrainingOptions.jsx'
import TrainingStage1 from './pages/TrainingStage1.jsx';
import TrainingStage2 from './pages/TrainingStage2.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';

// Create a modern theme
const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1976d2',
      light: '#42a5f5',
      dark: '#1565c0',
    },
    secondary: {
      main: '#dc004e',
      light: '#ff5983',
      dark: '#9a0036',
    },
    background: {
      default: '#f5f5f5',
      paper: '#ffffff',
    },
    text: {
      primary: '#2c3e50',
      secondary: '#7f8c8d',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h4: {
      fontWeight: 600,
      color: '#2c3e50',
    },
    h5: {
      fontWeight: 500,
      color: '#34495e',
    },
    h6: {
      fontWeight: 500,
      color: '#34495e',
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 8,
          fontWeight: 500,
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          '&:hover': {
            boxShadow: '0 4px 8px rgba(0,0,0,0.15)',
          },
        },
        contained: {
          '&:hover': {
            transform: 'translateY(-1px)',
            transition: 'transform 0.2s ease-in-out',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0 4px 6px rgba(0,0,0,0.07)',
          borderRadius: 12,
          '&:hover': {
            boxShadow: '0 8px 15px rgba(0,0,0,0.1)',
            transition: 'box-shadow 0.3s ease-in-out',
          },
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 8,
          },
        },
      },
    },
  },
});

function App() {
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    if (savedToken !== null) {
      setToken(savedToken);
      console.log('Token found:', savedToken);
    } else {
      console.log('No token found');
    }
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box 
          display="flex" 
          justifyContent="center" 
          alignItems="center" 
          minHeight="100vh"
          bgcolor="background.default"
        >
          <div>Loading...</div>
        </Box>
      </ThemeProvider>
    );
  }

  return (
    <ErrorBoundary>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box sx={{ bgcolor: 'background.default', minHeight: '100vh' }}>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Navigate to="/register" replace />} />
              <Route path="/dashboard" element={<Dashboard token={token} setToken={setToken} />} /> 
              <Route path="/register" element={<Register token={token} setTokenFn={setToken} />} />
              <Route path="/login" element={<Login token={token} setTokenFn={setToken} />} />
              <Route path="/TrainAndInfer" element={<TrainAndInfer />} />
              <Route path="/TrainPreview" element={<TrainPreview />} /> 
              <Route path="/InferParameter" element={<InferParameter />} />
              <Route path="/history" element={<History />} />
              <Route path="/start" element={<StartTask />} />
              <Route path="/profile" element={<Profile token={token} setToken={setToken} />} />
              <Route path="/preview" element={<Preview token={token} setToken={setToken} />} />
              <Route path="/preprocess" element={<Preprocess token={token} setToken={setToken} />} />
              <Route path="/output" element={<Output token={token} setToken={setToken} />} />
              <Route path="/ForgetPassword" element={<ForgetPassword />} />
              <Route path="/admin" element={<AdminPanel />} />
              <Route path='/TrainingOptions' element={<TrainingOptions setToken={setToken} />} />
              <Route path='/AdvancedTrainingOptions' element={<AdvancedTrainingOptions setToken={setToken} />} />
              <Route path='/TrainingStage1' element={<TrainingStage1 setToken={setToken} />} />
              <Route path='/TrainingStage2' element={<TrainingStage2 setToken={setToken} />} />
            </Routes>
          </BrowserRouter>
        </Box>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;

