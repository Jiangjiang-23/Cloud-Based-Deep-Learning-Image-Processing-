// import React, { useState, useEffect } from 'react';
// import {
//   Box,
//   Typography,
//   Select,
//   MenuItem,
//   FormControl,
//   InputLabel,
//   LinearProgress,
//   Button,
//   Paper,
//   AppBar,
//   Toolbar,
//   Avatar
// } from '@mui/material';
// import { useNavigate } from 'react-router-dom';
// import Logout from '../pages/Logout.jsx';
// import axios from 'axios';

// function InferParameter({ token: propToken, setToken }) {
//   const navigate = useNavigate();
//   const [token] = useState(() => propToken || localStorage.getItem('token') || '');
//   const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');
//   const [progress, setProgress] = useState(0);

//   // Available history list and selected history
//   const [histories, setHistories] = useState([]);
//   const [selectedHistory, setSelectedHistory] = useState('');

//   // Available Stage2 checkpoint files and selected file
//   const [checkpoints, setCheckpoints] = useState([]);
//   const [selectedCheckpoint, setSelectedCheckpoint] = useState('');

//   // Fetch user avatar
//   useEffect(() => {
//     if (!token) return;
//     axios.get('/api/profile', {
//       headers: { Authorization: `Bearer ${token}` }
//     })
//     .then(res => {
//       const avatarUrl = res.data.avatarUrl || '';
//       setAvatar(avatarUrl);
//       localStorage.setItem('avatar', avatarUrl);
//     })
//     .catch(err => console.error('Failed to fetch avatar:', err));
//   }, [token]);

//   // Fetch histories on mount
//   useEffect(() => {
//     if (!token) return;
//     axios.get('/api/history-list', {
//       headers: { Authorization: `Bearer ${token}` }
//     })
//     .then(res => setHistories(res.data.histories || []))
//     .catch(err => console.error('Failed to fetch histories:', err));
//   }, [token]);

//   // Fetch Stage2 checkpoints when history changes
//   useEffect(() => {
//     if (!token || !selectedHistory) {
//       setCheckpoints([]);
//       return;
//     }
//     axios.get('/api/list-checkpoints', {
//       headers: { Authorization: `Bearer ${token}` },
//       params: { history_id: selectedHistory }
//     })
//     .then(res => setCheckpoints(res.data.checkpoints || []))
//     .catch(err => console.error('Failed to fetch checkpoints:', err));
//   }, [token, selectedHistory]);

//   // Start Stage2 inference
//   const handleStartInfer = () => {
//     setProgress(0);
//     const epoch = parseInt(selectedCheckpoint.replace('.pt', ''), 10);
//     axios.post('/api/inference', {
//       stage: 'stage2',
//       history_id: selectedHistory,
//       checkpoint_epoch: epoch
//     }, {
//       headers: { Authorization: `Bearer ${token}` }
//     })
//     .catch(err => console.error('Failed to start Stage2 inference:', err));

//     const interval = setInterval(() => {
//       setProgress(prev => {
//         if (prev >= 100) {
//           clearInterval(interval);
//           return 100;
//         }
//         return prev + 1;
//       });
//     }, 80);
//   };

//   return (
//     <Box>
//       <AppBar position="static" sx={{ bgcolor: '#333' }}>
//         <Toolbar>
//           <Button
//             onClick={() => navigate('/dashboard')}
//             sx={{
//               color: 'white',
//               fontWeight: 'bold',
//               textTransform: 'none',
//               fontSize: '1.2rem'
//             }}
//           >
//             Dashboard
//           </Button>
//           <Box sx={{ flexGrow: 1 }} />
//           <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
//             <Avatar
//               alt="User Avatar"
//               src={avatar || undefined}
//               sx={{
//                 cursor: 'pointer',
//                 bgcolor: avatar ? 'transparent' : '#eee'
//               }}
//               onClick={() => navigate('/profile')}
//             />
//             {token && <Logout token={token} setToken={setToken} />}
//           </Box>
//         </Toolbar>
//       </AppBar>

//       <Box sx={{ p: 4 }}>
//         <Box sx={{ display: 'flex', justifyContent: 'center' }}>
//           <Typography variant="h4" fontWeight="bold" gutterBottom>
//             Infer Stage2 Parameters
//           </Typography>
//         </Box>

