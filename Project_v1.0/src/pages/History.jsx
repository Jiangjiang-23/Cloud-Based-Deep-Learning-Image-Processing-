import React, { useEffect, useState } from 'react';
import {
  Container, Typography, Box, Button, List, ListItem,
  ListItemText, Divider, CircularProgress,
  AppBar, Toolbar, Avatar
} from '@mui/material';
import Logout from '../pages/Logout.jsx';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const History = ({ token: propToken, setToken }) => {
  const navigate = useNavigate();

  // ✅ 改为完整的 token 状态对（可更新）
  const [tokenState, setTokenState] = useState(() => propToken || localStorage.getItem('token') || '');
  const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');

  const [historyData, setHistoryData] = useState([]);
  const [loading, setLoading] = useState(true);

  // ✅ 拉取 avatar
  useEffect(() => {
    const fetchAvatar = async () => {
      try {
        const res = await axios.get('http://localhost:5005/api/profile', {
          headers: { Authorization: `Bearer ${tokenState}` }
        });
        const avatarUrl = res.data.avatarUrl || '';
        setAvatar(avatarUrl);
        localStorage.setItem('avatar', avatarUrl);
      } catch (err) {
        console.error("Failed to fetch avatar:", err);
      }
    };
    if (tokenState) fetchAvatar();
  }, [tokenState]);

  // 模拟后端获取历史数据
  useEffect(() => {
    setTimeout(() => {
      setHistoryData([
        {
          id: 'model_001',
          timestamp: '2025-06-15 10:23',
          description: 'Trained on LR_001 + HR_001',
          status: 'Completed',
        },
        {
          id: 'model_002',
          timestamp: '2025-06-10 15:40',
          description: 'Trained on LR_old + HR_old',
          status: 'Completed',
        },
        {
          id: 'model_003',
          timestamp: '2025-05-28 09:12',
          description: 'Training interrupted',
          status: 'Failed',
        },
      ]);
      setLoading(false);
    }, 800);
  }, []);

  const handleReuseModel = (modelId) => {
    alert(`You selected to reuse model: ${modelId}`);
    // TODO: 后续逻辑
  };

  return (
    <Box>
      {/* 顶部导航栏 */}
      <AppBar position="static" sx={{ bgcolor: '#333' }}>
        <Toolbar>
          <Box
            sx={{ flexGrow: 1, cursor: 'pointer' }}
            onClick={() => navigate('/dashboard')}
            role="button"
            tabIndex={0}
            onKeyPress={(e) => {
              if (e.key === 'Enter' || e.key === ' ') navigate('/dashboard');
            }}
          >
            <Typography variant="h6" sx={{ fontWeight: 'bold', userSelect: 'none' }}>
              Dashboard
            </Typography>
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
            {/* ✅ 修复：传入可更新的 token 和 setToken */}
            {tokenState && <Logout token={tokenState} setToken={setTokenState} />}
          </Box>
        </Toolbar>
      </AppBar>

      {/* 内容区域 */}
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
            {historyData.map((item, index) => (
              <React.Fragment key={item.id}>
                <ListItem alignItems="flex-start" sx={{ flexDirection: 'column', alignItems: 'stretch' }}>
                  <ListItemText
                    primary={`[${item.status}] ${item.timestamp}`}
                    secondary={item.description}
                  />
                  {item.status === 'Completed' && (
                    <Box display="flex" justifyContent="flex-end" mt={1}>
                      <Button
                        variant="outlined"
                        size="small"
                        onClick={() => handleReuseModel(item.id)}
                      >
                        Use this model
                      </Button>
                    </Box>
                  )}
                </ListItem>
                {index < historyData.length - 1 && <Divider />}
              </React.Fragment>
            ))}
          </List>
        )}
      </Container>
    </Box>
  );
};

export default History;
