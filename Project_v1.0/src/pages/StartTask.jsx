import React, { useState, useEffect } from 'react';
import {
  Container, Typography, Box, Paper, LinearProgress, Grid, Button,
  AppBar, Toolbar, Avatar
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Logout from '../pages/Logout.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import SparkMD5 from 'spark-md5';


axios.defaults.headers.common.Authorization =
  `Bearer ${localStorage.getItem('token') || ''}`;

const CHUNK_SIZE = 50 * 1024 * 1024; 

export default function StartTask({ token: propToken }) {
  const navigate = useNavigate();

  const [tokenState, setTokenState] = useState(
    propToken || localStorage.getItem('token') || ''
  );
  const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');

  const [lrFiles, setLrFiles] = useState(null);
  const [hrFiles, setHrFiles] = useState(null);

  const [lrProgress, setLrProgress] = useState(0);
  const [hrProgress, setHrProgress] = useState(0);

  const [lrFolder, setLrFolder] = useState('');
  const [hrFolder, setHrFolder] = useState('');

  /* =============== auth and avatar =============== */
  useEffect(() => {
    if (!tokenState) return navigate('/login');
    axios.defaults.headers.common.Authorization = `Bearer ${tokenState}`;
  }, [tokenState, navigate]);

  useEffect(() => {
    (async () => {
      if (!tokenState) return;
      try {
        const { data } = await axios.get('/api/profile');
        setAvatar(data.avatarUrl || '');
        localStorage.setItem('avatar', data.avatarUrl || '');
      } catch (e) {
        console.error('fetch avatar failed', e);
      }
    })();
  }, [tokenState]);


  const getTopFolder = (files) =>
    files?.[0]?.webkitRelativePath?.split('/')?.[0] || files?.[0]?.name || '';

  const computeMD5 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      const spark = new SparkMD5.ArrayBuffer();
      let current = 0;
      const chunks = Math.ceil(file.size / CHUNK_SIZE);

      reader.onload = (e) => {
        spark.append(e.target.result);
        current++;
        current < chunks ? loadNext() : resolve(spark.end());
      };
      reader.onerror = reject;

      const loadNext = () => {
        const start = current * CHUNK_SIZE;
        const end = Math.min(file.size, start + CHUNK_SIZE);
        reader.readAsArrayBuffer(file.slice(start, end));
      };
      loadNext();
    });

  const createHistory = async () => {
    const { data } = await axios.post('/api/new-history');
    return data.history_id;
  };

  const uploadFile = async (file, folderType, historyId, setProgress, fileIndex, totalFiles, totalSize, uploadedSize, onChunkComplete) => {
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    const fileId = `${folderType}-${file.name}-${Date.now()}`;
    const md5 = await computeMD5(file);

    for (let idx = 0; idx < totalChunks; idx++) {
      const chunk = file.slice(idx * CHUNK_SIZE, Math.min(file.size, (idx + 1) * CHUNK_SIZE));
      const fd = new FormData();
      fd.append('historyId', historyId);
      fd.append('fileId', fileId);
      fd.append('fileName', file.name);
      fd.append('folderType', folderType);
      fd.append('chunkIndex', String(idx));
      fd.append('chunk', chunk);
      if (idx === totalChunks - 1) fd.append('md5', md5);

      await axios.post('/api/upload-chunk', fd);
      
      // Calculate progress based on actual bytes uploaded
      const currentChunkSize = chunk.size;
      const newUploadedSize = uploadedSize + currentChunkSize;
      const progress = Math.round((newUploadedSize / totalSize) * 100);
      
      // Update progress more frequently for smoother animation
      setProgress(progress);
      
      // Add a small delay to make progress visible
      await new Promise(resolve => setTimeout(resolve, 50));
      
      onChunkComplete && onChunkComplete(newUploadedSize);
    }

    await axios.post('/api/merge-chunks', {
      historyId,
      fileId,
      fileName: file.name,
      folderType,
      md5
    });
  };

  const uploadAll = async () => {
    try {
      const historyId = await createHistory();
      
      // Reset progress before starting
      setLrProgress(0);
      setHrProgress(0);
      
      // Calculate total sizes for accurate progress tracking
      const lrTotalSize = Array.from(lrFiles).reduce((sum, file) => sum + file.size, 0);
      const hrTotalSize = Array.from(hrFiles).reduce((sum, file) => sum + file.size, 0);
      
      let lrUploadedSize = 0;
      let hrUploadedSize = 0;
      
      // Upload LR files with progress tracking
      for (let i = 0; i < lrFiles.length; i++) {
        await uploadFile(
          lrFiles[i], 
          'lr', 
          historyId, 
          setLrProgress, 
          i, 
          lrFiles.length,
          lrTotalSize,
          lrUploadedSize,
          (newUploadedSize) => {
            lrUploadedSize = newUploadedSize;
          }
        );
      }
      
      // Upload HR files with progress tracking
      for (let i = 0; i < hrFiles.length; i++) {
        await uploadFile(
          hrFiles[i], 
          'hr', 
          historyId, 
          setHrProgress, 
          i, 
          hrFiles.length,
          hrTotalSize,
          hrUploadedSize,
          (newUploadedSize) => {
            hrUploadedSize = newUploadedSize;
          }
        );
      }
      
      // Ensure progress bars show 100% when complete
      setLrProgress(100);
      setHrProgress(100);
      
      alert('Upload finished!');
      navigate(`/preview?history_id=${historyId}`);
    } catch (e) {
      console.error(e);
      alert('Upload failed');
      setLrProgress(0);
      setHrProgress(0);
    }
  };

  const handleLrChange = (e) => {
    setLrFiles(e.target.files);
    setLrFolder(getTopFolder(e.target.files));
    setLrProgress(0);
  };
  const handleHrChange = (e) => {
    setHrFiles(e.target.files);
    setHrFolder(getTopFolder(e.target.files));
    setHrProgress(0);
  };
  const startUpload = () => {
    if (!lrFiles || !hrFiles) return alert('Please select LR and HR folders');
    uploadAll();
  };

  /* =============== UI =============== */
  return (
    <Box>
      <AppBar position="static" sx={{ 
        background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 25%, #90caf9 50%, #bbdefb 75%, #e3f2fd 100%)',
        borderBottom: '1px solid #1976d2',
        minHeight: '60px'
      }}>
        <Toolbar sx={{ display: 'flex', alignItems: 'center', py: 0.5, minHeight: '60px' }}>
          <Box sx={{ cursor: 'pointer' }} onClick={() => navigate('/dashboard')}>
            <Typography variant="h6" sx={{ fontWeight: 'bold', userSelect: 'none', color: 'white' }}>
              Dashboard
            </Typography>
          </Box>
          
          {/* Progress bar in the center */}
          <Box sx={{ flexGrow: 1, display: 'flex', justifyContent: 'center' }}>
            <ProgressBar currentStage="upload" />
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar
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
              {tokenState && <Logout token={tokenState} setToken={setTokenState} />}
            </Box>
          </Box>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ mt: 8 }}>
        <Typography variant="h3" align="center" gutterBottom>
          Upload TIFF Folders
        </Typography>

        <Grid container spacing={6} justifyContent="center" sx={{ mt: 6 }}>
          {[
            { title: 'Low Resolution Folder', files: lrFiles, folder: lrFolder, onChange: handleLrChange, progress: lrProgress },
            { title: 'High Resolution Folder', files: hrFiles, folder: hrFolder, onChange: handleHrChange, progress: hrProgress }
          ].map(({ title, folder, onChange, progress }, i) => (
            <Grid item xs={12} md={5} key={i}>
              <Paper elevation={8} sx={{ p: 5, minHeight: 300, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h5" gutterBottom>{title}</Typography>
                  <input
                    key={title}                
                    type="file"
                    webkitdirectory="true"
                    directory=""
                    multiple
                    onChange={onChange}
                  />
                  <Typography variant="body1" sx={{ mt: 2 }}>
                    {folder || 'No folder selected'}
                  </Typography>
                </Box>
                <Box sx={{ mt: 2 }}>
                  <Typography variant="body2" sx={{ mb: 1 }}>Upload Progress</Typography>
                  <LinearProgress variant="determinate" value={progress} />
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>

        <Box display="flex" justifyContent="center" gap={4} mt={8}>
          <Button
            variant="contained"
            size="large"
            sx={{ px: 6, py: 1.8, fontSize: '1.2rem' }}
            onClick={startUpload}
            disabled={!lrFiles || !hrFiles}
          >
            UPLOAD FILES
          </Button>
          <Button
            variant="outlined"
            size="large"
            sx={{ px: 6, py: 1.8, fontSize: '1.2rem', borderWidth: 2 }}
            onClick={() => navigate('/history')}
          >
            View History
          </Button>
        </Box>
      </Container>
    </Box>
  );
}
