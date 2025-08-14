import React, { useEffect, useState } from 'react';
import {
  AppBar, Toolbar, Avatar, Box, Button, Typography
} from '@mui/material';
import { useNavigate, useLocation } from 'react-router-dom';
import Logout from '../pages/Logout.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import axios from 'axios';

function TrainAndInfer({ token: propToken, setToken }) {
  const navigate = useNavigate();
  const location = useLocation();

  // support direct jump and parameter jump
  const [token] = useState(() => propToken || localStorage.getItem('token') || '');
  const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');

  // parse history_id (allow empty)
  const historyId = new URLSearchParams(location.search).get('history_id') || '';

  useEffect(() => {
    const fetchAvatar = async () => {
      try {
        const res = await axios.get('/api/profile', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const avatarUrl = res.data.avatarUrl || '';
        setAvatar(avatarUrl);
        localStorage.setItem('avatar', avatarUrl);
      } catch (err) {
        console.error("Failed to fetch avatar:", err);
      }
    };
    if (token) fetchAvatar();
  }, [token]);

  // jump function, automatically carry history_id parameter (if any)
  const jumpWithHistory = (path) => {
    if (historyId) {
      navigate(`${path}?history_id=${historyId}`);
    } else {
      navigate(path);
    }
  };

  return (
    <Box>
      {/* top bar */}
      <AppBar position="static" sx={{ 
        background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 25%, #90caf9 50%, #bbdefb 75%, #e3f2fd 100%)',
        borderBottom: '1px solid #1976d2',
        minHeight: '60px'
      }}>
        <Toolbar sx={{ display: 'flex', alignItems: 'center', py: 0.5, minHeight: '60px' }}>
          <Button
            onClick={() => navigate('/dashboard')}
            sx={{
              color: 'white',
              fontWeight: 'bold',
              textTransform: 'none',
              fontSize: '1.2rem'
            }}
          >
            Dashboard
          </Button>
          
          {/* Progress bar in the center */}
          <Box sx={{ flexGrow: 1, display: 'flex', justifyContent: 'center' }}>
            <ProgressBar currentStage="train & infer" />
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar
              alt="User Avatar"
              src={avatar || undefined}
              sx={{
                cursor: 'pointer',
                bgcolor: avatar ? 'transparent' : '#eee'
              }}
              onClick={() => navigate('/profile')}
            />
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
              {token && <Logout token={token} setToken={setToken} />}
            </Box>
          </Box>
        </Toolbar>
      </AppBar>

      {/* main content */}
      <Box
        sx={{
          height: 'calc(100vh - 64px)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          bgcolor: '#fff',
        }}
      >
        {/* title */}
        <Box sx={{ position: 'relative', top: '-100px' }}>
          <Typography sx={{ fontSize: '60px', fontWeight: 'bold' }}>
            Train{"\u00A0\u00A0"}&{"\u00A0\u00A0"}Infer
          </Typography>
        </Box>

        {/* button area */}
        <Box sx={{ display: 'flex', gap: 4 }}>
          <Button
            variant="contained"
            color="primary"
            size="large"
            sx={{ minWidth: 120 }}
            // onClick={() => jumpWithHistory('/TrainPreview')}
            onClick={() => jumpWithHistory('/AdvancedTrainingOptions')}
          >
            TRAIN
          </Button>

          <Button
            variant="contained"
            color="primary"
            size="large"
            sx={{ minWidth: 120 }}
            onClick={() => jumpWithHistory('/InferParameter')}
          >
            INFER
          </Button>
        </Box>
      </Box>
    </Box>
  );
}

export default TrainAndInfer;
