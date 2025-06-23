import { Box, Button, Select, MenuItem, FormControl, InputLabel } from '@mui/material';

// SlideControls component for managing slide actions and controls
export default function SlideControls({
  slideCount,
  currentSlideIndex,
  addNewSlide,
  deleteCurrentSlide,
  navigateToPreviousSlide,
  navigateToNextSlide,
  openTextBoxControl,
  openImageControl,
  openVideoControl,
  openCodeControl,
  fontFamily,
  handleFontFamilyChange,
  openBackgroundModal,
}) {
  return (
    <Box display="flex" flexDirection="column" alignItems="center" mt={2} flexWrap="wrap">
      {/* Main control buttons */}
      <Box display="flex" justifyContent="center" flexWrap="wrap">
        {/* Button to add a new slide */}
        <Button variant="outlined" onClick={addNewSlide} sx={{ mx: 1, my: 1 }}>
          New Slide
        </Button>
        {/* Button to add a text box */}
        <Button variant="outlined" onClick={openTextBoxControl} sx={{ mx: 1, my: 1 }}>
          Add Text Box
        </Button>
        {/* Button to add an image */}
        <Button variant="outlined" onClick={openImageControl} sx={{ mx: 1, my: 1 }}>
          Add Image
        </Button>
        {/* Button to add a video */}
        <Button variant="outlined" onClick={openVideoControl} sx={{ mx: 1, my: 1 }}>
          Add Video
        </Button>
        {/* Button to add a code block */}
        <Button variant="outlined" onClick={openCodeControl} sx={{ mx: 1, my: 1 }}>
          Add Code Block
        </Button>
        {/* Button to set slide background */}
        <Button variant="outlined" onClick={openBackgroundModal} sx={{ mx: 1, my: 1 }}>
          Set Background
        </Button>
        {/* Button to delete the current slide */}
        <Button variant="outlined" color="error" onClick={deleteCurrentSlide} sx={{ mx: 1, my: 1 }}>
          Delete Current Slide
        </Button>

        {/* Dropdown to select font family */}
        <FormControl variant="outlined" sx={{ mx: 1, my: 1, minWidth: 120 }}>
          <InputLabel id="font-family-label">Font Family</InputLabel>
          <Select
            labelId="font-family-label"
            value={fontFamily}
            onChange={handleFontFamilyChange}
            label="Font Family"
          >
            <MenuItem value="'Arial', sans-serif">Arial</MenuItem>
            <MenuItem value="'Times New Roman', serif">Times New Roman</MenuItem>
            <MenuItem value="'Courier New', monospace">Courier New</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {/* Navigation buttons for Previous and Next slides */}
      {slideCount > 1 && (
        <Box display="flex" justifyContent="center" mt={2}>
          {/* Button to navigate to the previous slide, disabled if on the first slide */}
          <Button
            variant="contained"
            onClick={navigateToPreviousSlide}
            disabled={currentSlideIndex === 0}
            sx={{ mx: 1, my: 1 }}
          >
            &lt; Previous
          </Button>
          {/* Button to navigate to the next slide, disabled if on the last slide */}
          <Button
            variant="contained"
            onClick={navigateToNextSlide}
            disabled={currentSlideIndex === slideCount - 1}
            sx={{ mx: 1, my: 1 }}
          >
            Next &gt;
          </Button>
        </Box>
      )}
    </Box>
  );
}
