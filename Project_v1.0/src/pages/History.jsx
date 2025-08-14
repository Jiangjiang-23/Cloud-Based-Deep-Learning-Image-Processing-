import React, { useEffect, useState } from 'react';
import {
  Container, Typography, Box, Button, List, ListItem,
  ListItemText, Divider, CircularProgress,
  AppBar, Toolbar, Avatar
} from '@mui/material';
import Logout from './Logout.jsx';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import ProgressBar from '../components/ProgressBar.jsx';

const History = ({ token: propToken, setToken }) => {
  const navigate = useNavigate();

  const [tokenState, setTokenState] = useState(() => propToken || localStorage.getItem('token') || '');
  const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');
  const [historyData, setHistoryData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tokenState) {
      navigate('/login');
    }
  }, [tokenState, navigate]);

  useEffect(() => {
    if (!tokenState) return;
    axios.get('/api/profile', {
      headers: { Authorization: `Bearer ${tokenState}` }
    }).then(res => {
      const avatarUrl = res.data.avatarUrl || '';
      setAvatar(avatarUrl);
      localStorage.setItem('avatar', avatarUrl);
    }).catch(console.error);
  }, [tokenState]);

  useEffect(() => {
    if (!tokenState) return;
    setLoading(true);
    axios.get('/api/history', {
      headers: { Authorization: `Bearer ${tokenState}` }
    })
      .then(res => {
        setHistoryData(res.data);
        setLoading(false);
      })
      .catch(err => {
        setHistoryData([]);
        setLoading(false);
        console.error('Fetch history error:', err);
      });
  }, [tokenState]);

  const handleReuseModel = (item) => {
    if (item.preprocess_status === 'preprocessed') {
      navigate(`/preprocess?history_id=${item.history_id}`);
    } else {
      navigate(`/preview?history_id=${item.history_id}`);
    }
  };

  return (
    <Box>
      <AppBar position="static" sx={{ 
        background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 25%, #90caf9 50%, #bbdefb 75%, #e3f2fd 100%)',
        borderBottom: '1px solid #1976d2',
        minHeight: '60px'
      }}>
        <Toolbar sx={{ display: 'flex', alignItems: 'center', py: 0.5, minHeight: '60px' }}>
          <Typography
            variant="h6"
            sx={{ fontWeight: 700, cursor: 'pointer', color: 'white' }}
            onClick={() => navigate('/dashboard')}
          >
            Dashboard
          </Typography>
          
          {/* Progress bar in the center */}
          <Box sx={{ flexGrow: 1, display: 'flex', justifyContent: 'center' }}>
            <ProgressBar currentStage="history" hideUpload />
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar
              alt="User Avatar"
              src={avatar || undefined}
              sx={{ cursor: 'pointer', bgcolor: avatar ? 'transparent' : '#eee' }}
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
              {tokenState && (
                <Logout token={tokenState} setToken={t => {
                  setTokenState(t);
                  setToken(t);
                }} />
              )}
            </Box>
          </Box>
        </Toolbar>
      </AppBar>

      <Container maxWidth="md" sx={{ mt: 6 }}>
        <Typography variant="h4" align="center" gutterBottom>
          Training History
        </Typography>

        {loading ? (
          <Box display="flex" justifyContent="center" mt={4}>
            <CircularProgress />
          </Box>
        ) : historyData.length === 0 ? (
          <Typography align="center" mt={4}>No training history found.</Typography>
        ) : (
        <List>
          {historyData.map((item, idx) => (
            <React.Fragment key={item.history_id}>
              <ListItem alignItems="flex-start">
                <Box width="100%" display="flex" justifyContent="space-between" alignItems="flex-start">
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>
                      ID: {item.history_id} | Preprocess: {item.preprocess_status || 'unpreprocessed'}
                    </Typography>
                    {item.createtime && (
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        Created: {item.createtime}
                      </Typography>
                    )}
                  </Box>
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => handleReuseModel(item)}
                    sx={{ ml: 2, whiteSpace: 'nowrap' }}
                  >
                    USE THIS MODEL
                  </Button>
                </Box>
              </ListItem>
              {idx < historyData.length - 1 && <Divider />}
            </React.Fragment>
          ))}
        </List>

        )}
      </Container>
    </Box>
  );
};

export default History;