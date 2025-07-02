// import { useEffect, useState } from 'react';
// import { useNavigate, useLocation, Link } from 'react-router-dom';
// import Logout from '../pages/Logout.jsx';
// import {
//   AppBar,
//   Toolbar,
//   Typography,
//   Container,
//   Box,
//   Avatar,
//   Drawer,
//   List,
//   ListItemButton,
//   ListItemText,
//   TextField,
//   Button,
//   Stack,
// } from '@mui/material';

// // —— 假资料 ——
// const FALLBACK_PROFILE = {
//   username: 'Linxuan Zhong',
//   email: 'linxuan@example.com',
//   password: 'P@ssw0rd!', 
//   organization: 'UNSW',
//   avatarUrl: 'https://i.pravatar.cc/150?img=3',
// };

// function Profile({ token: propToken, setToken }) {
//   const navigate = useNavigate();
//   const location = useLocation();

//   // token 统一来源：props > localStorage > ''
//   const [token, setLocalToken] = useState(() =>
//     propToken || localStorage.getItem('token') || ''
//   );

//   // Profile 数据
//   const [profile, setProfile] = useState(null);

//   // edit mode
//   const [editMode, setEditMode] = useState(false);
//   const [editedProfile, setEditedProfile] = useState(null);

//   // 模拟拉取 Profile（后续替换为真实 API 调用）
//   const fetchProfile = async () => {
//     setProfile(FALLBACK_PROFILE);
//   };

//   // token 变化时刷新 Profile
//   useEffect(() => {
//     localStorage.setItem('token', token);
//     fetchProfile();
//   }, [token]);

//   // 侧边栏菜单 => label + path
//   const menuItems = [
//     { label: 'Dashboard', path: '/dashboard' },
//     { label: 'Accessibility', path: '/accessibility' },
//   ];

//   /* ---------- 事件处理 ---------- */
//   const handleEdit = () => {
//     setEditedProfile({ ...profile });
//     setEditMode(true);
//   };

//   const handleChange = (field) => (e) => {
//     setEditedProfile((prev) => ({ ...prev, [field]: e.target.value }));
//   };

//   const handleSave = () => {
//     setProfile(editedProfile);
//     setEditMode(false);
//   };

//   const handleCancel = () => setEditMode(false);

//   return (
//     <Box sx={{ display: 'flex' }}>
//       {/* 顶栏 */}
//       <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1, bgcolor: '#333' }}>
//         <Toolbar>
//           <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 'bold' }}>
//             Profile
//           </Typography>
//           {/* {token && <Logout token={token} setToken={setToken} />} */}
//           <Logout token={token} setToken={setToken} />
//         </Toolbar>
//       </AppBar>

//       {/* 侧边栏 */}
//       <Drawer
//         variant="permanent"
//         sx={{
//           width: 200,
//           flexShrink: 0,
//           '& .MuiDrawer-paper': {
//             width: 200,
//             boxSizing: 'border-box',
//             borderRight: '1px solid #e0e0e0',
//           },
//         }}
//       >
//         <Toolbar />
//         <List>
//           {menuItems.map(({ label, path }) => (
//             <ListItemButton
//               key={label}
//               component={Link}
//               to={path}
//               selected={location.pathname === path}
//               sx={{ pl: 3 }}
//             >
//               <ListItemText primary={label} />
//             </ListItemButton>
//           ))}
//         </List>
//       </Drawer>

//       {/* 主内容区 */}
//       <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
//         <Toolbar />
//         <Container maxWidth="md">
//           {profile ? (
//             <Box
//               sx={{
//                 maxWidth: 700,
//                 mx: 'auto',
//                 display: 'flex',
//                 flexDirection: 'column',
//                 alignItems: 'center',
//                 gap: 3,
//                 p: 5,
//                 borderRadius: 2,
//                 boxShadow: 4,
//                 bgcolor: '#fafafa',
//               }}
//             >
//               <Avatar src={profile.avatarUrl} alt={profile.username} sx={{ width: 128, height: 128 }} />

//               {editMode ? (
//                 <Stack spacing={2} sx={{ width: '100%', maxWidth: 500 }}>
//                   <TextField label="Name" value={editedProfile.username} onChange={handleChange('username')} fullWidth />
//                   <TextField label="Email" value={editedProfile.email} onChange={handleChange('email')} fullWidth />
//                   <TextField label="Organization" value={editedProfile.organization} onChange={handleChange('organization')} fullWidth />
//                   <TextField label="Password" value={editedProfile.password} onChange={handleChange('password')} type="password" fullWidth />
//                   <Stack direction="row" spacing={2} justifyContent="center">
//                     <Button variant="contained" onClick={handleSave}>Save</Button>
//                     <Button variant="outlined" onClick={handleCancel}>Cancel</Button>
//                   </Stack>
//                 </Stack>
//               ) : (
//                 <>
//                   <Typography variant="h4" sx={{ fontWeight: 'bold' }}>{profile.username}</Typography>
//                   <Typography variant="body1" color="text.secondary">Email: {profile.email}</Typography>
//                   <Typography variant="body1" color="text.secondary">Organization: {profile.organization}</Typography>
//                   <Typography variant="body1" color="text.secondary">Password: {'*'.repeat(profile.password.length)}</Typography>
//                   <Button variant="contained" sx={{ mt: 2 }} onClick={handleEdit}>Edit</Button>
//                 </>
//               )}
//             </Box>
//           ) : (
//             <Typography align="center" sx={{ mt: 4 }}>Loading profile…</Typography>
//           )}
//         </Container>
//       </Box>
//     </Box>
//   );
// }

