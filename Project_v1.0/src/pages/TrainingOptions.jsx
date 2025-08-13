// // src/pages/TrainingOptions.jsx


// import React, { useEffect, useState } from "react";
// import {
//   AppBar,
//   Toolbar,
//   Avatar,
//   Box,
//   Button,
//   Typography,
//   TextField,
//   FormControl,
//   InputLabel,
//   Select,
//   MenuItem,
//   Checkbox,
//   FormControlLabel,
//   Paper,
//   Grid
// } from "@mui/material";
// import { useNavigate, useLocation } from "react-router-dom";
// import Logout from "./Logout.jsx";
// import axios from "axios";

// // function 1: to get the user profile

// function TrainingOptions({ token: propToken, setToken }) {
//   const navigate = useNavigate();
//   const location = useLocation();

//   /* -------------------- Auth & avatar -------------------- */
//   const [token] = useState(() => propToken || localStorage.getItem("token") || "");
//   const [avatar, setAvatar] = useState(localStorage.getItem("avatar") || "");
//   const historyId = new URLSearchParams(location.search).get("history_id") || "";

//   useEffect(() => {
//     const fetchAvatar = async () => {
//       try {
//         const { data } = await axios.get("/api/profile", { headers: { Authorization: `Bearer ${token}` } });
//         setAvatar(data.avatarUrl || "");
//         localStorage.setItem("avatar", data.avatarUrl || "");
//       } catch (err) {
//         console.error("Failed to fetch avatar", err);
//       }
//     };
//     if (token) fetchAvatar();
//   }, [token]);

// // function 2: send the training options
// // this function is used when we want to call it and send immediately, but here we send only when clicking the Go
// // so, abandoned
// // async function sendTrainingOptions() {
// //   try {
// //     const token = localStorage.getItem("token");
// //     // const historyId = "history_001"; // already defined, by searching from URL

// //     const payload = {
// //       stage: "stage1",
// //       history_id: historyId,
// //       n_epochs: 
// //       crop_size:
// //       num_crops
// //     };

// //     const res = await axios.post(
// //       "/api/train-stage",
// //       payload,
// //       {
// //         headers: {
// //           "Content-Type": "application/json",
// //           Authorization: 'Bearer ${token}'
// //         }
// //       }
// //     );

// //     console.log("Server response:", res.data);
// //   } catch (err) {
// //     console.error("Error sending training options:", err);
// //   }
// // }

// // sendTrainingOptions();


//   /* -------------------- State -------------------- */
//   // const empty = { option1: "", option2: "", option3: "", option4: "" };
//   // const defaultsStage2 = { option1: "def1", option2: "def2", option3: "B", option4: "Y" }; // can be adjusted as needed

//   // const [stage1, setStage1] = useState(empty);
//   // const [stage2, setStage2] = useState(defaultsStage2);
//   // const [trainAll, setTrainAll] = useState(false); // false = default value and cannot be edited

//   // /** ----------------------------------------- **/
//   // new added, modify the options choice
//   // --- Stage 1 / Stage 2 basic options ---
//   const [s1Epochs, setS1Epochs] = useState(100);
//   const [s1CropSize, setS1CropSize] = useState(16);  // Reduced from 32 to 16 to avoid tensor size mismatch
//   const [s1NumCrops, setS1NumCrops] = useState(2600);

//   const [s2Epochs, setS2Epochs] = useState(100);
//   const [s2CropSize, setS2CropSize] = useState(24);  // Reduced from 48 to 24 to avoid tensor size mismatch
//   const [s2NumCrops, setS2NumCrops] = useState(2600);
//   const [trainAll, setTrainAll] = useState(false);
//   // /** ----------------------------------------- **/

//   const changeStage = (setter) => (field) => (e) => {
//     setter((prev) => ({ ...prev, [field]: e.target.value }));
//   };

//   // /* -------------------- Submit -------------------- */
//   // const handleGo = async () => {
//   //   try {
//   //     // TODO: replace with real endpoint
//   //     /*
//   //     await axios.post(
//   //       "/api/train/options",
//   //       { stage1, stage2, trainAll, historyId },
//   //       { headers: { Authorization: `Bearer ${token}` } }
//   //     );
//   //     */
//   //     const target = historyId ? `/TrainingStage1?history_id=${historyId}` : "/TrainingStage1";
//   //     navigate(target);
//   //   } catch (err) {
//   //     console.error("Failed to submit training options", err);
//   //   }
//   // };

//   /* -------------------- Submit -------------------- */
//   // function 3: handleGo, send the stage 1 variables
//   // used in Go button click
//   const handleGo = async () => {
//     try {
//       // use a 2 level dictionary to index the varibale
//       const options = {
//         stage1: {
//           n_epochs: s1Epochs ? Number(s1Epochs) : 100,
//           crop_size: s1CropSize ? Number(s1CropSize) : 16,
//           num_crops: s1NumCrops ? Number(s1NumCrops) : 2600,
//         },
//         stage2: {
//           n_epochs: s2Epochs ? Number(s2Epochs) : 100,
//           crop_size: s2CropSize ? Number(s2CropSize) : 24,
//           num_crops: s2NumCrops ? Number(s2NumCrops) : 2600,
//         },
//       };
//       sessionStorage.setItem('trainOptions', JSON.stringify(options)); // save the variables on the safari