//         <Box sx={{ maxWidth: 600, mx: 'auto' }}>
//           {/* Select history first */}
//           <FormControl fullWidth sx={{ mb: 3 }}>
//             <InputLabel id="history-label">History</InputLabel>
//             <Select
//               labelId="history-label"
//               value={selectedHistory}
//               label="History"
//               onChange={e => setSelectedHistory(e.target.value)}
//             >
//               {histories.map(h => (
//                 <MenuItem key={h} value={h}>
//                   {h}
//                 </MenuItem>
//               ))}
//             </Select>
//           </FormControl>

//           {/* Then select Stage2 checkpoint file */}
//           <FormControl fullWidth sx={{ mb: 3 }}>
//             <InputLabel id="checkpoint-label">Stage2 Checkpoint</InputLabel>
//             <Select
//               labelId="checkpoint-label"
//               value={selectedCheckpoint}
//               label="Stage2 Checkpoint"
//               onChange={e => setSelectedCheckpoint(e.target.value)}
//               disabled={!selectedHistory}
//             >
//               {checkpoints.map(cp => (
//                 <MenuItem key={cp} value={cp}>
//                   {cp}
//                 </MenuItem>
//               ))}
//             </Select>
//           </FormControl>

//           {/* Show selected .pt file */}
//           {selectedCheckpoint && (
//             <Typography textAlign="center" sx={{ mb: 2 }}>
//               Selected file: {selectedCheckpoint}
//             </Typography>
//           )}

//           <Paper
//             elevation={2}
//             sx={{
//               height: 100,
//               mb: 4,
//               display: 'flex',
//               alignItems: 'center',
//               justifyContent: 'center',
//               color: 'gray',
//               fontWeight: 'bold'
//             }}
//           >
//             Start Stage2 inference after selecting .pt file
//           </Paper>

//           <Box sx={{ mb: 2 }}>
//             <Typography textAlign="center" variant="body1" gutterBottom>
//               Inference Progress: {progress}%
//             </Typography>
//             <LinearProgress variant="determinate" value={progress} />
//           </Box>

//           <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2 }}>
//             <Button
//               variant="contained"
//               size="large"
//               sx={{
//                 width: 200,
//                 height: 56,
//                 fontSize: '18px',
//                 fontWeight: 'bold'
//               }}
//               onClick={handleStartInfer}
//               disabled={!selectedHistory || !selectedCheckpoint}
//             >
//               Start Stage2 Inference
//             </Button>
//             <Button
//               variant="contained"
//               size="large"
//               sx={{
//                 width: 200,
//                 height: 56,
//                 fontSize: '18px',
//                 fontWeight: 'bold'
//               }}
//               onClick={() => navigate('/TrainAndInfer')}
//             >
//               Back
//             </Button>
//             <Button
//               variant="contained"
//               size="large"
//               sx={{
//                 width: 200,
//                 height: 56,
//                 fontSize: '18px',
//                 fontWeight: 'bold'
//               }}
//               onClick={() => navigate('/output')}
//             >
//               Continue
//             </Button>
//           </Box>
//         </Box>
//       </Box>
//     </Box>
//   );
// }

// export default InferParameter;