// export default Profile;


// src/components/Profile.jsx
import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  AppBar, Toolbar, Typography,
  Box, TextField, Button, Stack,
  Avatar, IconButton
} from '@mui/material';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import Logout from '../pages/Logout.jsx';

const validateEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

function Profile({ token: propToken, setTokenFn }) {
  const navigate = useNavigate();
  const [token] = useState(() => propToken || localStorage.getItem('token') || '');

  // ------- 表单字段 -------
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [organization, setOrganization] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [error, setError] = useState({});
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [avatarFile, setAvatarFile] = useState(null);      // 本地选中的文件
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
      } catch (err) {
        console.error(err);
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

    if (editMode) {
      if (!password.trim()) e.password = 'Password is required';
      if (!confirmPassword.trim()) e.confirmPassword = 'Please confirm password';
      else if (password !== confirmPassword) e.confirmPassword = 'Passwords do not match';
    }
    return e;
  };

  /* -------- 保存 -------- */
  const handleSave = async () => {
    const e = validate();
    if (Object.keys(e).length) return setError(e);

    try {
      // 若选了本地文件 → 用 multipart/form-data；否则走普通 JSON
      if (avatarFile) {
        const form = new FormData();
        form.append('avatar', avatarFile);
        form.append('email', email);
        form.append('username', username);
        form.append('organization', organization);
        form.append('password', password);
        await axios.put('http://localhost:5005/api/profile', form, {
          headers: { Authorization: `Bearer ${token}` },
        });
      } else {
        await axios.put(
          'http://localhost:5005/api/profile',
          { email, username, organization, avatarUrl, password },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }
      setEditMode(false);
      setPassword('');               // 清空敏感字段
      setConfirmPassword('');
      setAvatarFile(null);
    } catch (err) {
      setError({ save: err.response?.data?.error || 'Update failed' });
    }
  };

  /* -------- 头像选择 -------- */
  const handleAvatarClick = () => fileInputRef.current?.click();
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatarFile(file);
      setAvatarUrl(URL.createObjectURL(file)); // 本地预览
    }
  };

  if (loading) return <Typography align="center" sx={{ mt: 10 }}>Loading…</Typography>;

  return (
    <>
      <AppBar position="fixed">
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>Profile</Typography>
          <Logout token={token} setToken={setTokenFn} />
        </Toolbar>
      </AppBar>

      <Box component="main" sx={{ mt: 10, display: 'flex', justifyContent: 'center' }}>
        <Box sx={{ width: 400, p: 4, border: '1px solid #ddd', borderRadius: 2, boxShadow: 3, bgcolor: '#fafafa' }}>
          {/* ------------------ 视图模式 ------------------ */}
          {!editMode && (
            <>
              <Avatar
                src={avatarUrl}
                alt={username}
                sx={{ width: 120, height: 120, mx: 'auto', mb: 2 }}
              >
                {username.charAt(0).toUpperCase()}
              </Avatar>
              <Typography variant="h5" gutterBottom align="center">{username}</Typography>
              <Typography>Email: {email}</Typography>
              <Typography>Organization: {organization}</Typography>

              <Button fullWidth variant="contained" sx={{ mt: 3 }} onClick={() => setEditMode(true)}>
                Edit
              </Button>
            </>
          )}

          {/* ------------------ 编辑模式 ------------------ */}
          {editMode && (
            <Stack spacing={2}>
              {/* 头像上传/URL */}
              <Box sx={{ textAlign: 'center' }}>
                <Avatar src={avatarUrl} sx={{ width: 120, height: 120, mx: 'auto', mb: 1 }} />
                <input
                  type="file"
                  accept="image/*"
                  ref={fileInputRef}
                  hidden
                  onChange={handleFileChange}
                />
                <IconButton onClick={handleAvatarClick}><PhotoCameraIcon /></IconButton>
                <TextField
                  label="Avatar URL"
                  fullWidth
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  sx={{ mt: 1 }}
                />
              </Box>

              <TextField label="Email" value={email} error={!!error.email} helperText={error.email}
                onChange={(e) => setEmail(e.target.value)} />
              <TextField label="Username" value={username} error={!!error.username} helperText={error.username}
                onChange={(e) => setUsername(e.target.value)} />
              <TextField label="Organization" value={organization}
                error={!!error.organization} helperText={error.organization}
                onChange={(e) => setOrganization(e.target.value)} />
              <TextField label="New Password" type="password" value={password}
                error={!!error.password} helperText={error.password}
                onChange={(e) => setPassword(e.target.value)} />
              <TextField label="Confirm Password" type="password" value={confirmPassword}
                error={!!error.confirmPassword} helperText={error.confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)} />

              {error.save && <Typography color="error">{error.save}</Typography>}

              <Stack direction="row" spacing={2} justifyContent="center">
                <Button variant="contained" onClick={handleSave}>Save</Button>
                <Button variant="outlined" onClick={() => setEditMode(false)}>Cancel</Button>
              </Stack>
            </Stack>
          )}
        </Box>
      </Box>
    </>
  );
}

export default Profile;
