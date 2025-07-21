// import React, { useState } from "react";
// import {
//   Routes,
//   Route,
//   Link,
//   useNavigate,
//   useLocation,
//   Navigate,
// } from "react-router-dom";

// /*****************************************************************************************
//  * AdminDashboard.jsx (NO internal <BrowserRouter>)                                        *
//  * -------------------------------------------------------------------------------------- *
//  *  ┌────────────┐  ┌──────┐  ┌─────┐  ┌────────────┐                                      *
//  *  │Admin Header│  │Home  │  │User │  │History Log│   (tab-style top bar)                *
//  *  └────────────┘  └──────┘  └─────┘  └────────────┘                                      *
//  *                                                                                       *
//  *  👉 挂载方式：<Route path="/admin/*" element={<AdminDashboard />} />                     *
//  *  👉 根组件已由 App.jsx 包裹 <BrowserRouter>，此文件 **绝不再包 Router**。                   *
//  *****************************************************************************************/

// /* ----------------------------- 子页占位组件 ----------------------------- */
// const HomePage = () => (
//   <div className="p-6 text-xl font-semibold text-gray-600">Welcome, Admin 👋</div>
// );

// /* ----------------------------- Users Page ----------------------------- */
// const UsersPage = () => {
//   /* —— 内部标签：list | create | edit —— */
//   const [subTab, setSubTab] = useState("list");
//   const [users, setUsers] = useState([
//     {
//       id: 1,
//       username: "zpy9",
//       email: "2@2.com",
//       password: "•••••••••",
//       org: "USYD",
//     },
//     {
//       id: 2,
//       username: "stephen",
//       email: "3@3.com",
//       password: "•••••••••",
//       org: "UNSW",
//     },
//   ]);
//   const [editingUser, setEditingUser] = useState(null);

//   /* 删除单行 */
//   const deleteUser = (id) => {
//     if (confirm("Are you sure you want to delete this user?")) {
//       setUsers((prev) => prev.filter((u) => u.id !== id));
//     }
//   };

//   /* 批量删除 */
//   const deleteSelected = () => {
//     if (confirm("Are you sure you want to delete selected records?")) {
//       setUsers((prev) => prev.filter((u) => !u._checked));
//     }
//   };

//   /* 保存（新建 / 编辑公用） */
//   const saveUser = (evt) => {
//     evt.preventDefault();
//     const form = evt.target;
//     const data = Object.fromEntries(new FormData(form));

//     if (subTab === "create") {
//       setUsers((prev) => [
//         ...prev,
//         { id: Date.now(), ...data, password: "•••••••••" },
//       ]);
//     } else if (subTab === "edit" && editingUser) {
//       setUsers((prev) =>
//         prev.map((u) => (u.id === editingUser.id ? { ...u, ...data } : u))
//       );
//     }
//     setSubTab("list");
//     setEditingUser(null);
//   };

//   /* ---------- 渲染 ---------- */
//   const renderList = () => (
//     <div>
//       <div className="flex items-center gap-4 mb-2">
//         <button
//           className="btn btn-primary"
//           onClick={() => setSubTab("create")}
//         >
//           Create
//         </button>
//         <button className="btn btn-danger" onClick={deleteSelected}>
//           With selected ➜ Delete
//         </button>
//       </div>

//       <table className="w-full text-sm border">
//         <thead className="bg-gray-100">
//           <tr>
//             <th className="p-2">✏️</th>
//             <th className="p-2">🗑️</th>
//             <th className="p-2">Username</th>
//             <th className="p-2">Email</th>
//             <th className="p-2">Password</th>
//             <th className="p-2">Organization</th>
//           </tr>
//         </thead>
//         <tbody>
//           {users.map((u) => (
//             <tr key={u.id} className="odd:bg-white even:bg-gray-50">
//               <td className="p-2 text-center">
//                 <button
//                   onClick={() => {
//                     setEditingUser(u);
//                     setSubTab("edit");
//                   }}
//                 >
//                   ✏️
//                 </button>
//               </td>
//               <td className="p-2 text-center">
//                 <button onClick={() => deleteUser(u.id)}>🗑️</button>
//               </td>
//               <td className="p-2">{u.username}</td>
//               <td className="p-2">{u.email}</td>
//               <td className="p-2">{u.password}</td>
//               <td className="p-2 capitalize">{u.org}</td>
//             </tr>
//           ))}
//         </tbody>
//       </table>
//     </div>
//   );

//   /* 表单（Create & Edit 共用） */
//   const renderForm = (mode) => (
//     <form
//       onSubmit={saveUser}
//       className="max-w-lg flex flex-col gap-4 pt-4 text-sm"
//     >
//       <label className="flex flex-col gap-1">
//         <span className="font-medium">Username</span>
//         <input
//           required
//           name="username"
//           defaultValue={mode === "edit" ? editingUser.username : ""}
//           className="input"
//         />
//       </label>
//       <label className="flex flex-col gap-1">
//         <span className="font-medium">Email</span>
//         <input
//           required
//           type="email"
//           name="email"
//           defaultValue={mode === "edit" ? editingUser.email : ""}
//           className="input"
//         />
//       </label>
//       <label className="flex flex-col gap-1">
//         <span className="font-medium">Organization</span>
//         <input
//           name="org"
//           defaultValue={mode === "edit" ? editingUser.org : ""}
//           className="input"
//         />
//       </label>

//       <div className="flex gap-2 pt-2">
//         <button type="submit" className="btn btn-primary">
//           Save
//         </button>
//         <button
//           type="button"
//           className="btn btn-secondary"
//           onClick={() => {
//             setSubTab("list");
//             setEditingUser(null);
//           }}
//         >
//           Cancel
//         </button>
//       </div>
//     </form>
//   );

//   return (
//     <div>
//       {/* 子标签按钮 */}
//       <div className="flex gap-4 border-b mb-4 pb-1 text-sm">
//         {[
//           ["list", "List"],
//           ["create", "Create"],
//           editingUser && ["edit", "Edit"],
//         ]
//           .filter(Boolean)
//           .map(([id, label]) => (
//             <button
//               key={id}
//               onClick={() => setSubTab(id)}
//               className={`px-3 py-1 rounded-t-md ${{
//                 list: "bg-gray-200",
//                 create: "bg-green-200",
//                 edit: "bg-yellow-200",
//               }[subTab === id ? id : ""] || "hover:bg-gray-100"}`}
//             >
//               {label}
//             </button>
//           ))}
//       </div>

//       {/* 子标签内容 */}
//       {subTab === "list" && renderList()}
//       {subTab === "create" && renderForm("create")}
//       {subTab === "edit" && editingUser && renderForm("edit")}
//     </div>
//   );
// };

// /* ----------------------------- History Log ----------------------------- */
// const HistoryLogPage = () => (
//   <div className="p-6 text-gray-500 italic">There are no items in the table.</div>
// );

// /* ----------------------------- 顶栏导航 ----------------------------- */
// export default function AdminDashboard() {
//   const nav = useNavigate();
//   const { pathname } = useLocation();
//   const activeTop = pathname.split("/")[2] || "home"; // home | user | history

//   return (
//     <div className="w-full">
//       {/* Top bar */}
//       <header className="flex bg-gray-100 border shadow-sm text-sm">
//         {[
//           ["/admin", "Home", "home"],
//           ["/admin/user", "User", "user"],
//           ["/admin/history", "History Log", "history"],
//         ].map(([to, label, key]) => (
//           <Link
//             key={key}
//             to={to}
//             className={`px-6 py-3 border-r hover:bg-gray-200 ${
//               activeTop === key ? "bg-white font-semibold" : ""
//             }`}
//           >
//             {label}
//           </Link>
//         ))}
//       </header>

//       {/* 子路由区域 */}
//       <div className="p-4">
//         <Routes>
//           <Route index element={<HomePage />} />
//           <Route path="user" element={<UsersPage />} />
//           <Route path="history" element={<HistoryLogPage />} />
//           {/* 兜底：未知子路由跳回 */}
//           <Route path="*" element={<Navigate to="/admin" replace />} />
//         </Routes>
//       </div>
//     </div>
//   );
// }