import React, { useState, useEffect, useRef } from 'react';
import {
  Box, Typography, Select, MenuItem, FormControl, InputLabel,
  LinearProgress, Button, Paper, AppBar, Toolbar, Avatar, Snackbar, Alert
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import Logout from '../pages/Logout.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import axios from 'axios';

const START_INFER_API = '/api/inference';
const TRAIN_STREAM_API = '/api/train-stream'; // The backend requires this and a token in the query parameter

function InferParameter({ token: propToken, setToken }) {
  const navigate = useNavigate();
  const [token] = useState(() => propToken || localStorage.getItem('token') || '');
  const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');

  const [histories, setHistories] = useState([]);
  const [selectedHistory, setSelectedHistory] = useState('');
  const [checkpoints, setCheckpoints] = useState([]);
  const [selectedCheckpoint, setSelectedCheckpoint] = useState('');

  const [logs, setLogs] = useState('');
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [msg, setMsg] = useState('');
  const [msgOpen, setMsgOpen] = useState(false);

  const esRef = useRef(null);
  const logEndRef = useRef(null);

  // avatar
  useEffect(() => {
    if (!token) return;
    axios.get('/api/profile', { headers: { Authorization: `Bearer ${token}` } })
      .then(res => {
        const avatarUrl = res.data?.avatarUrl || '';
        setAvatar(avatarUrl);
        localStorage.setItem('avatar', avatarUrl);
      }).catch(() => {});
  }, [token]);

  // histories
  useEffect(() => {
    if (!token) return;
    axios.get('/api/history-list', { headers: { Authorization: `Bearer ${token}` } })
      .then(res => {
        const list = res.data?.histories || [];
        setHistories(list);
        if (list.length && !selectedHistory) setSelectedHistory(list[list.length - 1]);
      }).catch(console.error);
  }, [token]); // eslint-disable-line

  // checkpoints (Stage2)
  useEffect(() => {
    if (!token || !selectedHistory) { setCheckpoints([]); setSelectedCheckpoint(''); return; }
    axios.get('/api/list-checkpoints', {
      headers: { Authorization: `Bearer ${token}` },
      params: { history_id: selectedHistory }
    }).then(res => {
      const cps = res.data?.checkpoints || [];
      setCheckpoints(cps);
      setSelectedCheckpoint(cps[cps.length - 1] || '');
    }).catch(console.error);
  }, [token, selectedHistory]);

  const appendLog = (line) => {
    setLogs(prev => (prev ? prev + '\n' + line : line));
  };

  const parseProgressFromLine = (line) => {
    // Parse "INFER_PROGRESS a/b ..." and map it to an approximate progress of <100.
    // The actual completion is marked as DONE.
    const m = line.match(/INFER_PROGRESS\s+(\d+)\s*\/\s*(\d+)/i);
    if (m) {
      const a = parseInt(m[1], 10), b = parseInt(m[2], 10);
      if (b > 0) {
        const pct = Math.floor((a / b) * 99); // keep 1% for real completion
        setProgress(p => Math.max(p, Math.min(99, pct)));
      }
    }
  };

  // const openStream = (historyId) => {
  //   if (esRef.current) esRef.current.close();

  //   const url = `${TRAIN_STREAM_API}?history_id=${encodeURIComponent(historyId)}&token=${encodeURIComponent(token)}`;
  //   const es = new EventSource(url);

  //   es.onmessage = (ev) => {
  //     try {
  //       const { line } = JSON.parse(ev.data || '{}');
  //       if (typeof line === 'string') {
  //         appendLog(line);
  //         parseProgressFromLine(line);
  //         if (line.startsWith('__TRAIN_ERROR__')) {
  //           setMsg(line.replace('__TRAIN_ERROR__:', '') || 'Inference error');
  //           setMsgOpen(true);
  //         }
  //         if (line === '__INFER_DONE__') {
  //           setRunning(false);
  //           setDone(true);
  //           setProgress(100);
  //           es.close();
  //         }
  //       }
  //     } catch {
  //       // ignore parse errors
  //     }
  //   };


  const openStream = (historyId) => {
    if (esRef.current) {
      try { esRef.current.close(); } catch {}
    }

    const url = `${TRAIN_STREAM_API}?history_id=${encodeURIComponent(historyId)}&token=${encodeURIComponent(token)}`;
    const es = new EventSource(url);
    esRef.current = es;

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      setRunning(false);
      setDone(true);
      setProgress(100);
      try { es.close(); } catch {}
    };

    es.onmessage = (ev) => {
      try {
        const payload = JSON.parse(ev.data || '{}');
        const raw = typeof payload.line === 'string' ? payload.line : '';

        const t = raw
          .replace(/\r/g, '')
          .replace(/\u001b\[[0-9;]*m/g, '')
          .trim();

        appendLog(t);
        parseProgressFromLine(t);

        if (t.startsWith('__TRAIN_ERROR__')) {
          setMsg(t.replace('__TRAIN_ERROR__:', '') || 'Inference error');
          setMsgOpen(true);
        }

        if (t === '__INFER_DONE__') {
          finish();
          return;
        }
      } catch {}
    };

    es.addEventListener('end', finish);
    es.onerror = () => {};
  };






  const handleStartInfer = async () => {
    if (!selectedHistory || !selectedCheckpoint) return;

    setLogs('');
    setProgress(0);
    setDone(false);
    setRunning(true);

    // 1) First connect to the log stream (your backend requires the /train-stream + token query parameter)
    openStream(selectedHistory); // refer to backend: contentReference[oaicite:4]{index=4}:contentReference[oaicite:5]{index=5}

    // 2) Then trigger inference (the backend will write stdout to the queue and write __TRAIN_DONE__ at the end)
    const epoch = parseInt(selectedCheckpoint.replace('.pt', ''), 10);
    axios.post(START_INFER_API, {
      stage: 'stage2',
      history_id: selectedHistory,
      checkpoint_epoch: epoch
    }, {
      headers: { Authorization: `Bearer ${token}` },
      timeout: 0 // No timeout, let SSE detect completion
    }).then(() => {
      // Returns successfully (usually synchronously with DONE or later), no additional work is done here
    }).catch(err => {
      setMsg(err?.response?.data?.error || 'Start inference failed');
      setMsgOpen(true);
    });
  };

  // Auto scroll the log to the bottom
  useEffect(() => {
    if (logEndRef.current) logEndRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  useEffect(() => {
    return () => { if (esRef.current) esRef.current.close(); };
  }, []);

  return (
    <Box>
      <AppBar position="static" sx={{ 
        background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 25%, #90caf9 50%, #bbdefb 75%, #e3f2fd 100%)',
        borderBottom: '1px solid #1976d2',
        minHeight: '60px'
      }}>
        <Toolbar sx={{ display: 'flex', alignItems: 'center', py: 0.5, minHeight: '60px' }}>
          <Button onClick={() => navigate('/dashboard')}
            sx={{ color: 'white', fontWeight: 'bold', textTransform: 'none', fontSize: '1.2rem' }}>
            Dashboard
          </Button>
          
          {/* Progress bar in the center */}
          <Box sx={{ flexGrow: 1, display: 'flex', justifyContent: 'center' }}>
            <ProgressBar currentStage="train & infer" />
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar alt="User Avatar" src={avatar || undefined}
              sx={{ cursor: 'pointer', bgcolor: avatar ? 'transparent' : '#eee' }}
              onClick={() => navigate('/profile')} />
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

      <Box sx={{ p: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <Typography variant="h4" fontWeight="bold" gutterBottom>
            Infer Stage2 Parameters
          </Typography>
        </Box>

        <Box sx={{ maxWidth: 900, mx: 'auto' }}>
          <FormControl fullWidth sx={{ mb: 3 }}>
            <InputLabel id="history-label">History</InputLabel>
            <Select labelId="history-label" value={selectedHistory} label="History"
              onChange={e => setSelectedHistory(e.target.value)}>
              {histories.map(h => <MenuItem key={h} value={h}>{h}</MenuItem>)}
            </Select>
          </FormControl>

          <FormControl fullWidth sx={{ mb: 3 }}>
            <InputLabel id="checkpoint-label">Stage2 Checkpoint</InputLabel>
            <Select
              labelId="checkpoint-label"
              value={selectedCheckpoint}
              label="Stage2 Checkpoint"
              onChange={e => setSelectedCheckpoint(e.target.value)}
              disabled={!selectedHistory || checkpoints.length === 0}
            >
              {checkpoints.map(cp => <MenuItem key={cp} value={cp}>{cp}</MenuItem>)}
            </Select>
          </FormControl>

          {selectedCheckpoint && (
            <Typography textAlign="center" sx={{ mb: 2 }}>
              Selected file: {selectedCheckpoint}
            </Typography>
          )}

          <Paper variant="outlined" sx={{ p: 2, mb: 2, height: 260, overflow: 'auto', fontFamily: 'monospace', whiteSpace: 'pre-wrap' }}>
            {logs || 'wait inference...'}
            <div ref={logEndRef} />
          </Paper>

          <Box sx={{ mb: 2 }}>
            <Typography textAlign="center" variant="body1" gutterBottom>
              {running ? 'Inference is running...' : done ? 'Inference Progress: 100%' : `Inference Progress: ${progress}%`}
            </Typography>
            <LinearProgress variant={running ? 'indeterminate' : 'determinate'} value={running ? undefined : progress} />
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, flexWrap: 'wrap' }}>
            <Button variant="contained" size="large"
              sx={{ width: 200, height: 56, fontSize: '18px', fontWeight: 'bold' }}
              onClick={handleStartInfer}
              disabled={!selectedHistory || !selectedCheckpoint || running}>
              Start Stage2 Inference
            </Button>
            <Button variant="outlined" size="large"
              sx={{ width: 160, height: 56 }}
              onClick={() => setLogs('')}
              disabled={running}>
              Clear Log
            </Button>
            <Button variant="contained" size="large"
              sx={{ width: 200, height: 56, fontSize: '18px', fontWeight: 'bold' }}
              onClick={() => navigate('/TrainAndInfer')}
              disabled={running}>
              Back
            </Button>
            <Button variant="contained" size="large"
              sx={{ width: 200, height: 56, fontSize: '18px', fontWeight: 'bold' }}
              onClick={() => navigate('/output')}
              disabled={running}>
              Continue
            </Button>
          </Box>
        </Box>
      </Box>

      <Snackbar open={msgOpen} autoHideDuration={4000} onClose={() => setMsgOpen(false)}>
        <Alert severity="info" onClose={() => setMsgOpen(false)}>{msg}</Alert>
      </Snackbar>
    </Box>
  );
}

export default InferParameter;

