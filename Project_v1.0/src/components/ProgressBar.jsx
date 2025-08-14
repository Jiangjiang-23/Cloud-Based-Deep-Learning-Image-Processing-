import React from 'react';
import { Box, Typography } from '@mui/material';

const ProgressBar = ({ currentStage,hideUpload = false }) => {
  const stages = [
    ...(hideUpload ? [] : ['upload']),
    'history',
    'preview',
    'preprocess', 
    'train & infer',
    'options',
    'train stage 1',
    'train stage 2',
    'download'
  ];

  const getStageIndex = (stage) => {
    const stageMap = {
      'upload': 0,
      'history': 0,
      'preview': 1,
      'preprocess': 2,
      'train & infer': 3,
      'options': 4,
      'train stage 1': 5,
      'train stage 2': 6,
      'download': 7
    };
    return stageMap[stage] || 0;
  };

  const currentIndex = getStageIndex(currentStage);

  return (
    <Box sx={{ 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      gap: 1
    }}>
      {stages.map((stage, index) => {
        const isCompleted = index < currentIndex;
        const isCurrent = index === currentIndex;
        
        return (
          <Box key={stage} sx={{ display: 'flex', alignItems: 'center' }}>
            {/* Stage Block */}
            <Box sx={{
              px: 2,
              py: 0.75,
              borderRadius: 1,
              backgroundColor: isCompleted ? '#4CAF50' : isCurrent ? '#2196F3' : '#9E9E9E',
              color: 'white',
              fontSize: '0.95rem',
              fontWeight: isCurrent ? 600 : 400,
              minWidth: '80px',
              textAlign: 'center',
              textTransform: 'capitalize',
              boxShadow: isCurrent ? '0 2px 8px rgba(33, 150, 243, 0.3)' : 'none',
              transition: 'all 0.3s ease'
            }}>
              {stage}
            </Box>
            
            {/* Arrow (except for last stage) */}
            {index < stages.length - 1 && (
              <Box sx={{
                mx: 0.5,
                width: 0,
                height: 0,
                borderTop: '4px solid transparent',
                borderBottom: '4px solid transparent',
                borderLeft: `6px solid ${isCompleted ? '#4CAF50' : '#9E9E9E'}`,
                transition: 'all 0.3s ease'
              }} />
            )}
          </Box>
        );
      })}
    </Box>
  );
};

export default ProgressBar;