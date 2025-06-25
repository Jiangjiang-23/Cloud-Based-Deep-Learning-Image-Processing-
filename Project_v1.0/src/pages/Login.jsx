import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Box, TextField, Button, Typography } from '@mui/material'; // Removed Link

// Login component for user authentication
function Login({ setTokenFn }) { // Removed token from props
  // State for email, password, and error messages
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState({ email: '', password: '', login: '' });
  const navigate = useNavigate();

  // Function to validate email format
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Handle login when user submits the form
  const handleLogin = () => {
    let hasError = false;
    // Reset error messages
    setError({ email: '', password: '', login: '' });

    // Validation checks for email and password fields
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

    // If there are errors, stop the login process
    if (hasError) return;

    // Make POST request to log in the user
    axios
      .post('http://localhost:5005/admin/auth/login', {
        email,
        password,
      })
      .then((response) => { // Changed to arrow function
        // Store the received token and navigate to dashboard if login is successful
        const newToken = response.data.token;
        if (newToken) {
          localStorage.setItem('token', newToken);
          setTokenFn(newToken);
          navigate('/dashboard');
        } else {
          // If no token is received, display login error
          setError((prev) => ({ ...prev, login: 'Login failed. No token received.' }));
        }
      })
      .catch((error) => { // Changed to arrow function
        // Display error from server response
        console.log(error);
        setError((prev) => ({
          ...prev,
          login: error.response?.data?.error || 'An error occurred',
        }));
      });
  };

  // Render the login form
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        maxWidth: 400,
        mx: 'auto',
        mt: 8,
        p: 3,
        border: '1px solid #ddd',
        borderRadius: 2,
        boxShadow: 3,
      }}
    >
      {/* Title */}
      <Typography variant="h4" gutterBottom>
        Sign In
      </Typography>

      {/* Email input field */}
      <TextField
        label="Email"
        variant="outlined"
        fullWidth
        margin="normal"
        error={!!error.email}
        helperText={error.email}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      {/* Password input field */}
      <TextField
        label="Password"
        type="password"
        variant="outlined"
        fullWidth
        margin="normal"
        error={!!error.password}
        helperText={error.password}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      {/* Display login error if any */}
      {error.login && (
        <Typography color="error" sx={{ mt: 1 }}>
          {error.login}
        </Typography>
      )}

      {/* Login button */}
      <Button
        variant="contained"
        color="primary"
        fullWidth
        onClick={handleLogin}
        sx={{ mt: 2, mb: 2 }}
      >
        Next
      </Button>

      {/* Divider with "Or" text */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          my: 2,
          width: '100%',
        }}
      >
        <Box sx={{ flexGrow: 1, height: 1, bgcolor: 'grey.400' }} />
        <Typography variant="body2" color="textSecondary" sx={{ mx: 2 }}>
          Or
        </Typography>
        <Box sx={{ flexGrow: 1, height: 1, bgcolor: 'grey.400' }} />
      </Box>

      {/* Link to registration page */}
      <Button
        variant="outlined"
        fullWidth
        onClick={() => navigate('/register')}
      >
        Create Account
      </Button>
    </Box>
  );
}

export default Login;