// /* ----------------------------- Tailwind 辅助样式 ----------------------------- */
// // 如果你已在全局引入 Tailwind，可把以下类写到 CSS 或用类名替代
// // .btn           => inline-flex items-center px-3 py-1.5 rounded border
// // .btn-primary   => btn bg-blue-600 text-white hover:bg-blue-700
// // .btn-danger    => btn bg-red-600 text-white hover:bg-red-700
// // .btn-secondary => btn bg-gray-300 hover:bg-gray-400
// // .input         => border rounded px-2 py-1 w-full

// import React, { useState } from "react";
// import {
//   AppBar,
//   Toolbar,
//   Typography,
//   Tabs,
//   Tab,
//   Box,
//   Button,
//   IconButton,
//   Table,
//   TableBody,
//   TableCell,
//   TableContainer,
//   TableHead,
//   TableRow,
//   Paper,
//   TextField,
//   Stack,
//   Checkbox,
//   Dialog,
//   DialogTitle,
//   DialogContent,
//   DialogContentText,
//   DialogActions,
//   Alert,
// } from "@mui/material";
// import { Edit as EditIcon, Delete as DeleteIcon } from "@mui/icons-material";
// import { v4 as uuid } from "uuid";

// /*****************************************************************************************
//  * AdminDashboard.jsx (✨视觉升级版)
//  * --------------------------------------------------------------------------------------
//  * ‣ 单一外层 <Router> 由父 App 提供，本组件仅负责渲染内容
//  * ‣ 顶部 AppBar + Tabs 进行主导航  ➜  Home | User | History Log
//  * ‣ User 子页再细分 List / Create / Edit，使用 MUI Table & 表单控件
//  *****************************************************************************************/

// // ✨ Demo 初始数据（可替换为后端接口结果）
// const DEMO_USERS = [
//   {
//     id: uuid(),
//     username: "zpy9",
//     email: "2@2.com",
//     password: "********", // 演示用，生产请勿直接存密文
//     org: "USYD",
//   },
//   {
//     id: uuid(),
//     username: "stephen",
//     email: "3@3.com",
//     password: "********",
//     org: "UNSW",
//   },
// ];

// export default function AdminDashboard() {
//   /* ------------------------------ 顶层导航状态 ------------------------------ */
//   const [tab, setTab] = useState(0); // 0‑Home | 1‑User | 2‑History

//   /* ------------------------------ User 管理状态 ----------------------------- */
//   const [subTab, setSubTab] = useState("list"); // list | create | edit
//   const [users, setUsers] = useState(DEMO_USERS);
//   const [editing, setEditing] = useState(null); // 当前编辑的 user 对象
//   const [checked, setChecked] = useState({}); // 复选框 Map
//   const [alert, setAlert] = useState(null); // 顶部反馈信息

//   /* ------------------------------ 工具函数 ------------------------------ */
//   const resetForm = () =>
//     setEditing({ username: "", email: "", password: "", org: "" });

//   const handleSave = () => {
//     if (!editing.username) return; // 简单校验
//     setUsers((prev) => {
//       // 新建 or 更新
//       if (users.some((u) => u.id === editing.id)) {
//         return prev.map((u) => (u.id === editing.id ? editing : u));
//       }
//       return [...prev, { ...editing, id: uuid() }];
//     });
//     setAlert("Saved successfully");
//     setSubTab("list");
//   };

//   const handleDelete = (ids) => {
//     setUsers((prev) => prev.filter((u) => !ids.includes(u.id)));
//     setAlert(`Deleted ${ids.length} record${ids.length > 1 ? "s" : ""}`);
//   };

//   /* ------------------------------ 渲染：Home ------------------------------ */
//   const renderHome = () => (
//     <Box sx={{ p: 4 }}>
//       <Typography variant="h4" fontWeight="bold" gutterBottom>
//         Welcome, Admin <span role="img" aria-label="wave">👋</span>
//       </Typography>
//       <Typography>Use the tabs above to manage users or view history logs.</Typography>
//     </Box>
//   );

//   /* ------------------------------ 渲染：User › List ------------------------------ */
//   const renderUserList = () => (
//     <>
//       <Stack direction="row" spacing={2} mb={2}>
//         <Button variant="contained" onClick={() => { resetForm(); setSubTab("create"); }}>Create</Button>
//         {Object.values(checked).some(Boolean) && (
//           <Button color="error" onClick={() => handleDelete(Object.keys(checked).filter((id) => checked[id]))}>Delete Selected</Button>
//         )}
//       </Stack>

//       <TableContainer component={Paper} elevation={3}>
//         <Table>
//           <TableHead>
//             <TableRow>
//               <TableCell padding="checkbox" />
//               <TableCell width={90} />
//               <TableCell width={90} />
//               <TableCell><strong>Username</strong></TableCell>
//               <TableCell><strong>Email</strong></TableCell>
//               <TableCell><strong>Password</strong></TableCell>
//               <TableCell><strong>Organization</strong></TableCell>
//             </TableRow>
//           </TableHead>
//           <TableBody>
//             {users.map((u) => (
//               <TableRow key={u.id} hover>
//                 <TableCell padding="checkbox">
//                   <Checkbox size="small" checked={!!checked[u.id]} onChange={(e) => setChecked({ ...checked, [u.id]: e.target.checked })} />
//                 </TableCell>
//                 <TableCell>
//                   <IconButton size="small" onClick={() => { setEditing(u); setSubTab("edit"); }}>
//                     <EditIcon fontSize="small" />
//                   </IconButton>
//                 </TableCell>
//                 <TableCell>
//                   <IconButton size="small" color="error" onClick={() => handleDelete([u.id])}>
//                     <DeleteIcon fontSize="small" />
//                   </IconButton>
//                 </TableCell>
//                 <TableCell>{u.username}</TableCell>
//                 <TableCell>{u.email}</TableCell>
//                 <TableCell>{u.password}</TableCell>
//                 <TableCell>{u.org}</TableCell>
//               </TableRow>
//             ))}
//             {users.length === 0 && (
//               <TableRow>
//                 <TableCell colSpan={7} align="center">There are no items in the table.</TableCell>
//               </TableRow>
//             )}
//           </TableBody>
//         </Table>
//       </TableContainer>
//     </>
//   );

//   /* ------------------------------ 渲染：User › Create/Edit ------------------------------ */
//   const renderUserForm = () => (
//     <Box component={Paper} sx={{ p: 4, maxWidth: 500 }} elevation={3}>
//       <Stack spacing={2}>
//         {alert && <Alert severity="success" onClose={() => setAlert(null)}>{alert}</Alert>}
//         <TextField label="Username" value={editing.username} onChange={(e) => setEditing({ ...editing, username: e.target.value })} fullWidth />
//         <TextField label="Email" value={editing.email} onChange={(e) => setEditing({ ...editing, email: e.target.value })} fullWidth />
//         <TextField label="Password" type="password" value={editing.password} onChange={(e) => setEditing({ ...editing, password: e.target.value })} fullWidth />
//         <TextField label="Organization" value={editing.org} onChange={(e) => setEditing({ ...editing, org: e.target.value })} fullWidth />

//         <Stack direction="row" spacing={2} pt={2}>
//           <Button variant="contained" onClick={handleSave}>Save</Button>
//           <Button onClick={() => setSubTab("list")} color="inherit">Cancel</Button>
//         </Stack>
//       </Stack>
//     </Box>
//   );

//   /* ------------------------------ 渲染：History Log ------------------------------ */
//   const renderHistory = () => (
//     <Box sx={{ p: 4 }}>
//       <Typography variant="h6">There are no items in the table.</Typography>
//     </Box>
//   );

//   /* ------------------------------ 主渲染逻辑 ------------------------------ */
//   const renderBody = () => {
//     if (tab === 0) return renderHome();
//     if (tab === 1) {
//       if (subTab === "list") return renderUserList();
//       return renderUserForm(); // create | edit
//     }
//     if (tab === 2) return renderHistory();
//   };

