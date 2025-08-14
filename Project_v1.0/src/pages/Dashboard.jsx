import React, { useEffect, useState } from 'react';
import {
   Box, Button, Typography, Container, Avatar, Card, CardContent,
   Grid, Paper, Divider, TextField, Stack, IconButton, Alert,
   CardActionArea                       
 } from '@mui/material';
import { 
  Home as HomeIcon,
  Person as PersonIcon,
  Logout as LogoutIcon,
  PhotoCamera as PhotoCameraIcon,
  Add as AddIcon,
  History as HistoryIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import Logout from '../pages/Logout.jsx';
import axios from 'axios';

const Dashboard = ({ token: propToken, setToken }) => {
  const navigate = useNavigate();
  const [token] = useState(() => propToken || localStorage.getItem('token') || '');
  const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');
  const [userData, setUserData] = useState({ username: '', email: '', organization: '' });
  const [historyData, setHistoryData] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Profile editing states
  const [showProfile, setShowProfile] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [profileForm, setProfileForm] = useState({ avatarUrl: '', username: '', email: '', organization: '', password: '' });
  const [profileError, setProfileError] = useState({});
  const [avatarFile, setAvatarFile] = useState(null);
  const fileInputRef = React.useRef(null);

  // Fetch user data and avatar
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const res = await axios.get('/api/profile', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const { username, email, organization, avatarUrl } = res.data;
        setUserData({ username, email, organization });
        setProfileForm({ avatarUrl, username, email, organization, password: '' });
        setAvatar(avatarUrl || '');
        localStorage.setItem('avatar', avatarUrl || '');
      } catch (err) {
        console.error("Failed to fetch user data:", err);
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchUserData();
  }, [token]);

  // Fetch history data
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await axios.get('/api/history', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setHistoryData(res.data || []);
      } catch (err) {
        console.error("Failed to fetch history:", err);
        setHistoryData([]);
      }
    };
    if (token) fetchHistory();
  }, [token]);

  const handleAvatarClick = () => fileInputRef.current?.click();
  
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatarFile(file);
      setAvatar(URL.createObjectURL(file));
    }
  };

  const validateProfile = () => {
    const errors = {};
    if (!profileForm.email.trim()) errors.email = 'Email is required';
    if (!profileForm.username.trim()) errors.username = 'Username is required';
    if (!profileForm.organization.trim()) errors.organization = 'Organization is required';
    if (profileForm.password && profileForm.password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }
    return errors;
  };

  const handleSaveProfile = async () => {
    const errors = validateProfile();
    if (Object.keys(errors).length > 0) {
      setProfileError(errors);
      return;
    }

    try {
      if (avatarFile) {
        const form = new FormData();
        form.append('avatar', avatarFile);
        form.append('email', profileForm.email);
        form.append('username', profileForm.username);
        form.append('organization', profileForm.organization);
        if (profileForm.password) form.append('password', profileForm.password);
        
        await axios.put('/api/profile', form, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } else {
        await axios.put('/api/profile', {
          email: profileForm.email,
          username: profileForm.username,
          organization: profileForm.organization,
          avatarUrl: profileForm.avatarUrl,
          password: profileForm.password || undefined
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      
      setUserData({ 
        username: profileForm.username, 
        email: profileForm.email, 
        organization: profileForm.organization 
      });
      setAvatar(profileForm.avatarUrl || '');
      localStorage.setItem('avatar', profileForm.avatarUrl || '');
      setEditMode(false);
      setProfileForm(prev => ({ ...prev, password: '' }));
      setAvatarFile(null);
      setProfileError({});
    } catch (err) {
      setProfileError({ save: err.response?.data?.error || 'Update failed' });
    }
  };

  const handleReuseModel = (historyItem) => {
    if (historyItem.preprocess_status === 'preprocessed') {
      navigate(`/preprocess?history_id=${historyItem.history_id}`);
    } else {
      navigate(`/preview?history_id=${historyItem.history_id}`);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Typography>Loading...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#f5f5f5' }}>
      {/* Left Sidebar */}
      <Paper 
        elevation={2} 
        sx={{ 
          width: 280, 
          background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 50%, #cbd5e1 100%)',
          color: '#334155',
          display: 'flex',
          flexDirection: 'column',
          borderRight: '1px solid #e2e8f0'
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
            {userData.username?.charAt(0)?.toUpperCase()}
          </Avatar>
          <Typography variant="h6" sx={{ mb: 0.5, color: '#1e293b', fontWeight: 600 }}>
            Hello, {userData.username}
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748b' }}>
            {userData.organization}
          </Typography>
        </Box>

        <Divider sx={{ bgcolor: '#cbd5e1' }} />

        {/* Navigation Buttons */}
        <Box sx={{ p: 2, flexGrow: 1 }}>
          <Button
            fullWidth
            startIcon={<HomeIcon />}
            onClick={() => setShowProfile(false)}
            sx={{
              justifyContent: 'flex-start',
              color: !showProfile ? '#1e293b' : '#64748b',
              bgcolor: !showProfile ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
              mb: 1,
              fontWeight: !showProfile ? 600 : 400,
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
            onClick={() => setShowProfile(true)}
            sx={{
              justifyContent: 'flex-start',
              color: showProfile ? '#1e293b' : '#64748b',
              bgcolor: showProfile ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
              mb: 1,
              fontWeight: showProfile ? 600 : 400,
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

      {/* Main Content Area */}
      <Box sx={{ flexGrow: 1, p: 3 }}>
        {!showProfile ? (
          // Dashboard Content
          <Box>
            <Typography 
              variant="h4" 
              sx={{ 
                mb: 3, 
                color: '#1976d2', 
                fontWeight: 600,
                textAlign: 'center'
              }}
            >
              Dashboard
            </Typography>

            {/* Start New Task Button */}
            {/* <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
              <Paper 
                elevation={3} 
                sx={{ 
                  p: 2.5, 
                  px: 4,
                  background: 'linear-gradient(135deg, #667eea 0%,rgb(170, 204, 241) 100%)',
                  color: 'white',
                  cursor: 'pointer',
                  borderRadius: 3,
                  maxWidth: 400,
                  width: '100%',
                  transition: 'all 0.3s ease',
                  '&:hover': { 
                    transform: 'translateY(-2px)',
                    boxShadow: '0 8px 25px rgba(102, 126, 234, 0.4)',
                    background: 'linear-gradient(135deg, #5a6fd8 0%,rgb(141, 182, 229) 100%)',
                    '& .flash-effect': {
                      opacity: 1,
                      transform: 'scale(1.05)'
                    }
                  }
                }}
                onClick={() => navigate('/start')}
              >
                <Box sx={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  gap: 2,
                  position: 'relative',
                  overflow: 'hidden'
                }}>
                  <Box 
                    className="flash-effect"
                    sx={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      background: 'linear-gradient(45deg, transparent 30%, rgba(255,255,255,0.1) 50%, transparent 70%)',
                      opacity: 0,
                      transform: 'scale(1)',
                      transition: 'all 0.3s ease',
                      pointerEvents: 'none'
                    }}
                  />
                  
                  <AddIcon sx={{ 
                    fontSize: 32,
                    filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))'
                  }} />
                  <Typography 
                    variant="h6" 
                    sx={{ 
                      fontWeight: 600,
                      textShadow: '0 2px 4px rgba(0,0,0,0.2)',
                      letterSpacing: '0.5px'
                    }}
                  >
                    Start a new SR task
                  </Typography>
                  <button 
                    variant="h6"
                    onClick={() => navigate('/history')} 
                    sx={{ 
                      fontWeight: 600,
                      textShadow: '0 2px 4px rgba(0,0,0,0.2)',
                      letterSpacing: '0.5px'
                    }}
                  >
                    View History
                  </button>
                </Box>
              </Paper>
            </Box> */}
            {/* Action Cards (centered) */}
            {/* <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3,alignItems: 'center',minHeight: '100vh' }}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={2.5}
                alignItems="center"
                justifyContent="center"
                sx={{ width: '100%' }}
              >
                <Card
                  elevation={3}
                  sx={{
                    borderRadius: 3,
                    maxWidth: 420,
                    width: '100%',
                    background: 'linear-gradient(135deg, #667eea 0%, rgb(170, 204, 241) 100%)',
                    color: 'white',
                  }}
                >
                  <CardActionArea
                    onClick={() => navigate('/start')}
                    sx={{
                      p: 2.5,
                      px: 4,
                      transition: 'all 0.3s ease',
                      position: 'relative',
                      overflow: 'hidden',
                      '&:hover': {
                        transform: 'translateY(-2px)',
                        boxShadow: '0 8px 25px rgba(102,126,234,0.4)',
                        background: 'linear-gradient(135deg, #5a6fd8 0%, rgb(141, 182, 229) 100%)'
                      }
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                      <AddIcon sx={{ fontSize: 32, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' }} />
                      <Typography
                        variant="h6"
                        sx={{ fontWeight: 600, textShadow: '0 2px 4px rgba(0,0,0,0.2)', letterSpacing: '0.5px' }}
                      >
                        Start a new SR task
                      </Typography>
                    </Box>
                  </CardActionArea>
                </Card>

                <Card
                  elevation={3}
                  sx={{
                    borderRadius: 3,
                    maxWidth: 420,
                    width: '100%',
                    background: 'linear-gradient(135deg, #667eea 0%, rgb(170, 204, 241) 100%)',
                    color: 'white',
                  }}
                >
                  <CardActionArea
                    onClick={() => navigate('/history')}
                    sx={{
                      p: 2.5,
                      px: 4,
                      transition: 'all 0.3s ease',
                      position: 'relative',
                      overflow: 'hidden',
                      '&:hover': {
                        transform: 'translateY(-2px)',
                        boxShadow: '0 8px 25px rgba(102,126,234,0.4)',
                        background: 'linear-gradient(135deg, #5a6fd8 0%, rgb(141, 182, 229) 100%)'
                      }
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                      <HistoryIcon sx={{ fontSize: 32, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' }} />
                      <Typography
                        variant="h6"
                        sx={{ fontWeight: 600, textShadow: '0 2px 4px rgba(0,0,0,0.2)', letterSpacing: '0.5px' }}
                      >
                        View History
                      </Typography>
                    </Box>
                  </CardActionArea>
                </Card>
              </Stack>
            </Box> */}

            <Box
              sx={{
                minHeight: '100vh',          
                display: 'flex',             
                flexDirection: 'column',     
                alignItems: 'center',        
                mt: 10,   
                gap: 5                        
              }}
            >
              <Card
                elevation={3}
                sx={{
                  borderRadius: 3,
                  maxWidth: 420,
                  width: '100%',
                  background: 'linear-gradient(135deg, #667eea 0%, rgb(170, 204, 241) 100%)',
                  color: 'white',
                }}
                onClick={() => navigate('/start')}
              >
                <CardActionArea sx={{ p: 2.5, px: 4 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                    <AddIcon sx={{ fontSize: 32, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' }} />
                    <Typography variant="h6" sx={{ fontWeight: 600, textShadow: '0 2px 4px rgba(0,0,0,0.2)', letterSpacing: '0.5px' }}>
                      Start a new SR task
                    </Typography>
                  </Box>
                </CardActionArea>
              </Card>

              <Card
                elevation={3}
                sx={{
                  borderRadius: 3,
                  maxWidth: 420,
                  width: '100%',
                  background: 'linear-gradient(135deg, #667eea 0%, rgb(170, 204, 241) 100%)',
                  color: 'white',
                }}
                onClick={() => navigate('/history')}
              >
                <CardActionArea sx={{ p: 2.5, px: 4 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                    <HistoryIcon sx={{ fontSize: 32, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' }} />
                    <Typography variant="h6" sx={{ fontWeight: 600, textShadow: '0 2px 4px rgba(0,0,0,0.2)', letterSpacing: '0.5px' }}>
                      View History
                    </Typography>
                  </Box>
                </CardActionArea>
              </Card>
            </Box>

            {/* History Section */}
            {/* <Box sx={{ mb: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h5" sx={{ color: '#333', fontWeight: 600 }}>
                  History
                </Typography>
                <Button
                  variant="outlined"
                  startIcon={<HistoryIcon />}
                  onClick={() => navigate('/history')}
                  sx={{ color: '#1976d2', borderColor: '#1976d2' }}
                >
                  View all History
                </Button>
              </Box>

              <Grid container spacing={2}>
                {historyData.slice(0, 6).map((item, index) => (
                  <Grid item xs={12} sm={6} md={4} key={item.history_id || index}>
                    <Card 
                      elevation={2} 
                      sx={{ 
                        height: '100%',
                        '&:hover': { elevation: 4 }
                      }}
                    >
                      <CardContent>
                        <Typography variant="h6" sx={{ mb: 1, color: '#1976d2' }}>
                          ID: {item.history_id}
                        </Typography>
                        <Typography variant="body2" sx={{ mb: 1, color: '#666' }}>
                          Preprocess: {item.preprocess_status || 'N/A'}
                        </Typography>
                        <Typography variant="body2" sx={{ mb: 2, color: '#666' }}>
                          Created: {item.createtime || 'N/A'}
                        </Typography>
                        <Button
                          variant="outlined"
                          size="small"
                          fullWidth
                          onClick={() => handleReuseModel(item)}
                          sx={{ 
                            bgcolor: '#ffffff',
                            borderColor: '#90caf9',
                            borderWidth: 2,
                            color: '#1976d2',
                            fontWeight: 'normal',
                            fontSize: '0.9rem',
                            textTransform: 'uppercase',
                            '&:hover': { 
                              bgcolor: '#ffffff',
                              borderColor: '#1976d2',
                              borderWidth: 2
                            }
                          }}
                        >
                          USE THIS MODEL
                        </Button>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Box> */}
          </Box>
        ) : (
          // Profile Content
          <Box>
            <Typography 
              variant="h4" 
              sx={{ 
                mb: 3, 
                color: '#1976d2', 
                fontWeight: 600,
                textAlign: 'center'
              }}
            >
              Profile
            </Typography>

            <Paper elevation={2} sx={{ p: 4, maxWidth: 500 }}>
              {!editMode ? (
                // Read-only view
                <Box sx={{ textAlign: 'center' }}>
                  <Avatar
                    src={avatar}
                    sx={{ 
                      width: 120, 
                      height: 120, 
                      mx: 'auto', 
                      mb: 2,
                      bgcolor: avatar ? 'transparent' : '#e0e0e0',
                      fontSize: '3rem'
                    }}
                  >
                    {userData.username?.charAt(0)?.toUpperCase()}
                  </Avatar>
                  <Typography variant="h5" gutterBottom>
                    {userData.username}
                  </Typography>
                  <Typography variant="body1" sx={{ mb: 1 }}>
                    Email: {userData.email}
                  </Typography>
                  <Typography variant="body1" sx={{ mb: 3 }}>
                    Organization: {userData.organization}
                  </Typography>

                  <Button
                    variant="contained"
                    fullWidth
                    onClick={() => setEditMode(true)}
                    sx={{ 
                      bgcolor: '#1976d2',
                      '&:hover': { bgcolor: '#1565c0' }
                    }}
                  >
                    Edit Profile
                  </Button>
                </Box>
              ) : (
                // Edit view
                <Stack spacing={3}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Avatar
                      src={avatar}
                      sx={{ 
                        width: 120, 
                        height: 120, 
                        mx: 'auto', 
                        mb: 1,
                        bgcolor: avatar ? 'transparent' : '#e0e0e0',
                        fontSize: '3rem'
                      }}
                    />
                    <input
                      type="file"
                      accept="image/*"
                      ref={fileInputRef}
                      hidden
                      onChange={handleFileChange}
                    />
                    <IconButton onClick={handleAvatarClick} sx={{ color: '#1976d2' }}>
                      <PhotoCameraIcon />
                    </IconButton>
                  </Box>

                  <TextField
                    label="Avatar url"
                    fullWidth
                    value={profileForm.avatarUrl}
                    error={!!profileError.avatarUrl}
                    helperText={profileError.avatarUrl}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, avatarUrl: e.target.value }))}
                  />

                  <TextField
                    label="Username"
                    fullWidth
                    value={profileForm.username}
                    error={!!profileError.username}
                    helperText={profileError.username}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, username: e.target.value }))}
                  />

                  <TextField
                    label="Email"
                    fullWidth
                    value={profileForm.email}
                    error={!!profileError.email}
                    helperText={profileError.email}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, email: e.target.value }))}
                  />

                  <TextField
                    label="Organization"
                    fullWidth
                    value={profileForm.organization}
                    error={!!profileError.organization}
                    helperText={profileError.organization}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, organization: e.target.value }))}
                  />

                  <TextField
                    label="New Password (leave blank to keep current)"
                    type="password"
                    fullWidth
                    value={profileForm.password}
                    error={!!profileError.password}
                    helperText={profileError.password}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, password: e.target.value }))}
                  />

                  {profileError.save && (
                    <Alert severity="error">{profileError.save}</Alert>
                  )}

                  <Stack direction="row" spacing={2}>
                    <Button
                      variant="contained"
                      onClick={handleSaveProfile}
                      sx={{ 
                        bgcolor: '#1976d2',
                        '&:hover': { bgcolor: '#1565c0' }
                      }}
                    >
                      Save
                    </Button>
                    <Button
                      variant="outlined"
                      onClick={() => {
                        setEditMode(false);
                        setProfileForm({ avatarUrl: avatar, ...userData, password: '' });
                        setProfileError({});
                        setAvatarFile(null);
                      }}
                    >
                      Cancel
                    </Button>
                  </Stack>
                </Stack>
              )}
            </Paper>
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default Dashboard;
