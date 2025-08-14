import React from 'react';
import {
  Paper,
  Box,
  Avatar,
  Typography,
  Divider,
  Button
} from '@mui/material';
import HomeIcon from '@mui/icons-material/Home';
import PersonIcon from '@mui/icons-material/Person';
import Logout from '../pages/Logout.jsx';

export default function Sidebar({ 
  userData, 
  avatar, 
  token, 
  setToken, 
  currentPage, 
  onPageChange 
}) {
  return (
    <Paper
      elevation={2}
      sx={{
        width: 280,
        background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 50%, #cbd5e1 100%)',
        color: '#334155',
        display: 'flex',
        flexDirection: 'column',
        borderRight: '1px solid #e2e8f0',
        height: '100vh',
        position: 'fixed',
        left: 0,
        top: 0,
        zIndex: 1000
      }}
    >
      {/* User Info Section */}
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Avatar
          src={avatar}
          sx={{
            width: 80,
            height: 80,
            mx: 'auto',
            mb: 2,
            bgcolor: avatar ? 'transparent' : '#94a3b8',
            fontSize: '2rem',
            color: 'white'
          }}
        >
          {userData?.username?.charAt(0)?.toUpperCase()}
        </Avatar>
        <Typography variant="h6" sx={{ mb: 0.5, color: '#1e293b', fontWeight: 600 }}>
          Hello, {userData?.username}
        </Typography>
        <Typography variant="body2" sx={{ color: '#64748b' }}>
          {userData?.organization}
        </Typography>
      </Box>

      <Divider sx={{ bgcolor: '#cbd5e1' }} />

      {/* Navigation Buttons */}
      <Box sx={{ p: 2, flexGrow: 1 }}>
        <Button
          fullWidth
          startIcon={<HomeIcon />}
          onClick={() => onPageChange('dashboard')}
          sx={{
            justifyContent: 'flex-start',
            color: currentPage === 'dashboard' ? '#1e293b' : '#64748b',
            bgcolor: currentPage === 'dashboard' ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
            mb: 1,
            fontWeight: currentPage === 'dashboard' ? 600 : 400,
            '&:hover': {
              bgcolor: 'rgba(59, 130, 246, 0.15)',
              color: '#1e293b'
            }
          }}
        >
          Dashboard
        </Button>

        <Button
          fullWidth
          startIcon={<PersonIcon />}
          onClick={() => onPageChange('profile')}
          sx={{
            justifyContent: 'flex-start',
            color: currentPage === 'profile' ? '#1e293b' : '#64748b',
            bgcolor: currentPage === 'profile' ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
            mb: 1,
            fontWeight: currentPage === 'profile' ? 600 : 400,
            '&:hover': {
              bgcolor: 'rgba(59, 130, 246, 0.15)',
              color: '#1e293b'
            }
          }}
        >
          Profile
        </Button>
      </Box>

      {/* Logout Button */}
      <Box sx={{ p: 2 }}>
        {token && (
          <Box sx={{ 
            '& .MuiButton-root': {
              color: '#000000',
              borderColor: '#000000',
              '&:hover': {
                backgroundColor: 'rgba(0, 0, 0, 0.04)',
                borderColor: '#000000'
              }
            }
          }}>
            <Logout token={token} setToken={setToken} />
          </Box>
        )}
      </Box>
    </Paper>
  );
}
