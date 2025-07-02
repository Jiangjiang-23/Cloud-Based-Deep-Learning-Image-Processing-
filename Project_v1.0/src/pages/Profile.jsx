import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Logout from '../pages/Logout.jsx';
import {
  AppBar,
  Toolbar,
  Typography,
  Container,
  Box,
  Avatar,
  Drawer,
  List,
  ListItemButton,
  ListItemText,
  TextField,
  Button,
  Stack,
} from '@mui/material';

// —— 假资料 ——
const FALLBACK_PROFILE = {
  name: 'Linxuan Zhong',
  email: 'linxuan@example.com',
  password: 'P@ssw0rd!', // ⚠️ 真实环境请勿前端明文存储
  organization: 'UNSW',
  avatarUrl: 'https://i.pravatar.cc/150?img=3',
};

function Dashboard({ token: propToken, setToken }) {
  const navigate = useNavigate();

  // token 统一来源：props > localStorage > ''
  const [token, setLocalToken] = useState(() =>
    propToken || localStorage.getItem('token') || ''
  );

  // Profile 数据
  const [profile, setProfile] = useState(null);

  // edit mode
  const [editMode, setEditMode] = useState(false);
  const [editedProfile, setEditedProfile] = useState(null);

  // 模拟拉取 Profile（后续替换为真实 API 调用）
  const fetchProfile = async () => {
    setProfile(FALLBACK_PROFILE);
  };

  // token 变化时刷新 Profile
  useEffect(() => {
    // if (!token) { navigate('/login'); return; }
    localStorage.setItem('token', token);
    fetchProfile();
  }, [token]);

  // 侧边栏菜单 (保留，暂不用)
  const menuItems = [
    'Home',
    'Personal info',
    'Data & privacy',
    'Security',
    'People & sharing',
    'Payments & subscriptions',
    'About',
  ];

  /* ---------- 事件处理 ---------- */
  const handleEdit = () => {
    setEditedProfile({ ...profile });
    setEditMode(true);
  };

  const handleChange = (field) => (e) => {
    setEditedProfile((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSave = () => {
    // TODO: 调后端保存
    setProfile(editedProfile);
    setEditMode(false);
  };

  const handleCancel = () => {
    setEditMode(false);
  };

  return (
    <Box sx={{ display: 'flex' }}>
      {/* 顶栏 */}
      <AppBar
        position="fixed"
        sx={{ zIndex: (theme) => theme.zIndex.drawer + 1, bgcolor: '#333' }}
      >
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 'bold' }}>
            Profile
          </Typography>
          {token && <Logout token={token} setToken={setToken} />}
        </Toolbar>
      </AppBar>

      {/* 若未来需要侧边栏，可取消注释 */}
      {/* <Drawer ...> */}

      {/* 主内容区 */}
      <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
        <Toolbar />
        <Container maxWidth="md"> {/* 大一号 */}
          {profile ? (
            <Box
              sx={{
                maxWidth: 700,
                mx: 'auto',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 3,
                p: 5,
                borderRadius: 2,
                boxShadow: 4,
                bgcolor: '#fafafa',
              }}
            >
              {/* 头像更大 */}
              <Avatar src={profile.avatarUrl} alt={profile.name} sx={{ width: 128, height: 128 }} />

              {/* 查看或编辑模式 */}
              {editMode ? (
                <Stack spacing={2} sx={{ width: '100%', maxWidth: 500 }}>
                  <TextField
                    label="Name"
                    value={editedProfile.name}
                    onChange={handleChange('name')}
                    fullWidth
                  />
                  <TextField
                    label="Email"
                    value={editedProfile.email}
                    onChange={handleChange('email')}
                    fullWidth
                  />
                  <TextField
                    label="Organization"
                    value={editedProfile.organization}
                    onChange={handleChange('organization')}
                    fullWidth
                  />
                  <TextField
                    label="Password"
                    value={editedProfile.password}
                    onChange={handleChange('password')}
                    type="password"
                    fullWidth
                  />
                  <Stack direction="row" spacing={2} justifyContent="center">
                    <Button variant="contained" onClick={handleSave}>
                      Save
                    </Button>
                    <Button variant="outlined" onClick={handleCancel}>
                      Cancel
                    </Button>
                  </Stack>
                </Stack>
              ) : (
                <>
                  <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                    {profile.name}
                  </Typography>
                  <Typography variant="body1" color="text.secondary">
                    Email: {profile.email}
                  </Typography>
                  <Typography variant="body1" color="text.secondary">
                    Organization: {profile.organization}
                  </Typography>
                  <Typography variant="body1" color="text.secondary">
                    Password: {'*'.repeat(profile.password.length)}
                  </Typography>
                  <Button variant="contained" sx={{ mt: 2 }} onClick={handleEdit}>
                    Edit
                  </Button>
                </>
              )}
            </Box>
          ) : (
            <Typography align="center" sx={{ mt: 4 }}>
              Loading profile…
            </Typography>
          )}
        </Container>
      </Box>
    </Box>
  );
}

export default Dashboard;
