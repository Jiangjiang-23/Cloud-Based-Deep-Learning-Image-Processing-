import { Box } from '@mui/material';

// TextBoxManager component for rendering and managing text boxes on a slide
export default function TextBoxManager({
  content,
  openTextBoxEditor,
  handleRightClick,
  fontFamily,
  isPreview = false,
  slideWidth,
  slideHeight,
}) {
  return (
    <>
      {/* Map through each text box and render it */}
      {content &&
        Object.entries(content).map(([key, box]) => {
          // Calculate actual pixel dimensions based on slide size and percentage width/height
          const actualWidth = (box.width / 100) * slideWidth;
          const actualHeight = (box.height / 100) * slideHeight;

          // Convert percentage-based position to pixel-based position
          const actualLeft = (box.left / 100) * slideWidth;
          const actualTop = (box.top / 100) * slideHeight;

          // Debug log to show positioning details
          console.log(`TextBox ${key}: left=${box.left}%, top=${box.top}%, actualLeft=${actualLeft}px, actualTop=${actualTop}px`);

          return (
            <Box
              key={key}
              sx={{
                width: `${actualWidth}px`, // Set calculated width
                height: `${actualHeight}px`, // Set calculated height
                fontSize: `${box.fontSize}em`, // Font size in em units
                color: box.color || '#000', // Text color with default to black
                fontFamily: fontFamily, // Apply font family from props
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'flex-start',
                border: isPreview ? 'none' : '1px solid #ccc', // Show border unless in preview mode
                overflow: 'hidden', // Prevent content overflow
                position: 'absolute',
                top: `${actualTop}px`, // Set top position in pixels
                left: `${actualLeft}px`, // Set left position in pixels
                zIndex: box.zIndex, // Set z-index for layering
                padding: '5px',
              }}
              // Open editor on double-click if not in preview mode
              onDoubleClick={
                !isPreview ? () => openTextBoxEditor(key, box) : undefined
              }
              // Handle right-click events if not in preview mode
              onContextMenu={
                !isPreview ? (e) => handleRightClick(e, key) : undefined
              }
            >
              {/* Display text content or a placeholder if empty */}
              {box.text || 'No content'}
            </Box>
          );
        })}
    </>
  );
}
