import { useState } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
  RadioGroup, FormControlLabel, Radio, TextField, Typography, Box, FormControl, FormLabel
} from '@mui/material';

// BackgroundModal component for setting the background style
export default function BackgroundModal({ open, onClose, onSave, initialConfig }) {
  // State variables for different background settings
  const [type, setType] = useState(initialConfig?.type || 'solid');
  const [color, setColor] = useState(initialConfig?.color || '#FFFFFF');
  const [colors, setColors] = useState(initialConfig?.colors || ['#FFFFFF', '#000000']);
  const [direction, setDirection] = useState(initialConfig?.direction || 'to bottom');
  const [imageUrl, setImageUrl] = useState(initialConfig?.imageUrl || '');
  const [applyOption, setApplyOption] = useState('current'); // Apply option for setting background on slides

  // Save the current configuration when "Save" button is clicked
  const handleSave = () => {
    let config = { type };
    if (type === 'solid') {
      config.color = color;
    } else if (type === 'gradient') {
      config.colors = colors;
      config.direction = direction;
    } else if (type === 'image') {
      config.imageUrl = imageUrl;
    }
    onSave(config, applyOption); 
  };

  // Preview style function for displaying the background setting
  const getPreviewStyle = () => {
    if (type === 'solid') {
      return { backgroundColor: color };
    } else if (type === 'gradient') {
      return {
        backgroundImage: `linear-gradient(${direction}, ${colors.join(', ')})`,
      };
    } else if (type === 'image') {
      return {
        backgroundImage: `url(${imageUrl})`,
        backgroundPosition: 'center',
        backgroundSize: 'contain', 
        backgroundRepeat: 'no-repeat',
      };
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Background</DialogTitle>
      <DialogContent>
        {/* Radio group for selecting background type */}
        <RadioGroup
          value={type}
          onChange={(e) => setType(e.target.value)}
          row
          sx={{ mb: 2 }}
        >
          <FormControlLabel value="solid" control={<Radio />} label="Solid Color" />
          <FormControlLabel value="gradient" control={<Radio />} label="Gradient" />
          <FormControlLabel value="image" control={<Radio />} label="Image" />
        </RadioGroup>

        {/* Input for solid color background */}
        {type === 'solid' && (
          <TextField
            label="Color"
            type="color"
            fullWidth
            value={color}
            onChange={(e) => setColor(e.target.value)}
          />
        )}

        {/* Inputs for gradient background */}
        {type === 'gradient' && (
          <>
            <TextField
              label="Color 1"
              type="color"
              fullWidth
              value={colors[0]}
              onChange={(e) => setColors([e.target.value, colors[1]])}
              sx={{ mb: 2 }}
              data-testid="color-1-input"
            />
            <TextField
              label="Color 2"
              type="color"
              fullWidth
              value={colors[1]}
              onChange={(e) => setColors([colors[0], e.target.value])}
              sx={{ mb: 2 }}
              data-testid="color-2-input" 
            />
            <TextField
              label="Direction (e.g., to bottom, to right)"
              fullWidth
              value={direction}
              onChange={(e) => setDirection(e.target.value)}
              data-testid="direction-input"
            />
          </>
        )}

        {/* Input for image URL background */}
        {type === 'image' && (
          <TextField
            label="Image URL"
            fullWidth
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
          />
        )}

        {/* Preview area for displaying the selected background */}
        <Typography variant="subtitle1" sx={{ mt: 3 }}>
          Preview:
        </Typography>
        <Box
          sx={{
            width: '100%',
            height: '150px',
            border: '1px solid #ccc',
            mt: 1,
            ...getPreviewStyle(),
          }}
        />

        {/* Radio group for selecting which slides the background will apply to */}
        <FormControl component="fieldset" sx={{ mt: 3 }}>
          <FormLabel component="legend">Apply to</FormLabel>
          <RadioGroup
            value={applyOption}
            onChange={(e) => setApplyOption(e.target.value)}
          >
            <FormControlLabel value="current" control={<Radio />} label="Only this slide" />
            <FormControlLabel value="all" control={<Radio />} label="All slides" />
            <FormControlLabel value="default" control={<Radio />} label="Set as default" />
          </RadioGroup>
        </FormControl>
      </DialogContent>
      
      {/* Dialog actions for cancel and save */}
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} color="primary" data-testid="save-color">
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}
