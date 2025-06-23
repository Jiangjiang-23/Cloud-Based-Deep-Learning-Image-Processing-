import { useState, useEffect } from 'react';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from '@mui/material';

// TextBoxControl component for managing text box properties
export default function TextBoxControl({ open, onClose, onSave, initialData }) {
  // State to hold text box properties, including default values and initial data
  const [textBoxProps, setTextBoxProps] = useState({
    text: '',
    width: 50, // Default width in percentage
    height: 20, // Default height in percentage
    fontSize: '1', // Default font size in em
    color: '#000000', // Default color
    left: 0, // X position in percentage
    top: 0,  // Y position in percentage
    ...initialData,
  });

  // Update text box properties when initialData changes
  useEffect(() => {
    if (initialData) {
      setTextBoxProps(initialData);
    }
  }, [initialData]);

  // Handle input changes and update state
  const handleChange = (e) => {
    const { name, value } = e.target;
    let numericValue = value;

    // Ensure width, height, left, and top are clamped between 0 and 100
    if (['width', 'height', 'left', 'top'].includes(name)) {
      numericValue = Number(value);
      numericValue = Math.min(Math.max(numericValue, 0), 100);
    }

    setTextBoxProps((prev) => ({ ...prev, [name]: numericValue }));
  };

  // Save changes and close the dialog
  const handleSave = () => {
    onSave(textBoxProps);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>{initialData?.key ? 'Edit Text Box' : 'Add Text Box'}</DialogTitle>
      <DialogContent>
        {/* Input for text content */}
        <TextField
          autoFocus
          margin="dense"
          label="Text"
          name="text"
          value={textBoxProps.text}
          onChange={handleChange}
          fullWidth
        />
        
        {/* Width input in percentage */}
        <TextField
          margin="dense"
          label="Width (%)"
          name="width"
          type="number"
          inputProps={{ min: 0, max: 100 }}
          value={textBoxProps.width}
          onChange={handleChange}
          fullWidth
        />

        {/* Height input in percentage */}
        <TextField
          margin="dense"
          label="Height (%)"
          name="height"
          type="number"
          inputProps={{ min: 0, max: 100 }}
          value={textBoxProps.height}
          onChange={handleChange}
          fullWidth
        />

        {/* Font size input in em units */}
        <TextField
          margin="dense"
          label="Font Size (em)"
          name="fontSize"
          type="number"
          inputProps={{ min: 0.1, step: 0.1 }}
          value={textBoxProps.fontSize}
          onChange={handleChange}
          fullWidth
        />

        {/* Color input with a color picker */}
        <TextField
          margin="dense"
          label="Color"
          name="color"
          type="color"
          value={textBoxProps.color}
          onChange={handleChange}
          fullWidth
          InputLabelProps={{
            shrink: true,
          }}
        />

        {/* Position fields for X (Left) and Y (Top) in percentage */}
        <TextField
          margin="dense"
          label="Left (%)(X)"
          name="left"
          type="number"
          inputProps={{ min: 0, max: 100 }}
          value={textBoxProps.left}
          onChange={handleChange}
          fullWidth
        />
        <TextField
          margin="dense"
          label="Top (%)(Y)"
          name="top"
          type="number"
          inputProps={{ min: 0, max: 100 }}
          value={textBoxProps.top}
          onChange={handleChange}
          fullWidth
        />
      </DialogContent>
      
      {/* Action buttons for canceling and saving */}
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} color="primary" data-testid="Save-textbox-input">Save</Button>
      </DialogActions>
    </Dialog>
  );
}