//   return (
//     <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
//       {/* 顶部导航栏 */}
//       <AppBar position="static" color="default" elevation={1}>
//         <Toolbar>
//           <Typography variant="h6" fontWeight="bold" sx={{ mr: 4 }}>
//             Admin Dashboard
//           </Typography>

//           <Tabs value={tab} onChange={(e, v) => setTab(v)} textColor="primary" indicatorColor="primary">
//             <Tab label="Home" />
//             <Tab label="User" />
//             <Tab label="History Log" />
//           </Tabs>
//         </Toolbar>
//       </AppBar>

//       {/* 子内容区域 */}
//       <Box sx={{ flexGrow: 1, p: 3 }}>{renderBody()}</Box>

//       {/* 底部版权（可选） */}
//       <Box component="footer" py={2} textAlign="center" bgcolor="#f5f5f5">
//         <Typography variant="caption">© {new Date().getFullYear()} Admin Panel</Typography>
//       </Box>

//       {/* 全局成功提示 */}
//       <Dialog open={!!alert} onClose={() => setAlert(null)}>
//         <DialogTitle>Success</DialogTitle>
//         <DialogContent><DialogContentText>{alert}</DialogContentText></DialogContent>
//         <DialogActions><Button onClick={() => setAlert(null)}>OK</Button></DialogActions>
//       </Dialog>
//     </Box>
//   );
// }


// import React, { useState } from "react";
// import {
//   AppBar,
//   Toolbar,
//   Typography,
//   Tabs,
//   Tab,
//   Box,
//   IconButton,
//   Button,
//   Stack,
//   Paper,
//   Table,
//   TableBody,
//   TableCell,
//   TableContainer,
//   TableHead,
//   TableRow,
//   TextField,
//   Menu,
//   MenuItem,
//   Checkbox,
//   Dialog,
//   DialogTitle,
//   DialogContent,
//   DialogContentText,
//   DialogActions,
//   Select,
//   FormControl,
//   InputLabel,
//   Alert,
// } from "@mui/material";
// import { Edit as EditIcon, Delete as DeleteIcon, FilterList } from "@mui/icons-material";
// import { Routes, Route, useNavigate, useLocation, Navigate } from "react-router-dom";
// import { v4 as uuid } from "uuid";

// /*******************************
//  * DEMO DATA                   *
//  ******************************/
// const DEMO_USERS = [
//   { id: uuid(), username: "zpy9" },
//   { id: uuid(), username: "stephen" },
// ];

// const DEMO_LOGS = [];

// /*******************************
//  * MAIN DASHBOARD COMPONENT    *
//  ******************************/
// const AdminDashboard = () => {
//   const navigate = useNavigate();
//   const location = useLocation();

//   // top‑level tab sync with path
//   const pathTabMap = {
//     "/admin/home": 0,
//     "/admin/user": 1,
//     "/admin/history": 2,
//   };
//   const current = pathTabMap[location.pathname] ?? 0;

//   const handleTabChange = (_e, val) => {
//     const dest = Object.keys(pathTabMap)[val];
//     navigate(dest);
//   };

//   return (
//     <Box sx={{ minHeight: "100vh", bgcolor: "#fafafa" }}>
//       {/* Top bar */}
//       <AppBar position="static" elevation={1} color="default">
//         <Toolbar>
//           <Typography variant="h6" fontWeight="bold" sx={{ mr: 4 }}>
//             Admin Dashboard
//           </Typography>
//           <Tabs value={current} onChange={handleTabChange} textColor="primary" indicatorColor="primary">
//             <Tab label="Home" />
//             <Tab label="User" />
//             <Tab label="History Log" />
//           </Tabs>
//         </Toolbar>
//       </AppBar>

//       {/* Routed pages */}
//       <Routes>
//         <Route index element={<Navigate to="home" replace />} />
//         <Route path="home" element={<HomePage />} />
//         <Route path="user/*" element={<UserPage />} />
//         <Route path="history/*" element={<HistoryLogPage />} />
//       </Routes>
//     </Box>
//   );
// };

// /*******************************
//  * HOME PAGE                   *
//  ******************************/
// const HomePage = () => (
//   <Stack alignItems="center" justifyContent="center" sx={{ mt: 10 }}>
//     <Typography variant="h4" gutterBottom>
//       Welcome, Admin <span role="img" aria-label="wave">👋</span>
//     </Typography>
//   </Stack>
// );

// /*******************************
//  * USER PAGE (placeholder)     *
//  ******************************/
// const UserPage = () => (
//   <Stack alignItems="center" justifyContent="center" sx={{ mt: 10 }}>
//     <Typography variant="h5">User management demo …</Typography>
//   </Stack>
// );

// /*******************************
//  * HISTORY LOG PAGE            *
//  ******************************/
// const HistoryLogPage = () => {
//   const [subTab, setSubTab] = useState("list");
//   const [logs, setLogs] = useState(DEMO_LOGS);
//   const [search, setSearch] = useState("");
//   const [anchorEl, setAnchorEl] = useState(null);
//   const [selectedIds, setSelectedIds] = useState([]);
//   const [confirmOpen, setConfirmOpen] = useState(false);

//   // form state for create/edit
//   const [formData, setFormData] = useState({ name: "", userId: "", text: "", test: false });
//   const [formError, setFormError] = useState("");

//   /** Handlers */
//   const toggleId = (id) => {
//     setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
//   };

//   const handleDelete = () => {
//     setLogs((prev) => prev.filter((log) => !selectedIds.includes(log.id)));
//     setSelectedIds([]);
//     setConfirmOpen(false);
//   };

//   const handleCreateLog = () => {
//     if (!formData.name || !formData.userId) {
//       setFormError("Name & User are required");
//       return;
//     }
//     const newLog = { id: uuid(), ...formData, user: DEMO_USERS.find((u) => u.id === formData.userId)?.username };
//     setLogs((prev) => [...prev, newLog]);
//     setFormData({ name: "", userId: "", text: "", test: false });
//     setFormError("");
//     setSubTab("list");
//   };

//   /** Renderers */
//   const filteredLogs = logs.filter((l) =>
//     l.name.toLowerCase().includes(search.toLowerCase()) ||
//     l.user?.toLowerCase().includes(search.toLowerCase()) ||
//     l.text?.toLowerCase().includes(search.toLowerCase())
//   );

//   const renderList = () => (
//     <Box>
//       {/* Action bar */}
//       <Stack direction="row" spacing={2} alignItems="center" sx={{ my: 2 }}>
//         <Button variant="contained" onClick={() => setSubTab("create")}>Create</Button>

//         <IconButton onClick={(e) => setAnchorEl(e.currentTarget)}>
//           <FilterList />
//         </IconButton>
//         <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
//           <MenuItem disabled>Filter demo</MenuItem>
//         </Menu>

//         {selectedIds.length > 0 && (
//           <Button color="error" onClick={() => setConfirmOpen(true)}>
//             Delete selected ({selectedIds.length})
//           </Button>
//         )}

//         <TextField
//           size="small"
//           placeholder="Search"
//           value={search}
//           onChange={(e) => setSearch(e.target.value)}
//           sx={{ ml: "auto", width: 250 }}
//         />
//       </Stack>

//       <TableContainer component={Paper} variant="outlined">
//         <Table size="small">
//           <TableHead>
//             <TableRow>
//               <TableCell padding="checkbox">
//                 <Checkbox
//                   indeterminate={selectedIds.length > 0 && selectedIds.length < logs.length}
//                   checked={logs.length > 0 && selectedIds.length === logs.length}
//                   onChange={(_e, checked) =>
//                     setSelectedIds(checked ? logs.map((l) => l.id) : [])
//                   }
//                 />
//               </TableCell>
//               <TableCell>Name</TableCell>
//               <TableCell>User Name</TableCell>
//               <TableCell>Text</TableCell>
//             </TableRow>
//           </TableHead>
//           <TableBody>
//             {filteredLogs.length === 0 && (
//               <TableRow>
//                 <TableCell colSpan={4} align="center">
//                   There are no items in the table.
//                 </TableCell>
//               </TableRow>
//             )}
//             {filteredLogs.map((log) => (
//               <TableRow key={log.id} hover>
//                 <TableCell padding="checkbox">
//                   <Checkbox checked={selectedIds.includes(log.id)} onChange={() => toggleId(log.id)} />
//                 </TableCell>
//                 <TableCell>{log.name}</TableCell>
//                 <TableCell>{log.user}</TableCell>
//                 <TableCell>{log.text}</TableCell>
//               </TableRow>
//             ))}
//           </TableBody>
//         </Table>
//       </TableContainer>

