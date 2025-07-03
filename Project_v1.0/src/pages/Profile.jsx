import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  AppBar, Toolbar, Typography,
  Box, TextField, Button, Stack,
  Avatar, IconButton, Drawer, List,
  ListItemButton, ListItemIcon, ListItemText, Divider
} from '@mui/material';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import MenuIcon from '@mui/icons-material/Menu';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PersonIcon from '@mui/icons-material/Person';
import Logout from '../pages/Logout.jsx';

const validateEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const drawerWidth = 240;

export default function Profile({ token: propToken, setToken }) {
  const navigate = useNavigate();
  const [token] = useState(() => propToken || localStorage.getItem('token') || '');
  const [open, setOpen] = useState(false);

  /* -------- 表单字段 & 状态 -------- */
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [organization, setOrganization] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState({});
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [avatarFile, setAvatarFile] = useState(null);
  const fileInputRef = useRef(null);

  /* -------- 拉取资料 -------- */
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data } = await axios.get('http://localhost:5005/api/profile', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setEmail(data.email);
        setUsername(data.username);
        setOrganization(data.organization);
        setAvatarUrl(data.avatarUrl || '');
      } catch {
        navigate('/login');
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchProfile();
  }, [token, navigate]);

  /* -------- 校验 -------- */
  const validate = () => {
    const e = {};
    if (!email.trim()) e.email = 'Email is required';
    else if (!validateEmail(email)) e.email = 'Invalid email';
    if (!username.trim()) e.username = 'Username is required';
    if (!organization.trim()) e.organization = 'Organization is required';
    if (password && password.length < 6) e.password = 'Password must be at least 6 characters';
    return e;
  };

  /* -------- 保存 -------- */
  const handleSave = async () => {
    const e = validate();
    if (Object.keys(e).length) return setError(e);
    try {
      const form = new FormData();
      form.append('email', email);
      form.append('username', username);
      form.append('organization', organization);
      if (avatarFile) form.append('avatar', avatarFile);
      if (password) form.append('password', password);
      await axios.put('http://localhost:5005/api/profile', form, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setEditMode(false);
      setPassword('');
      setAvatarFile(null);
    } catch (err) {
      setError({ save: err.response?.data?.error || 'Update failed' });
    }
  };

  /* -------- 头像 -------- */
  const handleAvatarClick = () => fileInputRef.current?.click();
  const handleFileChange  = e => {
    const file = e.target.files[0];
    if (file) {
      setAvatarFile(file);
      setAvatarUrl(URL.createObjectURL(file));
    }
  };

  if (loading) return <Typography align="center" sx={{ mt: 10 }}>Loading…</Typography>;

  return (
    <Box sx={{ display: 'flex' }}>
      {/* —— 侧边栏 —— */}
      <Drawer
        variant="persistent"
        open={open}
        onClose={() => setOpen(false)}
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          '& .MuiDrawer-paper': { width: drawerWidth, boxSizing: 'border-box' },
        }}
        PaperProps={{ role: 'navigation', 'aria-label': 'Main navigation' }}
      >
        <Toolbar sx={{ justifyContent: 'flex-end' }}>
          <IconButton onClick={() => setOpen(false)} aria-label="Close sidebar">
            <ChevronLeftIcon />
          </IconButton>
        </Toolbar>
        <Divider />
        <List>
          <ListItemButton component="a" href="/dashboard" aria-current="false">
            <ListItemIcon><DashboardIcon/></ListItemIcon>
            <ListItemText primary="Dashboard" />
          </ListItemButton>
          <ListItemButton selected aria-current="page">
            <ListItemIcon><PersonIcon/></ListItemIcon>
            <ListItemText primary="Profile" />
          </ListItemButton>
        </List>
      </Drawer>

      {/* —— 主区域 —— */}
      <Box sx={{ flexGrow: 1 }}>
        <AppBar position="fixed" sx={{ ml: open ? `${drawerWidth}px` : 0 }}>
          <Toolbar>
            {!open && (
              <IconButton edge="start" onClick={() => setOpen(true)} aria-label="Open sidebar" sx={{ mr: 2 }}>
                <MenuIcon />
              </IconButton>
            )}
            <Typography variant="h6" sx={{ flexGrow: 1 }}>Profile</Typography>
            {token && <Logout token={token} setToken={setToken} />}
          </Toolbar>
        </AppBar>

        <Box component="main" sx={{ mt: 8, px: 3, display: 'flex', justifyContent: 'center' }}>
          <Box sx={{ width: 400, p: 4, border: '1px solid #ddd', borderRadius: 2, boxShadow: 3, bgcolor: '#fafafa' }}>
            {/* —— 只读视图 —— */}
            {!editMode ? (
              <>
                <Avatar src={avatarUrl} alt={username} sx={{ width: 120, height: 120, mx: 'auto', mb: 2 }}>
                  {username.charAt(0).toUpperCase()}
                </Avatar>
                <Typography variant="h5" gutterBottom align="center">{username}</Typography>
                <Typography>Email: {email}</Typography>
                <Typography>Organization: {organization}</Typography>
                <Button fullWidth variant="contained" sx={{ mt: 3 }} onClick={() => setEditMode(true)}>
                  Edit
                </Button>
              </>
            ) : (
              <Stack spacing={2}>
                <Box sx={{ textAlign: 'center' }}>
                  <Avatar src={avatarUrl} sx={{ width: 120, height: 120, mx: 'auto', mb: 1 }}/>
                  <input type="file" accept="image/*" ref={fileInputRef} hidden onChange={handleFileChange}/>
                  <IconButton onClick={handleAvatarClick}><PhotoCameraIcon/></IconButton>
                  <TextField label="Avatar URL" fullWidth sx={{ mt: 1 }} value={avatarUrl}
                             onChange={e => setAvatarUrl(e.target.value)} />
                </Box>
                <TextField label="Email" fullWidth value={email}
                           error={!!error.email} helperText={error.email}
                           onChange={e => setEmail(e.target.value)} />
                <TextField label="Username" fullWidth value={username}
                           error={!!error.username} helperText={error.username}
                           onChange={e => setUsername(e.target.value)} />
                <TextField label="Organization" fullWidth value={organization}
                           error={!!error.organization} helperText={error.organization}
                           onChange={e => setOrganization(e.target.value)} />
                <TextField label="New Password (leave blank to keep current)" type="password" fullWidth
                           value={password} error={!!error.password} helperText={error.password}
                           onChange={e => setPassword(e.target.value)} />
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
    </Box>
  );
}
