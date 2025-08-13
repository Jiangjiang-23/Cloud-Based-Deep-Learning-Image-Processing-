import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { 
  Box, 
  TextField, 
  Button, 
  Typography, 
  Alert,
  InputAdornment,
  IconButton
} from '@mui/material';
import { 
  Visibility, 
  VisibilityOff
} from '@mui/icons-material';

// Login component for user authentication
export default function Login({ setTokenFn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState({ email: '', password: '', login: '' });
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleLogin = () => {
    let hasError = false;
    setError({ email: '', password: '', login: '' });

    if (!email.trim()) {
      setError((prev) => ({ ...prev, email: 'Email is required' }));
      hasError = true;
    } else if (!validateEmail(email)) {
      setError((prev) => ({ ...prev, email: 'Enter a valid email' }));
      hasError = true;
    }

    if (!password.trim()) {
      setError((prev) => ({ ...prev, password: 'Password is required' }));
      hasError = true;
    }

    if (hasError) return;

    setIsLoading(true);
    axios
      .post('/api/login', { email, password })
      .then((response) => {
        const newToken = response.data.token;
        const isAdmin = response.data.user?.is_admin;

        if (newToken) {
          localStorage.setItem('token', newToken);
          setTokenFn(newToken);
          localStorage.setItem('is_admin', isAdmin);

          if (isAdmin) {
            navigate('/admin');
          } else {
            navigate('/dashboard');
          }
        } else {
          setError((prev) => ({ ...prev, login: 'Login failed. No token received.' }));
        }
      })
      .catch((error) => {
        console.log(error);
        setError((prev) => ({
          ...prev, 
          login: error.response?.data?.error || 'Invalid email or password'
        }));
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  const handleKeyPress = (event) => {
    if (event.key === 'Enter') {
      handleLogin();
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        background: '#ffffff'
      }}
    >
      {/* Left Section - Dynamic Molecular Animation */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          background: 'linear-gradient(135deg, #1976d2 0%, #0d47a1 100%)',
          p: 4,
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        {/* Animated Molecular Structure */}
        <Box sx={{ position: 'relative', width: '100%', height: '100%' }}>
          {/* Central Crystal Structure */}
          <Box
            sx={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              animation: 'rotate 20s linear infinite'
            }}
          >
            {/* Core Crystal */}
            <Box
              sx={{
                width: 120,
                height: 120,
                background: 'rgba(255, 255, 255, 0.1)',
                borderRadius: '50%',
                border: '2px solid rgba(255, 255, 255, 0.3)',
                position: 'relative',
                animation: 'pulse 3s ease-in-out infinite'
              }}
            />
            
            {/* Orbiting Atoms */}
            {[...Array(8)].map((_, i) => (
              <Box
                key={i}
                sx={{
                  position: 'absolute',
                  width: 20,
                  height: 20,
                  background: 'rgba(255, 255, 255, 0.8)',
                  borderRadius: '50%',
                  top: '50%',
                  left: '50%',
                  transform: `translate(-50%, -50%) rotate(${i * 45}deg) translateX(80px)`,
                  animation: `orbit ${8 + i * 0.5}s linear infinite`,
                  '&::after': {
                    content: '""',
                    position: 'absolute',
                    width: '100%',
                    height: '100%',
                    background: 'rgba(255, 255, 255, 0.2)',
                    borderRadius: '50%',
                    animation: 'glow 2s ease-in-out infinite alternate'
                  }
                }}
              />
            ))}
            
            {/* Connecting Lines */}
            {[...Array(6)].map((_, i) => (
              <Box
                key={`line-${i}`}
                sx={{
                  position: 'absolute',
                  width: 2,
                  height: 80,
                  background: 'linear-gradient(to bottom, rgba(255,255,255,0.6), transparent)',
                  top: '50%',
                  left: '50%',
                  transform: `translate(-50%, -50%) rotate(${i * 60}deg)`,
                  transformOrigin: 'top center',
                  animation: `fadeInOut ${4 + i * 0.3}s ease-in-out infinite`
                }}
              />
            ))}
          </Box>
          
          {/* Floating Particles */}
          {[...Array(12)].map((_, i) => (
            <Box
              key={`particle-${i}`}
              sx={{
                position: 'absolute',
                width: 4 + Math.random() * 8,
                height: 4 + Math.random() * 8,
                background: 'rgba(255, 255, 255, 0.6)',
                borderRadius: '50%',
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                animation: `float ${6 + Math.random() * 4}s ease-in-out infinite`,
                animationDelay: `${Math.random() * 2}s`
              }}
            />
          ))}
        </Box>

        {/* Title Overlay */}
        <Box sx={{ 
          position: 'absolute', 
          bottom: 60, 
          textAlign: 'center',
          zIndex: 2
        }}>
          <Typography 
            variant="h4" 
            sx={{ 
              fontWeight: 600,
              color: 'white',
              mb: 1,
              textShadow: '0 2px 4px rgba(0,0,0,0.3)'
            }}
          >
            Super Resolution Platform
          </Typography>
          <Typography 
            variant="body1" 
            sx={{ 
              color: 'rgba(255, 255, 255, 0.9)',
              fontSize: '1.1rem'
            }}
          >
            Materials CT Image Processing
          </Typography>
        </Box>
      </Box>

      {/* Right Section - Login Form */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          p: 4,
          maxWidth: 500
        }}
      >
        <Box sx={{ width: '100%', maxWidth: 400 }}>
          {/* Welcome Header */}
          <Typography 
            variant="h4" 
            sx={{ 
              fontWeight: 600,
              color: '#1976d2',
              mb: 4,
              textAlign: 'center'
            }}
          >
            Welcome Back
          </Typography>

          {/* Error Alert */}
          {error.login && (
            <Alert 
              severity="error" 
              sx={{ mb: 3, borderRadius: 1 }}
            >
              {error.login}
            </Alert>
          )}

          {/* Email Field */}
          <Typography 
            variant="body1" 
            sx={{ 
              fontWeight: 600, 
              color: '#333333', 
              mb: 1 
            }}
          >
            Email*
          </Typography>
          <TextField
            placeholder="email@example.com"
            variant="outlined"
            fullWidth
            margin="normal"
            error={!!error.email}
            helperText={error.email}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyPress={handleKeyPress}
            sx={{
              mb: 2,
              '& .MuiOutlinedInput-root': {
                borderRadius: 1,
                '& fieldset': {
                  borderColor: '#e0e0e0',
                },
                '&:hover fieldset': {
                  borderColor: '#1976d2',
                },
                '&.Mui-focused fieldset': {
                  borderColor: '#1976d2',
                },
              },
            }}
          />

          {/* Password Field */}
          <Typography 
            variant="body1" 
            sx={{ 
              fontWeight: 600, 
              color: '#333333', 
              mb: 1 
            }}
          >
            Password*
          </Typography>
          <TextField
            placeholder="Enter your password"
            type={showPassword ? 'text' : 'password'}
            variant="outlined"
            fullWidth
            margin="normal"
            error={!!error.password}
            helperText={error.password}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyPress={handleKeyPress}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    onClick={() => setShowPassword(!showPassword)}
                    edge="end"
                  >
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
            sx={{
              mb: 2,
              '& .MuiOutlinedInput-root': {
                borderRadius: 1,
                '& fieldset': {
                  borderColor: '#e0e0e0',
                },
                '&:hover fieldset': {
                  borderColor: '#1976d2',
                },
                '&.Mui-focused fieldset': {
                  borderColor: '#1976d2',
                },
              },
            }}
          />

          {/* Forgot Password Link */}
          <Box sx={{ display: 'flex', justifyContent: 'flex-start', mb: 3 }}>
            <Button
              size="small"
              onClick={() => navigate('/ForgetPassword')}
              sx={{ 
                textTransform: 'none',
                color: '#1976d2',
                textDecoration: 'underline',
                p: 0,
                minWidth: 'auto',
                '&:hover': {
                  background: 'transparent',
                  textDecoration: 'underline'
                }
              }}
            >
              Forgot Password?
            </Button>
          </Box>

          {/* Login Button */}
          <Button
            variant="contained"
            fullWidth
            size="large"
            onClick={handleLogin}
            disabled={isLoading}
            sx={{
              py: 1.5,
              mb: 3,
              borderRadius: 1,
              backgroundColor: '#1976d2',
              textTransform: 'none',
              fontSize: '1.1rem',
              fontWeight: 600,
              color: '#ffffff',
              boxShadow: '0 2px 8px rgba(25, 118, 210, 0.3)',
              '&:hover': {
                backgroundColor: '#1565c0',
                boxShadow: '0 4px 12px rgba(25, 118, 210, 0.4)',
              },
              '&:disabled': {
                backgroundColor: '#bdbdbd',
                boxShadow: 'none'
              }
            }}
          >
            {isLoading ? 'Signing In...' : 'Login'}
          </Button>

          {/* Sign Up Link */}
          <Box sx={{ textAlign: 'center' }}>
            <Typography 
              variant="body1" 
              component="span"
              sx={{ color: '#666666' }}
            >
              New Here?{' '}
            </Typography>
            <Button
              onClick={() => navigate('/register')}
              sx={{ 
                textTransform: 'none',
                color: '#1976d2',
                textDecoration: 'underline',
                p: 0,
                minWidth: 'auto',
                fontSize: 'inherit',
                fontWeight: 'inherit',
                '&:hover': {
                  background: 'transparent',
                  textDecoration: 'underline'
                }
              }}
            >
              Sign Up
            </Button>
          </Box>
        </Box>
      </Box>

      {/* CSS Animations */}
      <style>
        {`
          @keyframes rotate {
            from { transform: translate(-50%, -50%) rotate(0deg); }
            to { transform: translate(-50%, -50%) rotate(360deg); }
          }
          
          @keyframes pulse {
            0%, 100% { transform: scale(1); opacity: 0.3; }
            50% { transform: scale(1.1); opacity: 0.6; }
          }
          
          @keyframes orbit {
            from { transform: translate(-50%, -50%) rotate(0deg) translateX(80px) rotate(0deg); }
            to { transform: translate(-50%, -50%) rotate(360deg) translateX(80px) rotate(-360deg); }
          }
          
          @keyframes glow {
            from { transform: scale(1); opacity: 0.2; }
            to { transform: scale(1.5); opacity: 0.6; }
          }
          
          @keyframes fadeInOut {
            0%, 100% { opacity: 0.3; }
            50% { opacity: 0.8; }
          }
          
          @keyframes float {
            0%, 100% { transform: translateY(0px); opacity: 0.6; }
            50% { transform: translateY(-20px); opacity: 1; }
          }
        `}
      </style>
    </Box>
  );
}