//       {/* Delete confirmation */}
//       <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
//         <DialogTitle>Delete Records</DialogTitle>
//         <DialogContent>
//           <DialogContentText>
//             Are you sure you want to delete the selected records?
//           </DialogContentText>
//         </DialogContent>
//         <DialogActions>
//           <Button onClick={() => setConfirmOpen(false)}>Cancel</Button>
//           <Button color="error" onClick={handleDelete}>OK</Button>
//         </DialogActions>
//       </Dialog>
//     </Box>
//   );

//   const renderCreateForm = () => (
//     <Box sx={{ maxWidth: 600 }}>
//       <Stack spacing={3} sx={{ mt: 2 }}>
//         {formError && <Alert severity="error">{formError}</Alert>}

//         <TextField
//           label="Name"
//           value={formData.name}
//           onChange={(e) => setFormData({ ...formData, name: e.target.value })}
//           required
//         />

//         <FormControl fullWidth required>
//           <InputLabel>User</InputLabel>
//           <Select
//             label="User"
//             value={formData.userId}
//             onChange={(e) => setFormData({ ...formData, userId: e.target.value })}
//           >
//             {DEMO_USERS.map((u) => (
//               <MenuItem key={u.id} value={u.id}>{u.username}</MenuItem>
//             ))}
//           </Select>
//         </FormControl>

//         <TextField
//           label="Text"
//           multiline
//           rows={3}
//           value={formData.text}
//           onChange={(e) => setFormData({ ...formData, text: e.target.value })}
//         />

//         <Stack direction="row" spacing={2}>
//           <Button variant="contained" onClick={handleCreateLog}>Save</Button>
//           <Button onClick={() => setSubTab("list")}>Cancel</Button>
//         </Stack>
//       </Stack>
//     </Box>
//   );

//   return (
//     <Box sx={{ p: 3 }}>
//       <Tabs value={subTab} onChange={(_e, v) => setSubTab(v)} textColor="primary" indicatorColor="primary">
//         <Tab value="list" label="List" />
//         <Tab value="create" label="Create" />
//       </Tabs>

//       {subTab === "list" ? renderList() : renderCreateForm()}
//     </Box>
//   );
// };

// export default AdminDashboard;



// import React, { useState } from "react";
// import {
//   AppBar,
//   Toolbar,
//   Typography,
//   Tabs,
//   Tab,
//   Box,
//   IconButton,
//   Button,
//   Stack,
//   Paper,
//   Table,
//   TableBody,
//   TableCell,
//   TableContainer,
//   TableHead,
//   TableRow,
//   TextField,
//   Checkbox,
//   Dialog,
//   DialogTitle,
//   DialogContent,
//   DialogContentText,
//   DialogActions,
//   Alert,
//   Select,
//   MenuItem,
//   FormControl,
//   InputLabel,
//   Menu,
// } from "@mui/material";
// import { Edit as EditIcon, Delete as DeleteIcon } from "@mui/icons-material";
// import { v4 as uuid } from "uuid";
// import { Routes, Route, Link, useNavigate, Navigate } from "react-router-dom";

// /********************* 共享假数据 & 工具 *************************/
// const DEMO_USERS = [
//   {
//     id: uuid(),
//     username: "zpy9",
//     email: "2@2.com",
//     password: "hunter2",
//     org: "USYD",
//   },
//   {
//     id: uuid(),
//     username: "stephen",
//     email: "3@3.com",
//     password: "hunter2",
//     org: "UNSW",
//   },
// ];

// /********************** 主页 *************************************/
// const HomePage = () => (
//   <Box sx={{ p: 6, textAlign: "center" }}>
//     <Typography variant="h4" fontWeight="bold">
//       Welcome, Admin <span role="img" aria-label="wave">👋</span>
//     </Typography>
//   </Box>
// );

// /********************** User 页面 *********************************/
// const UserPage = () => {
//   const [subTab, setSubTab] = useState("list");
//   const [users, setUsers] = useState(DEMO_USERS);
//   const [editing, setEditing] = useState(null);
//   const [form, setForm] = useState({ username: "", email: "", password: "", org: "" });
//   const [alert, setAlert] = useState(null);
//   const resetForm = () => setForm({ username: "", email: "", password: "", org: "" });

//   /* ---------- CRUD ---------- */
//   const handleSave = () => {
//     const { username, email } = form;
//     if (!username || !email) {
//       setAlert("Username & Email required");
//       return;
//     }
//     if (editing) {
//       setUsers((prev) => prev.map((u) => (u.id === editing ? { ...form, id: editing } : u)));
//     } else {
//       setUsers((prev) => [...prev, { ...form, id: uuid() }]);
//     }
//     resetForm();
//     setEditing(null);
//     setSubTab("list");
//     setAlert(null);
//   };

//   const handleEdit = (u) => {
//     setEditing(u.id);
//     setForm(u);
//     setSubTab("create");
//   };
//   const handleDelete = (id) => setUsers((prev) => prev.filter((u) => u.id !== id));

//   /* ---------- UI ---------- */
//   const renderForm = () => (
//     <Stack spacing={3} sx={{ maxWidth: 400 }}>
//       <TextField label="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} fullWidth />
//       <TextField label="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} fullWidth />
//       <TextField label="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} fullWidth />
//       <TextField label="Organization" value={form.org} onChange={(e) => setForm({ ...form, org: e.target.value })} fullWidth />
//       {alert && <Alert severity="error">{alert}</Alert>}
//       <Stack direction="row" spacing={2}>
//         <Button variant="contained" onClick={handleSave}>Save</Button>
//         <Button variant="outlined" onClick={() => { resetForm(); setEditing(null); setSubTab("list"); }}>Cancel</Button>
//       </Stack>
//     </Stack>
//   );

//   const renderList = () => (
//     <TableContainer component={Paper}>
//       <Table size="small">
//         <TableHead>
//           <TableRow>
//             <TableCell />
//             <TableCell>Username</TableCell>
//             <TableCell>Email</TableCell>
//             <TableCell>Password</TableCell>
//             <TableCell>Organization</TableCell>
//           </TableRow>
//         </TableHead>
//         <TableBody>
//           {users.map((u) => (
//             <TableRow key={u.id} hover>
//               <TableCell>
//                 <IconButton size="small" onClick={() => handleEdit(u)}><EditIcon fontSize="inherit" /></IconButton>
//                 <IconButton size="small" onClick={() => handleDelete(u.id)}><DeleteIcon fontSize="inherit" /></IconButton>
//               </TableCell>
//               <TableCell>{u.username}</TableCell>
//               <TableCell>{u.email}</TableCell>
//               <TableCell>••••••</TableCell>
//               <TableCell>{u.org}</TableCell>
//             </TableRow>
//           ))}
//           {users.length === 0 && (
//             <TableRow><TableCell colSpan={5} align="center">There are no items in the table.</TableCell></TableRow>
//           )}
//         </TableBody>
//       </Table>
//     </TableContainer>
//   );

//   return (
//     <Box sx={{ p: 3 }}>
//       <Stack direction="row" spacing={4} sx={{ mb: 2 }}>
//         {['list', 'create'].map((id) => (
//           <Button key={id} variant={subTab === id ? 'contained' : 'outlined'} onClick={() => { setSubTab(id); if (id === 'create' && !editing) resetForm(); }}>{id.charAt(0).toUpperCase() + id.slice(1)}</Button>
//         ))}
//       </Stack>
//       {subTab === 'list' ? renderList() : renderForm()}
//     </Box>
//   );
// };

