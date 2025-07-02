// import React from 'react';
// import { Box, Button, Typography } from '@mui/material';

// function TrainAndInfer() {

//   return (
//     <Box
//       sx={{
//         height: '100vh',
//         display: 'flex',
//         flexDirection: 'column',
//         justifyContent: 'center',
//         alignItems: 'center',
//         bgcolor: '#fff',
//       }}
//     >
//       {/* 包一层 Box 用于控制标题位置 */}
//       <Box sx={{ position: 'relative', top: '-100px' }}>
//         <Typography  sx={{ fontSize: '60px', fontWeight: 'bold' }}>
//         Train{"\u00A0\u00A0"}&{"\u00A0\u00A0"}Infer
//         </Typography>
//       </Box>

//       {/* 按钮区域（保持不动） */}
//       <Box
//         sx={{
//           display: 'flex',
//           gap: 4,
//         }}
//       >
//         <Button
//           variant="contained"
//           color="primary"
//           size="large"
//           sx={{ minWidth: 120 }}
//         >
//           TRAIN
//         </Button>
//         <Button
//           variant="contained"
//           color="primary"
//           size="large"
//           sx={{ minWidth: 120 }}
//         >
//           INFER
//         </Button>
//       </Box>
//     </Box>
//   );
// }

// export default TrainAndInfer;


import React from 'react';
import { Box, Button, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom'; // useNavigate

function TrainAndInfer() {
  const navigate = useNavigate(); 

  return (
    <Box
      sx={{
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        bgcolor: '#fff',
      }}
    >
      {/* 标题 */}
      <Box sx={{ position: 'relative', top: '-100px' }}>
        <Typography sx={{ fontSize: '60px', fontWeight: 'bold' }}>
          Train{"\u00A0\u00A0"}&{"\u00A0\u00A0"}Infer
        </Typography>
      </Box>

      {/* 按钮区域 */}
      <Box
        sx={{
          display: 'flex',
          gap: 4,
        }}
      >
        <Button
          variant="contained"
          color="primary"
          size="large"
          sx={{ minWidth: 120 }}
          onClick={() => navigate('/TrainPreview')} // TrainPreview
        >
          TRAIN
        </Button>

        <Button
          variant="contained"
          color="primary"
          size="large"
          sx={{ minWidth: 120 }}
          onClick={() => navigate('/InferParameter')} // InferParameter
        >
          INFER
        </Button>
      </Box>
    </Box>
  );
}

export default TrainAndInfer;
