import React, { useState } from 'react';
import { Navigate, Routes, Route, Link, useNavigate } from "react-router-dom";
import Register from "./pages/Register.jsx";
import Login from "./pages/Login.jsx";
import Logout from './component/Logout.jsx';

// Simple Dashboard component to render dashboard page content
const Dashboard = function () {
  return <>dashboard</>
}

function App() {
  const [token, setToken] = useState(null); // State for storing authentication token
  const navigate = useNavigate();

  // Check for token in local storage on initial render
  React.useEffect(() => {
    if (localStorage.getItem('token') !== null) {
      setToken(localStorage.getItem('token'));
      console.log('token found', token);
    }
  }, []);

  // Function to handle setting a new token after login or registration
  const handleNewToken = (newToken) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
    navigate('/dashboard'); // Redirect to dashboard after successful login or registration
  }

  return (
    <>
      <div>
        {/* Display navigation links based on token existence */}
        {token ? (
          <>
            <Link to="/dashboard">Dashboard</Link>
            &nbsp;|&nbsp;
          </>
        ) : (
          <>
            <Link to="/register">Register</Link>
            &nbsp;|&nbsp;
            <Link to="/login">Login</Link>
          </>
        )}
      </div>

      {/* Define application routes */}
      <Routes>
        {/* Redirect root URL to the registration page */}
        <Route path="/" element={<Navigate to="/register" />} />

        {/* Protected dashboard route */}
        <Route path="/dashboard" element={<Dashboard />} />

        {/* Public routes for registration and login, passing token and success handler */}
        <Route path="/register" element={<Register token={token} handleSuccess={handleNewToken} />} />
        <Route path="/login" element={<Login token={token} handleSuccess={handleNewToken} />} />
      </Routes>

      {/* Display Logout component if token is present */}
      {token && (
        <>
          <hr />
          <Logout token={token} setToken={setToken} />
        </>
      )}
    </>
  )
}

export default App;