// /********************** History Log 页面 *************************/
// const HistoryLogPage = () => {
//   const [subTab, setSubTab] = useState('list');
//   const [logs, setLogs] = useState([]);
//   const [form, setForm] = useState({ name: '', user: '', text: '', test: false });
//   const [alert, setAlert] = useState(null);
//   const [selected, setSelected] = useState([]);
//   const [confirmOpen, setConfirmOpen] = useState(false);

//   /* --------- Filter & Search --------- */
//   const [filterAnchor, setFilterAnchor] = useState(null);
//   const [activeFilter, setActiveFilter] = useState('name');
//   const [query, setQuery] = useState('');
//   const columns = [
//     { id: 'name', label: 'Name' },
//     { id: 'user', label: 'User Name' },
//     { id: 'text', label: 'Text' },
//   ];

//   const filteredLogs = logs.filter((log) => log[activeFilter].toLowerCase().includes(query.toLowerCase()));

//   /* --------- CRUD ---------- */
//   const handleSave = () => {
//     if (!form.name) { setAlert('Name required'); return; }
//     setLogs((prev) => [...prev, { id: uuid(), ...form }]);
//     setForm({ name: '', user: '', text: '', test: false });
//     setSubTab('list');
//     setAlert(null);
//   };
//   const handleDelete = (ids) => {
//     setLogs((prev) => prev.filter((l) => !ids.includes(l.id)));
//     setSelected([]);
//   };

//   /* --------- UI ---------- */
//   const renderForm = () => (
//     <Stack spacing={3} sx={{ maxWidth: 400 }}>
//       <TextField label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} fullWidth />
//       <TextField label="User" value={form.user} onChange={(e) => setForm({ ...form, user: e.target.value })} fullWidth />
//       <TextField label="Text" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} fullWidth />
//       <Stack direction="row" spacing={2}>
//         <Button variant="contained" onClick={handleSave}>Save</Button>
//         <Button variant="outlined" onClick={() => setSubTab('list')}>Cancel</Button>
//       </Stack>
//       {alert && <Alert severity="error">{alert}</Alert>}
//     </Stack>
//   );

//   const renderList = () => (
//     <Box>
//       {/* Toolbar */}
//       <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
//         <Button
//           variant="contained"
//           onClick={(e) => setFilterAnchor(e.currentTarget)}
//         >
//           Add Filter ▾
//         </Button>
//         <Menu anchorEl={filterAnchor} open={Boolean(filterAnchor)} onClose={() => setFilterAnchor(null)}>
//           {columns.map((c) => (
//             <MenuItem key={c.id} onClick={() => { setActiveFilter(c.id); setFilterAnchor(null); }}>{c.label}</MenuItem>
//           ))}
//         </Menu>
//         <TextField placeholder="Search" size="small" value={query} onChange={(e) => setQuery(e.target.value)} />
//         {selected.length > 0 && <Button color="error" onClick={() => setConfirmOpen(true)}>Delete selected ({selected.length})</Button>}
//       </Stack>
//       {/* Table */}
//       <TableContainer component={Paper}>
//         <Table size="small">
//           <TableHead>
//             <TableRow>
//               <TableCell padding="checkbox"><Checkbox indeterminate={selected.length>0 && selected.length<logs.length} checked={selected.length===logs.length && logs.length>0} onChange={(e)=> e.target.checked ? setSelected(logs.map(l=>l.id)) : setSelected([])} /></TableCell>
//               {columns.map((c)=> <TableCell key={c.id}>{c.label}</TableCell>)}
//             </TableRow>
//           </TableHead>
//           <TableBody>
//             {filteredLogs.map((l)=>(
//               <TableRow key={l.id} hover selected={selected.includes(l.id)}>
//                 <TableCell padding="checkbox"><Checkbox checked={selected.includes(l.id)} onChange={(e)=>{if(e.target.checked)setSelected(prev=>[...prev,l.id]);else setSelected(prev=>prev.filter(id=>id!==l.id));}}/></TableCell>
//                 <TableCell>{l.name}</TableCell>
//                 <TableCell>{l.user}</TableCell>
//                 <TableCell>{l.text}</TableCell>
//               </TableRow>))}
//             {filteredLogs.length===0 && (
//               <TableRow><TableCell colSpan={4} align="center">There are no items in the table.</TableCell></TableRow>
//             )}
//           </TableBody>
//         </Table>
//       </TableContainer>
//       {/* Confirm dialog */}
//       <Dialog open={confirmOpen} onClose={()=>setConfirmOpen(false)}>
//         <DialogTitle>Confirm Delete</DialogTitle>
//         <DialogContent><DialogContentText>Are you sure you want to delete selected records?</DialogContentText></DialogContent>
//         <DialogActions>
//           <Button onClick={()=>setConfirmOpen(false)}>Cancel</Button>
//           <Button color="error" onClick={()=>{handleDelete(selected); setConfirmOpen(false);}}>OK</Button>
//         </DialogActions>
//       </Dialog>
//     </Box>
//   );

//   return (
//     <Box sx={{ p: 3 }}>
//       <Stack direction="row" spacing={4} sx={{ mb: 2 }}>
//         {['list','create'].map((id)=>(
//           <Button key={id} variant={subTab===id?'contained':'outlined'} onClick={()=>setSubTab(id)}>{id.charAt(0).toUpperCase()+id.slice(1)}</Button>
//         ))}
//       </Stack>
//       {subTab==='list'? renderList() : renderForm()}
//     </Box>
//   );
// };

// /********************** Admin Dashboard 主组件 *******************/
// export default function AdminDashboard() {
//   const navigate = useNavigate();
//   const [tab, setTab] = useState(0);
//   const handleTab = (e, v) => setTab(v);

//   return (
//     <Box>
//       <AppBar position="static" color="default" elevation={1}>
//         <Toolbar sx={{ gap: 4 }}>
//           <Typography variant="h6" fontWeight="bold" sx={{ cursor: 'pointer' }} onClick={()=>navigate('/admin')}>Admin Dashboard</Typography>
//           <Tabs value={tab} onChange={handleTab} textColor="primary" indicatorColor="primary">
//             <Tab label="Home" />
//             <Tab label="User" />
//             <Tab label="History Log" />
//           </Tabs>
//         </Toolbar>
//       </AppBar>

//       {/* Tab panels */}
//       {tab===0 && <HomePage/>}
//       {tab===1 && <UserPage/>}
//       {tab===2 && <HistoryLogPage/>}
//     </Box>
//   );
// }




// import React, { useState } from "react";
// import {
//   AppBar,
//   Toolbar,
//   Typography,
//   Tabs,
//   Tab,
//   Box,
//   IconButton,
//   Button,
//   Stack,
//   Paper,
//   Table,
//   TableBody,
//   TableCell,
//   TableContainer,
//   TableHead,
//   TableRow,
//   TextField,
//   Checkbox,
//   Dialog,
//   DialogTitle,
//   DialogContent,
//   DialogContentText,
//   DialogActions,
//   Alert,
//   Select,
//   MenuItem,
//   FormControl,
//   InputLabel,
// } from "@mui/material";
// import { Edit as EditIcon, Delete as DeleteIcon } from "@mui/icons-material";
// import { Routes, Route, useNavigate, Navigate, useLocation } from "react-router-dom";
// import { v4 as uuid } from "uuid";

// /*************************************************************************
//  * Demo seed data                                                        *
//  *************************************************************************/
// const SEED_USERS = [
//   { id: uuid(), username: "zpy9", email: "2@2.com", password: "hunter2", organization: "USYD" },
//   { id: uuid(), username: "stephen", email: "3@3.com", password: "p@ssw0rd", organization: "UNSW" },
// ];
// const SEED_LOGS = [];

// /*************************************************************************
//  * AdminDashboard                                                        *
//  *************************************************************************/
// const AdminDashboard = () => {
//   const navigate = useNavigate();
//   const location = useLocation();

//   const pathToTab = { "/admin/home": 0, "/admin/user": 1, "/admin/history": 2 };
//   const currentTab = pathToTab[location.pathname] ?? 0;

//   const handleTabChange = (_e, v) => {
//     const dest = Object.keys(pathToTab)[v];
//     navigate(dest);
//   };