//       // post the stage 1 related things to backend first
//       const token = localStorage.getItem('token') || ''; // line 53, sendTrainingOptions there is a token
//       await axios.post('/api/train-stage',
//         {
//           stage: 'stage1',
//           history_id: historyId,
//           // Basic parameters
//           n_epochs: options.stage1.n_epochs,
//           crop_size: options.stage1.crop_size,
//           num_crops: options.stage1.num_crops,
//           // Advanced parameters with default values (same as backend defaults)
//           gen_lr: 0.00005,
//           disc_lr: 0.00005,
//           w_cycle_loss: 8.0,
//           w_identity_loss: 0.0,
//           train_batch_size: 4,
//           test_batch_size: 4,
//           gen_numResBlocks: 6,
//           disc_numInterBlocks: 2,
//         },
//         {
//           headers: {
//             'Content-Type': 'application/json',
//             Authorization: `Bearer ${token}`,
//           },
//         }
//       );

//       // If trainAll is checked, also post stage 2 immediately
//       // Otherwise, stage 2 will be handled later in TrainingStage1.jsx when user clicks NEXT
//       if (trainAll) {
//         await axios.post('/api/train-stage',
//           {
//             stage: 'stage2',
//             history_id: historyId,
//             // Basic parameters
//             n_epochs: options.stage2.n_epochs,
//             crop_size: options.stage2.crop_size,
//             num_crops: options.stage2.num_crops,
//             // Advanced parameters with default values (same as backend defaults for stage2)
//             gen_lr: 0.00006,
//             disc_lr: 0.00006,
//             train_batch_size: 4,
//             test_batch_size: 2,
//             gen_numResBlocks: 4,
//             disc_numInterBlocks: 2,
//           },
//           {
//             headers: {
//               'Content-Type': 'application/json',
//               Authorization: `Bearer ${token}`,
//             },
//           }
//         );
//       }

//       const target = historyId ? `/TrainingStage1?history_id=${historyId}` : '/TrainingStage1';
//       navigate(target);
//     } catch (err) {
//       console.error('Failed to submit training options', err);
//       // can notify users about the error
//     }
//   };

//   /* -------------------- Reusable field component -------------------- */
//   const renderFields = (data, onChange, disabled) => (
//     <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
//       <TextField
//         label="Option 1"
//         variant="outlined"
//         value={data.option1}
//         onChange={onChange("option1")}
//         fullWidth
//         disabled={disabled}
//       />
//       <TextField
//         label="Option 2"
//         variant="outlined"
//         value={data.option2}
//         onChange={onChange("option2")}
//         fullWidth
//         disabled={disabled}
//       />
//       <FormControl fullWidth disabled={disabled}>
//         <InputLabel id="opt3">Option 3</InputLabel>
//         <Select labelId="opt3" label="Option 3" value={data.option3} onChange={onChange("option3")}>
//           {['A', 'B', 'C'].map((v) => (
//             <MenuItem key={v} value={v}>{v}</MenuItem>
//           ))}
//         </Select>
//       </FormControl>
//       <FormControl fullWidth disabled={disabled}>
//         <InputLabel id="opt4">Option 4</InputLabel>
//         <Select labelId="opt4" label="Option 4" value={data.option4} onChange={onChange("option4")}>
//           {['X', 'Y', 'Z'].map((v) => (
//             <MenuItem key={v} value={v}>{v}</MenuItem>
//           ))}
//         </Select>
//       </FormControl>
//     </Box>
//   );

//   /* -------------------------- UI ------------------------- */
//   return (
//     <Box>
//       <AppBar position="static" sx={{ bgcolor: "#333" }}>
//         <Toolbar>
//           <Button onClick={() => navigate("/dashboard")} sx={{ color: "white", fontWeight: "bold", textTransform: "none", fontSize: "1.2rem" }}>
//             Dashboard
//           </Button>
//           <Box sx={{ flexGrow: 1 }} />
//           <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
//             <Avatar alt="User Avatar" src={avatar || undefined} sx={{ cursor: "pointer", bgcolor: avatar ? "transparent" : "#eee" }} onClick={() => navigate("/profile")} />
//             {token && <Logout token={token} setToken={setToken} />}
//           </Box>
//         </Toolbar>
//       </AppBar>

//       <Box sx={{ height: "calc(100vh - 64px)", display: "flex", justifyContent: "center", alignItems: "center", bgcolor: "#f5f7fa", p: 2 }}>
//         <Paper elevation={4} sx={{ p: 6, borderRadius: 4, width: 1100, maxWidth: "95%" }}>
//           <Typography variant="h4" fontWeight="bold" align="center" gutterBottom>
//             Options
//           </Typography>

