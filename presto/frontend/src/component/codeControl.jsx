import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Select,
  MenuItem,
  InputLabel,
  FormControl,
  Typography,
} from '@mui/material';

// CodeControl component for editing or adding code blocks
export default function CodeControl({ open, onClose, onSave, initialData }) {
  // State variables for the code block properties
  const [width, setWidth] = useState(initialData?.width || 40);
  const [height, setHeight] = useState(initialData?.height || 20);
  const [code, setCode] = useState(initialData?.code || '');
  const [fontSize, setFontSize] = useState(initialData?.fontSize || '1');
  const [language, setLanguage] = useState(initialData?.language || '');
  const [left, setLeft] = useState(initialData?.left || 0);
  const [top, setTop] = useState(initialData?.top || 0);
  const [zIndex] = useState(initialData?.zIndex || 1);
  const [error, setError] = useState({ width: '', height: '', left: '', top: '', zIndex: '' });
  const [codeError, setCodeError] = useState('');

  // Function to detect the programming language based on code patterns
  const detectLanguage = (code) => {
    const trimmedCode = code.trim();
  
    // Detect C code: typically contains `#include` or function declarations
    if (/#include\s*(<.*?>|\w+\.h)/.test(trimmedCode) || /\b(int|void|float|double|char)\s+\w+\s*\(/.test(trimmedCode)) {
      return 'c';
    }
  
    // Detect Python code: looks for `import`, `def`, `class`, or `print()`
    if (/^(import\s+\w+|from\s+\w+\s+import|def\s+\w+\s*\(|class\s+\w+)/.test(trimmedCode) || /\bprint\s*\(.+\)/.test(trimmedCode)) {
      return 'python';
    }
  
    // Detect JavaScript code: `const`, `let`, `var`, `function`, or `console.log`
    if (/^(const|let|var)\s+\w+\s*=/.test(trimmedCode) || /\bfunction\s+\w+\s*\(/.test(trimmedCode) || /\bconsole\.log\b/.test(trimmedCode)) {
      return 'javascript';
    }
  
    // Return `unknown` if no pattern matches
    return 'unknown';
  };
  

  // Automatically detect the language whenever the code changes
  useEffect(() => {
    if (code.trim() === '') {
      setLanguage('unknown');
    } else {
      const detectedLanguage = detectLanguage(code);
      setLanguage(detectedLanguage);
    }
  }, [code]);

  // Handle save action and validate input values
  const handleSave = () => {
    const errors = {};
    if (width < 0 || width > 100) {
      errors.width = 'Width must be between 0 and 100%.';
    }
    if (height < 0 || height > 100) {
      errors.height = 'Height must be between 0 and 100%.';
    }
    if (left < 0 || left > 100) {
      errors.left = 'Left position must be between 0 and 100%.';
    }
    if (top < 0 || top > 100) {
      errors.top = 'Top position must be between 0 and 100%.';
    }

    // Display errors if found
    if (Object.keys(errors).length > 0) {
      setError(errors);
      return;
    }
    if (code.trim() === '') {
      setCodeError('Code cannot be empty.');
      return;
    }

    // Pass code block data to onSave and close dialog
    onSave({
      key: initialData?.key,
      width: Number(width),
      height: Number(height),
      code,
      fontSize: Number(fontSize),
      language,
      left: Number(left),
      top: Number(top),
      zIndex: Number(zIndex),
    });
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{initialData ? 'Edit Code Block' : 'Add Code Block'}</DialogTitle>
      <DialogContent>
        {/* Text area for code input */}
        <TextField
          autoFocus
          margin="dense"
          label="Code"
          type="text"
          fullWidth
          multiline
          rows={4}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          helperText={codeError || "Enter your code here."}
          error={!!codeError}
          data-testid="code-input"
        />
        
        {/* Input for width */}
        <TextField
          margin="dense"
          label="Width (%)"
          type="number"
          inputProps={{ min: 0, max: 100, step: 1 }}
          fullWidth
          value={width}
          onChange={(e) => setWidth(e.target.value)}
          error={!!error.width}
          helperText={error.width}
        />

        {/* Input for height */}
        <TextField
          margin="dense"
          label="Height (%)"
          type="number"
          inputProps={{ min: 0, max: 100, step: 1 }}
          fullWidth
          value={height}
          onChange={(e) => setHeight(e.target.value)}
          error={!!error.height}
          helperText={error.height}
        />

        {/* Input for font size */}
        <TextField
          margin="dense"
          label="Font Size (em)"
          type="number"
          inputProps={{ min: 0.1, step: 0.1 }}
          fullWidth
          value={fontSize}
          onChange={(e) => setFontSize(e.target.value)}
        />

        {/* Select input for language */}
        <FormControl fullWidth margin="dense">
          <InputLabel>Language</InputLabel>
          <Select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            label="Language"
          >
            <MenuItem value="javascript">JavaScript</MenuItem>
            <MenuItem value="python">Python</MenuItem>
            <MenuItem value="c">C</MenuItem>
            <MenuItem value="java">Java</MenuItem>
            <MenuItem value="html">HTML</MenuItem>
            <MenuItem value="css">CSS</MenuItem>
            <MenuItem value="unknown">Unknown</MenuItem>
          </Select>
        </FormControl>

        {/* Inputs for positioning */}
        <Typography variant="h6" sx={{ mt: 2 }}>
          Positioning
        </Typography>
        <TextField
          margin="dense"
          label="Left (%)(X)"
          type="number"
          inputProps={{ min: 0, max: 100, step: 1 }}
          fullWidth
          value={left}
          onChange={(e) => setLeft(e.target.value)}
          error={!!error.left}
          helperText={error.left}
        />
        <TextField
          margin="dense"
          label="Top (%)(Y)"
          type="number"
          inputProps={{ min: 0, max: 100, step: 1 }}
          fullWidth
          value={top}
          onChange={(e) => setTop(e.target.value)}
          error={!!error.top}
          helperText={error.top}
        />
      </DialogContent>
      <DialogActions>
        {/* Cancel and save buttons */}
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} color="primary" data-testid="save-code">
          {initialData ? 'Save Changes' : 'Add Code Block'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