//   return (
//     <Box sx={{ minHeight: "100vh", bgcolor: "#fafafa" }}>
//       <AppBar position="static" color="default" elevation={1}>
//         <Toolbar>
//           <Typography variant="h6" fontWeight="bold" sx={{ mr: 4 }}>
//             Admin Dashboard
//           </Typography>
//           <Tabs value={currentTab} onChange={handleTabChange} indicatorColor="primary" textColor="primary">
//             <Tab label="Home" />
//             <Tab label="User" />
//             <Tab label="History Log" />
//           </Tabs>
//         </Toolbar>
//       </AppBar>

//       <Routes>
//         <Route index element={<Navigate to="home" replace />} />
//         <Route path="home" element={<HomePage />} />
//         <Route path="user/*" element={<UserPage />} />
//         <Route path="history/*" element={<HistoryLogPage />} />
//       </Routes>
//     </Box>
//   );
// };

// /*************************************************************************
//  * Home                                                                  *
//  *************************************************************************/
// const HomePage = () => (
//   <Stack alignItems="center" justifyContent="center" sx={{ mt: 10 }}>
//     <Typography variant="h4">Welcome, Admin 👋</Typography>
//   </Stack>
// );

// /*************************************************************************
//  * User Management                                                       *
//  *************************************************************************/
// const UserPage = () => {
//   /* tabs inside */
//   const [panel, setPanel] = useState("list");
//   const [users, setUsers] = useState(SEED_USERS);
//   const [selectedIds, setSelectedIds] = useState([]);
//   const [search, setSearch] = useState("");
//   const [confirmOpen, setConfirmOpen] = useState(false);
//   const emptyForm = { id: null, username: "", email: "", password: "", organization: "" };
//   const [form, setForm] = useState(emptyForm);
//   const [error, setError] = useState("");

//   /* helpers */
//   const filtered = users.filter((u) =>
//     [u.username, u.email, u.organization].some((f) => f.toLowerCase().includes(search.toLowerCase()))
//   );

//   const toggleId = (id) =>
//     setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

//   /* CRUD */
//   const handleSave = () => {
//     if (!form.username || !form.email) return setError("Username and Email are required");
//     if (panel === "create") {
//       setUsers([...users, { ...form, id: uuid() }]);
//     } else {
//       setUsers(users.map((u) => (u.id === form.id ? form : u)));
//     }
//     setForm(emptyForm);
//     setPanel("list");
//     setError("");
//   };

//   const handleDelete = () => {
//     setUsers(users.filter((u) => !selectedIds.includes(u.id)));
//     setSelectedIds([]);
//     setConfirmOpen(false);
//   };

//   /* renders */
//   const ListView = () => (
//     <Box sx={{ mt: 2 }}>
//       <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
//         <Button variant="contained" onClick={() => setPanel("create")}>Create</Button>
//         {selectedIds.length > 0 && (
//           <Button color="error" onClick={() => setConfirmOpen(true)}>
//             Delete selected ({selectedIds.length})
//           </Button>
//         )}
//         <TextField size="small" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} sx={{ ml: "auto", width: 250 }} />
//       </Stack>

//       <TableContainer component={Paper} variant="outlined">
//         <Table size="small">
//           <TableHead>
//             <TableRow>
//               <TableCell padding="checkbox">
//                 <Checkbox
//                   indeterminate={selectedIds.length>0 && selectedIds.length<users.length}
//                   checked={users.length>0 && selectedIds.length===users.length}
//                   onChange={(_e,checked)=>setSelectedIds(checked?users.map(u=>u.id):[])}
//                 />
//               </TableCell>
//               <TableCell></TableCell>
//               <TableCell>Username</TableCell>
//               <TableCell>Email</TableCell>
//               <TableCell>Password</TableCell>
//               <TableCell>Organization</TableCell>
//             </TableRow>
//           </TableHead>
//           <TableBody>
//             {filtered.length===0 && (
//               <TableRow><TableCell colSpan={6} align="center">There are no items in the table.</TableCell></TableRow>
//             )}
//             {filtered.map((u)=>(
//               <TableRow key={u.id} hover>
//                 <TableCell padding="checkbox">
//                   <Checkbox checked={selectedIds.includes(u.id)} onChange={()=>toggleId(u.id)} />
//                 </TableCell>
//                 <TableCell>
//                   <IconButton size="small" onClick={()=>{setForm(u);setPanel("edit")}}><EditIcon fontSize="inherit"/></IconButton>
//                   <IconButton size="small" onClick={()=>{setSelectedIds([u.id]);setConfirmOpen(true);}}><DeleteIcon fontSize="inherit"/></IconButton>
//                 </TableCell>
//                 <TableCell>{u.username}</TableCell>
//                 <TableCell>{u.email}</TableCell>
//                 <TableCell>{"•".repeat(u.password.length)}</TableCell>
//                 <TableCell>{u.organization}</TableCell>
//               </TableRow>
//             ))}
//           </TableBody>
//         </Table>
//       </TableContainer>

//       <Dialog open={confirmOpen} onClose={()=>setConfirmOpen(false)}>
//         <DialogTitle>Delete Users</DialogTitle>
//         <DialogContent><DialogContentText>Are you sure you want to delete selected records?</DialogContentText></DialogContent>
//         <DialogActions>
//           <Button onClick={()=>setConfirmOpen(false)}>Cancel</Button>
//           <Button color="error" onClick={handleDelete}>OK</Button>
//         </DialogActions>
//       </Dialog>
//     </Box>
//   );

//   const FormView = () => (
//     <Box sx={{ maxWidth: 520, mt: 2 }}>
//       {error && <Alert severity="error" sx={{ mb:2 }}>{error}</Alert>}
//       <Stack spacing={3}>
//         <TextField label="Username" value={form.username} onChange={(e)=>setForm({...form,username:e.target.value})} required />
//         <TextField label="Email" value={form.email} onChange={(e)=>setForm({...form,email:e.target.value})} required />
//         <TextField label="Password" type="password" value={form.password} onChange={(e)=>setForm({...form,password:e.target.value})} />
//         <TextField label="Organization" value={form.organization} onChange={(e)=>setForm({...form,organization:e.target.value})} />
//         <Stack direction="row" spacing={2}>
//           <Button variant="contained" onClick={handleSave}>Save</Button>
//           <Button onClick={()=>{setForm(emptyForm);setPanel("list");}}>Cancel</Button>
//         </Stack>
//       </Stack>
//     </Box>
//   );

//   return (
//     <Box sx={{ p:3 }}>
//       <Tabs value={panel} onChange={(_e,v)=>setPanel(v)} indicatorColor="primary" textColor="primary">
//         <Tab value="list" label="List"/>
//         <Tab value="create" label="Create"/>
//         {panel==="edit" && <Tab value="edit" label="Edit" />}
//       </Tabs>
//       {panel==="list" && <ListView/>}
//       {panel!=="list" && <FormView/>}
//     </Box>
//   );
// };

// /*************************************************************************
//  * History Log                                                           *
//  *************************************************************************/
// const HistoryLogPage = () => {
//   const [panel, setPanel] = useState("list");
//   const [logs, setLogs] = useState(SEED_LOGS);
//   const [search, setSearch] = useState("");
//   const [selectedIds, setSelectedIds] = useState([]);
//   const [confirmOpen, setConfirmOpen] = useState(false);
//   const emptyForm = { id: null, name: "", user: "", text: "", test: false };
//   const [form, setForm] = useState(emptyForm);
//   const [error, setError] = useState("");

//   /* helpers */
//   const filtered = logs.filter((l)=>
//     [l.name, l.user, l.text].some((f)=>f.toLowerCase().includes(search.toLowerCase()))
//   );

//   const toggleId = (id)=>setSelectedIds(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);

//   const handleSave = ()=>{
//     if(!form.name) return setError("Name is required");
//     if(panel==="create") setLogs([...logs,{...form,id:uuid()}]);
//     else setLogs(logs.map(l=>l.id===form.id?form:l));
//     setForm(emptyForm);
//     setPanel("list");
//     setError("");
//   };
//   const handleDelete=()=>{setLogs(logs.filter(l=>!selectedIds.includes(l.id)));setSelectedIds([]);setConfirmOpen(false);} ;

