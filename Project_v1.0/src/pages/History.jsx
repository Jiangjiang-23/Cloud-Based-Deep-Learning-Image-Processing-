import React, { useEffect, useState } from 'react';
import {
  Container, Typography, Box, Button, List, ListItem,
  ListItemText, Divider, CircularProgress
} from '@mui/material';

const History = () => {
  const [historyData, setHistoryData] = useState([]);
  const [loading, setLoading] = useState(true);

  // 模拟后端获取历史数据
  useEffect(() => {
    // TODO: 替换为实际 fetch API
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
    // TODO: 将该 modelId 发送给后端 / 设置状态进入下一步
  };

  return (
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
  );
};

export default History;
