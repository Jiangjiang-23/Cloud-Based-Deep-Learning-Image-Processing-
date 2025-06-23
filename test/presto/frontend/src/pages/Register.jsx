import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Box, TextField, Button, Typography } from '@mui/material'; // Removed Link

// Register component for user registration
function Register({ setTokenFn }) { // Removed token from props as it's used, ensure ESLint recognizes its usage
  // State for input fields and error messages
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState({ email: '', password: '', confirmPassword: '', name: '', register: '' });
  const navigate = useNavigate();

  // Redirect to dashboard if token is present
  if (localStorage.getItem('token')) { // Changed to check localStorage directly
    navigate('/dashboard');
    return null;
  }

  // Function to validate email format
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Register function triggered on form submission
  const register = (e) => {
    e.preventDefault();
    let hasError = false;
    // Reset error messages
    setError({ email: '', password: '', confirmPassword: '', name: '', register: '' });

    // Validation checks for each field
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

    if (!confirmPassword.trim()) {
      setError((prev) => ({ ...prev, confirmPassword: 'Please confirm your password' }));
      hasError = true;
    } else if (password !== confirmPassword) {
      setError((prev) => ({ ...prev, confirmPassword: 'Passwords do not match' }));
      hasError = true;
    }

    if (!name.trim()) {
      setError((prev) => ({ ...prev, name: 'Name is required' }));
      hasError = true;
    }

    // If there are any errors, stop the registration process
    if (hasError) return;

    // Make POST request to register the user
    axios
      .post('http://localhost:5005/admin/auth/register', {
        email,
        password,
        name,
      })
      .then((response) => { // Changed to arrow function
        // If successful, store token and navigate to dashboard
        const newToken = response.data.token;
        if (newToken) {
          localStorage.setItem('token', newToken);
          setTokenFn(newToken);
          navigate('/dashboard');
        } else {
          // If no token is received, show registration error
          setError((prev) => ({ ...prev, register: 'Registration failed. No token received.' }));
        }
      })
      .catch((error) => { // Changed to arrow function
        // Display error from the server response
        setError((prev) => ({ ...prev, register: error.response?.data?.error || 'An error occurred' }));
      });
  };

  // Render the registration form
  return (
    <Box
      component="form"
      onSubmit={register}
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
        Create Account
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

      {/* Name input field */}
      <TextField
        label="Name"
        variant="outlined"
        fullWidth
        margin="normal"
        error={!!error.name}
        helperText={error.name}
        value={name}
        onChange={(e) => setName(e.target.value)}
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

      {/* Confirm password input field */}
      <TextField
        label="Confirm Password"
        type="password"
        variant="outlined"
        fullWidth
        margin="normal"
        error={!!error.confirmPassword}
        helperText={error.confirmPassword}
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
      />

      {/* Display registration error if any */}
      {error.register && (
        <Typography color="error" sx={{ mt: 1 }}>
          {error.register}
        </Typography>
      )}

      {/* Register button */}
      <Button
        variant="contained"
        color="primary"
        fullWidth
        type="submit"
        sx={{ mt: 2, mb: 2 }}
      >
        Register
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

      {/* Link to sign-in page */}
      <Button
        variant="outlined"
        fullWidth
        onClick={() => navigate('/login')}
      >
        Sign In
      </Button>
    </Box>
  );
}

export default Register;