//   /* views */
//   const ListView = () => (
//     <Box sx={{ mt:2 }}>
//       <Stack direction="row" spacing={2} alignItems="center" sx={{ mb:2 }}>
//         <Button variant="contained" onClick={()=>setPanel("create")}>Create</Button>
//         {selectedIds.length>0 && <Button color="error" onClick={()=>setConfirmOpen(true)}>Delete selected ({selectedIds.length})</Button>}
//         <TextField size="small" placeholder="Search" value={search} onChange={(e)=>setSearch(e.target.value)} sx={{ ml:"auto", width:250 }}/>
//       </Stack>
//       <TableContainer component={Paper} variant="outlined">
//         <Table size="small">
//           <TableHead>
//             <TableRow>
//               <TableCell padding="checkbox">
//                 <Checkbox indeterminate={selectedIds.length>0&&selectedIds.length<logs.length} checked={logs.length>0&&selectedIds.length===logs.length} onChange={(_e,ch)=>setSelectedIds(ch?logs.map(l=>l.id):[])} />
//               </TableCell>
//               <TableCell></TableCell>
//               <TableCell>Name</TableCell>
//               <TableCell>User Name</TableCell>
//               <TableCell>Text</TableCell>
//             </TableRow>
//           </TableHead>
//           <TableBody>
//             {filtered.length===0 && <TableRow><TableCell colSpan={5} align="center">There are no items in the table.</TableCell></TableRow>}
//             {filtered.map((l)=>(
//               <TableRow key={l.id} hover>
//                 <TableCell padding="checkbox"><Checkbox checked={selectedIds.includes(l.id)} onChange={()=>toggleId(l.id)}/></TableCell>
//                 <TableCell>
//                   <IconButton size="small" onClick={()=>{setForm(l);setPanel("edit");}}><EditIcon fontSize="inherit"/></IconButton>
//                   <IconButton size="small" onClick={()=>{setSelectedIds([l.id]);setConfirmOpen(true);}}><DeleteIcon fontSize="inherit"/></IconButton>
//                 </TableCell>
//                 <TableCell>{l.name}</TableCell>
//                 <TableCell>{l.user}</TableCell>
//                 <TableCell>{l.text}</TableCell>
//               </TableRow>
//             ))}
//           </TableBody>
//         </Table>
//       </TableContainer>

//       <Dialog open={confirmOpen} onClose={()=>setConfirmOpen(false)}>
//         <DialogTitle>Delete Logs</DialogTitle>
//         <DialogContent><DialogContentText>Are you sure you want to delete selected records?</DialogContentText></DialogContent>
//         <DialogActions>
//           <Button onClick={()=>setConfirmOpen(false)}>Cancel</Button>
//           <Button color="error" onClick={handleDelete}>OK</Button>
//         </DialogActions>
//       </Dialog>
//     </Box>
//   );

//   const FormView = ()=>(
//     <Box sx={{ maxWidth:520, mt:2 }}>
//       {error && <Alert severity="error" sx={{ mb:2 }}>{error}</Alert>}
//       <Stack spacing={3}>
//         <TextField label="Name" value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})} required />
//         <FormControl fullWidth>
//           <InputLabel>User</InputLabel>
//           <Select label="User" value={form.user} onChange={(e)=>setForm({...form,user:e.target.value})}>
//             {["", ...SEED_USERS.map(u=>u.username)].map((u)=><MenuItem key={u} value={u}>{u||""}</MenuItem>)}
//           </Select>
//         </FormControl>
//         <TextField label="Text" value={form.text} onChange={(e)=>setForm({...form,text:e.target.value})} />
//         <Stack direction="row" spacing={2}>
//           <Button variant="contained" onClick={handleSave}>Save</Button>
//           <Button onClick={()=>{setForm(emptyForm);setPanel("list");}}>Cancel</Button>
//         </Stack>
//       </Stack>
//     </Box>
//   );

//   return (
//     <Box sx={{ p:3 }}>
//       <Tabs value={panel} onChange={(_e,v)=>setPanel(v)} indicatorColor="primary" textColor="primary">
//         <Tab value="list" label="List" />
//         <Tab value="create" label="Create" />
//         {panel==="edit" && <Tab value="edit" label="Edit"/>}
//       </Tabs>
//       {panel==="list" && <ListView/>}
//       {panel!=="list" && <FormView/>}
//     </Box>
//   );
// };

// export default AdminDashboard;








import React, { useState } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  Tabs,
  Tab,
  Box,
  IconButton,
  Button,
  Stack,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Checkbox,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Alert,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Menu,
} from "@mui/material";
import { Edit as EditIcon, Delete as DeleteIcon } from "@mui/icons-material";
import { Routes, Route, useNavigate, Navigate, useLocation } from "react-router-dom";
import { v4 as uuid } from "uuid";

/************************ Seed data *************************/
const SEED_USERS = [
  { id: uuid(), username: "zpy9", email: "2@2.com", password: "hunter2", organization: "USYD" },
  { id: uuid(), username: "stephen", email: "3@3.com", password: "p@ssw0rd", organization: "UNSW" },
];
const SEED_LOGS = [];

/********************** Admin shell *************************/
const AdminDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const pathToTab = {
    "/admin/home": 0,
    "/admin/user": 1,
    "/admin/history": 2,
  };
  const currentTab = pathToTab[location.pathname] ?? 0;

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#fafafa" }}>
      <AppBar position="static" color="default" elevation={1}>
        <Toolbar>
          <Typography variant="h6" fontWeight="bold" sx={{ mr: 4 }}>
            Admin Dashboard
          </Typography>
          <Tabs
            value={currentTab}
            onChange={(_e, v) => navigate(Object.keys(pathToTab)[v])}
            indicatorColor="primary"
            textColor="primary"
          >
            <Tab label="Home" />
            <Tab label="User" />
            <Tab label="History Log" />
          </Tabs>
        </Toolbar>
      </AppBar>

      <Routes>
        <Route index element={<Navigate to="home" replace />} />
        <Route path="home" element={<HomePage />} />
        <Route path="user/*" element={<UserPage />} />
        <Route path="history/*" element={<HistoryLogPage />} />
      </Routes>
    </Box>
  );
};

/************************ Home ******************************/
const HomePage = () => (
  <Stack alignItems="center" justifyContent="center" sx={{ mt: 10 }}>
    <Typography variant="h4">Welcome, Admin 👋</Typography>
  </Stack>
);