//           <Grid container spacing={6}>
//             <Grid item xs={12} md={6}>
//               <Typography variant="h5" sx={{ mb: 2, fontWeight: 700 }}>Stage 1</Typography>

//               <TextField
//                 label="Epochs"
//                 type="number"
//                 fullWidth
//                 margin="normal"
//                 value={s1Epochs || ''}
//                 onChange={e => setS1Epochs(e.target.value ? parseInt(e.target.value, 10) : '')}
//                 placeholder="Enter number of epochs (e.g., 100)"
//                 inputProps={{ min: 1 }}
//               />
//               <TextField
//                 label="Crop Size"
//                 type="number"
//                 fullWidth
//                 margin="normal"
//                 value={s1CropSize || ''}
//                 onChange={e => setS1CropSize(e.target.value ? parseInt(e.target.value, 10) : '')}
//                 placeholder="Enter crop size (e.g., 16)"
//                 inputProps={{ min: 1 }}
//               />
//               <TextField
//                 label="Num Crops"
//                 type="number"
//                 fullWidth
//                 margin="normal"
//                 value={s1NumCrops || ''}
//                 onChange={e => setS1NumCrops(e.target.value ? parseInt(e.target.value, 10) : '')}
//                 placeholder="Enter number of crops (e.g., 2600)"
//                 inputProps={{ min: 1 }}
//               />
//             </Grid>

//             <Grid item xs={12} md={6}>
//               <Typography variant="h5" sx={{ mb: 2, fontWeight: 700 }}>Stage 2</Typography>

//               <TextField
//                 label="Epochs"
//                 disabled={!trainAll}
//                 type="number"
//                 fullWidth
//                 margin="normal"
//                 value={s2Epochs || ''}
//                 onChange={e => setS2Epochs(e.target.value ? parseInt(e.target.value, 10) : '')}
//                 placeholder="Enter number of epochs (e.g., 100)"
//                 inputProps={{ min: 1 }}
//               />
//               <TextField
//                 label="Crop Size"
//                 disabled={!trainAll}
//                 type="number"
//                 fullWidth
//                 margin="normal"
//                 value={s2CropSize || ''}
//                 onChange={e => setS2CropSize(e.target.value ? parseInt(e.target.value, 10) : '')}
//                 placeholder="Enter crop size (e.g., 24)"
//                 inputProps={{ min: 1 }}
//               />
//               <TextField
//                 label="Num Crops"
//                 disabled={!trainAll}
//                 type="number"
//                 fullWidth
//                 margin="normal"
//                 value={s2NumCrops || ''}
//                 onChange={e => setS2NumCrops(e.target.value ? parseInt(e.target.value, 10) : '')}
//                 placeholder="Enter number of crops (e.g., 2600)"
//                 inputProps={{ min: 1 }}
//               />
//             </Grid>
//           </Grid>

//           {/* Train all checkbox */}
//           <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 4, mb: 2 }}>
//             <FormControlLabel
//               control={<Checkbox checked={trainAll} onChange={(e) => setTrainAll(e.target.checked)} />}
//               label="Train all"
//             />
//           </Box>

//           {/* Two‑column options */}
//           {/* <Box sx={{ display: "flex", gap: 6, mt: 4, flexWrap: "wrap" }}> */}
//             {/* Stage1 column */}
//             {/* <Box sx={{ flex: "1 1 45%", minWidth: 300 }}>
//               <Typography variant="h6" gutterBottom>Stage 1</Typography>
//               {renderFields(stage1, changeStage(setStage1), false)}
//             </Box> */}

//             {/* Stage2 column */}
//             {/* <Box sx={{ flex: "1 1 45%", minWidth: 300 }}>
//               <Typography variant="h6" gutterBottom>Stage 2</Typography>
//               {renderFields(stage2, changeStage(setStage2), !trainAll)}

//               <FormControlLabel
//                 sx={{ mt: 2 }}
//                 control={<Checkbox checked={trainAll} onChange={(e) => setTrainAll(e.target.checked)} />}
//                 label="Train all"
//               />
//             </Box>
//           </Box> */}


//           {/* Actions */}
//           <Box sx={{ display: "flex", justifyContent: "center", gap: 2, mt: 6 }}>
//             <Button
//               variant="outlined"
//               size="large"
//               onClick={() =>
//                 navigate(historyId ? `/AdvancedTrainingOptions?history_id=${historyId}` : "/AdvancedTrainingOptions")
//               }
//             >
//               Advanced options
//             </Button>
//             <Button variant="contained" color="primary" size="large" onClick={handleGo}>
//               GO
//             </Button>
//           </Box>
//         </Paper>
//       </Box>
//     </Box>
//   );
// }

// export default TrainingOptions;