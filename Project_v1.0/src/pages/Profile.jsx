// src/components/Profile.jsx
import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  AppBar, Toolbar, Typography,
  Box, TextField, Button, Stack,
  Avatar, IconButton, Drawer, List,
  ListItemButton, ListItemIcon, ListItemText,
  CssBaseline
} from '@mui/material';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import DashboardIcon from '@mui/icons-material/Dashboard';
import AccessibilityIcon from '@mui/icons-material/Accessibility';
import MenuIcon from '@mui/icons-material/Menu';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import Logout from '../pages/Logout.jsx';
import ProgressBar from '../components/ProgressBar.jsx';

const validateEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const drawerWidth = 240;

function Profile({ token: propToken, setToken }) {
  const navigate = useNavigate();
  const [token] = useState(() => propToken || localStorage.getItem('token') || '');

  /* -------- drawer toggle -------- */
  const [open, setOpen] = useState(false);
  const toggleDrawer = () => setOpen((prev) => !prev);

  /* -------- form fields -------- */
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [organization, setOrganization] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [password, setPassword] = useState('');

  /* -------- other states -------- */
  const [error, setError] = useState({});
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [avatarFile, setAvatarFile] = useState(null);
  const fileInputRef = useRef(null);

  /* -------- fetch profile -------- */
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data } = await axios.get('/api/profile', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setEmail(data.email);
        setUsername(data.username);
        setOrganization(data.organization);
        setAvatarUrl(data.avatarUrl || '');
      } catch (err) {
        console.error(err);
        navigate('/login');
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchProfile();
  }, [token, navigate]);

  /* -------- validate -------- */
  const validate = () => {
    const e = {};
    if (!email.trim()) e.email = 'Email is required';
    else if (!validateEmail(email)) e.email = 'Invalid email';
    if (!username.trim()) e.username = 'Username is required';
    if (!organization.trim()) e.organization = 'Organization is required';
    if (password && password.length < 6) {
      e.password = 'Password must be at least 6 characters';
    }
    return e;
  };

  /* -------- save -------- */
  const handleSave = async () => {
    const e = validate();
    if (Object.keys(e).length) return setError(e);

    try {
      if (avatarFile) {
        const form = new FormData();
        form.append('avatar', avatarFile);
        form.append('email', email);
        form.append('username', username);
        form.append('organization', organization);
        form.append('password', password);
        await axios.put('/api/profile', form, {
          headers: { Authorization: `Bearer ${token}` },
        });
      } else {
        await axios.put(
          '/api/profile',
          { email, username, organization, avatarUrl, password },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }
      setEditMode(false);
      setPassword('');
      setAvatarFile(null);
    } catch (err) {
      setError({ save: err.response?.data?.error || 'Update failed' });
    }
  };

  /* -------- avatar selection -------- */
  const handleAvatarClick = () => fileInputRef.current?.click();
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatarFile(file);
      setAvatarUrl(URL.createObjectURL(file));
    }
  };

  if (loading) {
    return <Typography align="center" sx={{ mt: 10 }}>Loading…</Typography>;
  }

  return (
    <Box sx={{ display: 'flex' }}>
      <CssBaseline />

      {/* —— AppBar —— */}
      <AppBar
        position="fixed"
        sx={{
          background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 25%, #90caf9 50%, #bbdefb 75%, #e3f2fd 100%)',
          borderBottom: '1px solid #1976d2',
          minHeight: '60px',
          zIndex: (theme) => theme.zIndex.drawer + 1,
          ml: open ? drawerWidth : 0,
          transition: (theme) =>
            theme.transitions.create(['margin', 'width'], {
              easing: theme.transitions.easing.sharp,
              duration: theme.transitions.duration.leavingScreen,
            }),
        }}
      >
        <Toolbar sx={{ display: 'flex', alignItems: 'center', py: 0.5, minHeight: '60px' }}>
          {/* drawer toggle button */}
          <IconButton
            color="inherit"
            edge="start"
            onClick={toggleDrawer}
            sx={{ mr: 2 }}
          >
            {open ? <ChevronLeftIcon /> : <MenuIcon />}
          </IconButton>

          <Typography variant="h6" sx={{ color: 'white', flexGrow: 1 }}>Profile</Typography>
          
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
        </Toolbar>
      </AppBar>

      {/* —— Persistent Drawer —— */}
      <Drawer
        variant="persistent"
        anchor="left"
        open={open}
        sx={{
          width: drawerWidth,
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            boxSizing: 'border-box',
          },
        }}
      >
        <Toolbar />
        <List>
          <ListItemButton onClick={() => navigate('/dashboard')}>
            <ListItemIcon><DashboardIcon /></ListItemIcon>
            <ListItemText primary="Dashboard" />
          </ListItemButton>
          {/* <ListItemButton onClick={() => navigate('/accessibility')}>
            <ListItemIcon><AccessibilityIcon /></ListItemIcon>
            <ListItemText primary="Accessibility" />
          </ListItemButton> */}
        </List>
      </Drawer>

      {/* —— main content area —— */}
      <Box component="main" sx={{
        flexGrow: 1,
        p: 3,
        ml: open ? `${drawerWidth}px` : 0,
        transition: (theme) => theme.transitions.create('margin', {
          easing: theme.transitions.easing.sharp,
          duration: theme.transitions.duration.leavingScreen,
        }),
      }}>
        <Toolbar />

        <Box sx={{ width: 400, p: 4, border: '1px solid #ddd', borderRadius: 2, boxShadow: 3, bgcolor: '#fafafa' }}>
          {/* ---------- read-only view ---------- */}
          {!editMode && (
            <>
              <Avatar src={avatarUrl} alt={username}
                      sx={{ width: 120, height: 120, mx: 'auto', mb: 2 }}>
                {username.charAt(0).toUpperCase()}
              </Avatar>
              <Typography variant="h5" gutterBottom align="center">{username}</Typography>
              <Typography>Email: {email}</Typography>
              <Typography>Organization: {organization}</Typography>

              <Button fullWidth variant="contained" sx={{ mt: 3 }}
                      onClick={() => setEditMode(true)}>
                Edit
              </Button>
            </>
          )}

          {/* ---------- edit view ---------- */}
          {editMode && (
            <Stack spacing={2}>
              <Box sx={{ textAlign: 'center' }}>
                <Avatar src={avatarUrl}
                        sx={{ width: 120, height: 120, mx: 'auto', mb: 1 }} />
                <input type="file" accept="image/*"
                       ref={fileInputRef} hidden onChange={handleFileChange} />
                <IconButton onClick={handleAvatarClick}><PhotoCameraIcon /></IconButton>
                <TextField label="Avatar URL" fullWidth sx={{ mt: 1 }}
                           value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} />
              </Box>

              <TextField label="Email" fullWidth value={email}
                         error={!!error.email} helperText={error.email}
                         onChange={(e) => setEmail(e.target.value)} />
              <TextField label="Username" fullWidth value={username}
                         error={!!error.username} helperText={error.username}
                         onChange={(e) => setUsername(e.target.value)} />
              <TextField label="Organization" fullWidth value={organization}
                         error={!!error.organization} helperText={error.organization}
                         onChange={(e) => setOrganization(e.target.value)} />
              <TextField
                label="New Password (leave blank to keep current)"
                type="password"
                fullWidth
                value={password}
                error={!!error.password}
                helperText={error.password}
                onChange={e => setPassword(e.target.value)}
              />

              {error.save && <Typography color="error">{error.save}</Typography>}

              <Stack direction="row" spacing={2} justifyContent="center">
                <Button variant="contained" onClick={handleSave}>Save</Button>
                <Button variant="outlined" onClick={() => setEditMode(false)}>Cancel</Button>
              </Stack>
            </Stack>
          )}
        </Box>
      </Box>
    </Box>
  );
}

export default Profile;