/**************** Temporary User stub **********************/
const UserPage = () => {
  /* tabs inside */
  const [panel, setPanel] = useState("list");
  const [users, setUsers] = useState(SEED_USERS);
  const [selectedIds, setSelectedIds] = useState([]);
  const [search, setSearch] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const emptyForm = { id: null, username: "", email: "", password: "", organization: "" };
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  /* helpers */
  const filtered = users.filter((u) =>
    [u.username, u.email, u.organization].some((f) => f.toLowerCase().includes(search.toLowerCase()))
  );

  const toggleId = (id) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  /* CRUD */
  const handleSave = () => {
    if (!form.username || !form.email) return setError("Username and Email are required");
    if (panel === "create") {
      setUsers([...users, { ...form, id: uuid() }]);
    } else {
      setUsers(users.map((u) => (u.id === form.id ? form : u)));
    }
    setForm(emptyForm);
    setPanel("list");
    setError("");
  };

  const handleDelete = () => {
    setUsers(users.filter((u) => !selectedIds.includes(u.id)));
    setSelectedIds([]);
    setConfirmOpen(false);
  };

  /* renders */
  const ListView = () => (
    <Box sx={{ mt: 2 }}>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
        <Button variant="contained" onClick={() => setPanel("create")}>Create</Button>
        {selectedIds.length > 0 && (
          <Button color="error" onClick={() => setConfirmOpen(true)}>
            Delete selected ({selectedIds.length})
          </Button>
        )}
        <TextField size="small" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} sx={{ ml: "auto", width: 250 }} />
      </Stack>

      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox">
                <Checkbox
                  indeterminate={selectedIds.length>0 && selectedIds.length<users.length}
                  checked={users.length>0 && selectedIds.length===users.length}
                  onChange={(_e,checked)=>setSelectedIds(checked?users.map(u=>u.id):[])}
                />
              </TableCell>
              <TableCell></TableCell>
              <TableCell>Username</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Password</TableCell>
              <TableCell>Organization</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.length===0 && (
              <TableRow><TableCell colSpan={6} align="center">There are no items in the table.</TableCell></TableRow>
            )}
            {filtered.map((u)=>(
              <TableRow key={u.id} hover>
                <TableCell padding="checkbox">
                  <Checkbox checked={selectedIds.includes(u.id)} onChange={()=>toggleId(u.id)} />
                </TableCell>
                <TableCell>
                  <IconButton size="small" onClick={()=>{setForm(u);setPanel("edit")}}><EditIcon fontSize="inherit"/></IconButton>
                  <IconButton size="small" onClick={()=>{setSelectedIds([u.id]);setConfirmOpen(true);}}><DeleteIcon fontSize="inherit"/></IconButton>
                </TableCell>
                <TableCell>{u.username}</TableCell>
                <TableCell>{u.email}</TableCell>
                <TableCell>{"•".repeat(u.password.length)}</TableCell>
                <TableCell>{u.organization}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={confirmOpen} onClose={()=>setConfirmOpen(false)}>
        <DialogTitle>Delete Users</DialogTitle>
        <DialogContent><DialogContentText>Are you sure you want to delete selected records?</DialogContentText></DialogContent>
        <DialogActions>
          <Button onClick={()=>setConfirmOpen(false)}>Cancel</Button>
          <Button color="error" onClick={handleDelete}>OK</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );

  const FormView = () => (
    <Box sx={{ maxWidth: 520, mt: 2 }}>
      {error && <Alert severity="error" sx={{ mb:2 }}>{error}</Alert>}
      <Stack spacing={3}>
        <TextField label="Username" value={form.username} onChange={(e)=>setForm({...form,username:e.target.value})} required />
        <TextField label="Email" value={form.email} onChange={(e)=>setForm({...form,email:e.target.value})} required />
        <TextField label="Password" type="password" value={form.password} onChange={(e)=>setForm({...form,password:e.target.value})} />
        <TextField label="Organization" value={form.organization} onChange={(e)=>setForm({...form,organization:e.target.value})} />
        <Stack direction="row" spacing={2}>
          <Button variant="contained" onClick={handleSave}>Save</Button>
          <Button onClick={()=>{setForm(emptyForm);setPanel("list");}}>Cancel</Button>
        </Stack>
      </Stack>
    </Box>
  );

  return (
    <Box sx={{ p:3 }}>
      <Tabs value={panel} onChange={(_e,v)=>setPanel(v)} indicatorColor="primary" textColor="primary">
        <Tab value="list" label="List"/>
        <Tab value="create" label="Create"/>
        {panel==="edit" && <Tab value="edit" label="Edit" />}
      </Tabs>
      {panel==="list" && <ListView/>}
      {panel!=="list" && <FormView/>}
    </Box>
  );
};
/******************** History Log ***************************/
const HistoryLogPage = () => {
  const [panel, setPanel] = useState("list");
  const [logs, setLogs] = useState(SEED_LOGS);
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const emptyForm = { id: "", name: "", user: "", text: "", test: false };
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  // filter dropdown
  const [filterField, setFilterField] = useState("all"); // all | name | testie
  const [anchorElFilter, setAnchorElFilter] = useState(null);

  /* helpers */
  const filtered = logs.filter((l) => {
    const term = search.toLowerCase();
    const pick = (field) => field?.toLowerCase().includes(term);
    if (filterField === "name") return pick(l.name);
    if (filterField === "testie") return l.test && pick("testie");
    return [l.name, l.user, l.text].some(pick);
  });

  const toggleId = (id) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  /* CRUD */
  const handleSave = () => {
    if (!form.name) return setError("Name is required");
    if (panel === "create") setLogs([...logs, { ...form, id: uuid() }]);
    else setLogs(logs.map((l) => (l.id === form.id ? form : l)));
    setForm(emptyForm);
    setPanel("list");
    setError("");
  };

  const handleDelete = () => {
    setLogs(logs.filter((l) => !selectedIds.includes(l.id)));
    setSelectedIds([]);
    setConfirmOpen(false);
  };

  /* List view */
  const ListView = () => (
    <Box sx={{ mt: 2 }}>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
        {/* Filter dropdown */}
        <Button variant="outlined" onClick={(e) => setAnchorElFilter(e.currentTarget)}>
          {filterField === "all" ? "Add Filter" : `Filter: ${filterField === "name" ? "Name" : "Testie"}`}
        </Button>
        <Menu anchorEl={anchorElFilter} open={Boolean(anchorElFilter)} onClose={() => setAnchorElFilter(null)}>
          <MenuItem selected={filterField === "all"} onClick={() => { setFilterField("all"); setAnchorElFilter(null); }}>All</MenuItem>
          <MenuItem selected={filterField === "name"} onClick={() => { setFilterField("name"); setAnchorElFilter(null); }}>Name</MenuItem>
          <MenuItem selected={filterField === "testie"} onClick={() => { setFilterField("testie"); setAnchorElFilter(null); }}>Testie</MenuItem>
        </Menu>

        {/* Search box */}
        <TextField
          size="small"
          placeholder="Search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ ml: "auto", width: 250 }}
        />
      </Stack>

      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox">
                <Checkbox
                  indeterminate={selectedIds.length > 0 && selectedIds.length < logs.length}
                  checked={logs.length > 0 && selectedIds.length === logs.length}
                  onChange={(_e, ch) => setSelectedIds(ch ? logs.map((l) => l.id) : [])}
                />
              </TableCell>
              <TableCell />
              <TableCell>Name</TableCell>
              <TableCell>User Name</TableCell>
              <TableCell>Text</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  There are no items in the table.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((l) => (
              <TableRow key={l.id} hover>
                <TableCell padding="checkbox">
                  <Checkbox checked={selectedIds.includes(l.id)} onChange={() => toggleId(l.id)} />
                </TableCell>
                <TableCell>
                  <IconButton size="small" onClick={() => { setForm(l); setPanel("edit"); }}>
                    <EditIcon fontSize="inherit" />
                  </IconButton>
                  <IconButton size="small" onClick={() => { setSelectedIds([l.id]); setConfirmOpen(true); }}>
                    <DeleteIcon fontSize="inherit" />
                  </IconButton>
                </TableCell>
                <TableCell>{l.name}</TableCell>
                <TableCell>{l.user}</TableCell>
                <TableCell>{l.text}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Delete confirm */}
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>Delete Logs</DialogTitle>
        <DialogContent>
          <DialogContentText>Are you sure you want to delete selected records?</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>Cancel</Button>
          <Button color="error" onClick={handleDelete}>OK</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );

  /* Form view */
  const FormView = () => (
    <Box sx={{ maxWidth: 520, mt: 2 }}>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Stack spacing={3}>
        <TextField label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <FormControl fullWidth>
          <InputLabel>User</InputLabel>
          <Select label="User" value={form.user} onChange={(e) => setForm({ ...form, user: e.target.value })}>
            {SEED_USERS.map((u) => (
              <MenuItem key={u.username} value={u.username}>{u.username}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <TextField label="Text" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
        <Stack direction="row" spacing={2}>
          <Button variant="contained" onClick={handleSave}>Save</Button>
          <Button onClick={() => { setForm(emptyForm); setPanel("list"); }}>Cancel</Button>
        </Stack>
      </Stack>
    </Box>
  );

  return (
    <Box sx={{ p: 3 }}>
      <Tabs value={panel} onChange={(_e, v) => setPanel(v)} indicatorColor="primary" textColor="primary">
        <Tab value="list" label="List" />
        <Tab value="create" label="Create" />
        {panel === "edit" && <Tab value="edit" label="Edit" />}
      </Tabs>
      {panel === "list" ? <ListView /> : <FormView />}
    </Box>
  );
};

export default AdminDashboard;