import { Box, Typography } from '@mui/material';

// ImageManager component for rendering and managing images with optional overlay text
export default function ImageManager({
  content,
  openImageEditor,
  handleImageRightClick,
  slideWidth,
  slideHeight,
  isPreview,
}) {
  return (
    <>
      {/* Map over content to render each image */}
      {content &&
        Object.entries(content).map(([key, image]) => {
          // Calculate actual pixel dimensions based on slide size and percentage width/height
          const actualWidth = (image.width / 100) * slideWidth;
          const actualHeight = (image.height / 100) * slideHeight;

          // Convert percentage-based position to pixel-based position
          const actualLeft = (image.left / 100) * slideWidth;
          const actualTop = (image.top / 100) * slideHeight;

          // Debug log for position and dimension calculations
          console.log(`Image ${key}: left=${image.left}%, top=${image.top}%, actualLeft=${actualLeft}px, actualTop=${actualTop}px`);

          return (
            <Box
              key={key}
              sx={{
                position: 'absolute',
                width: `${actualWidth}px`, // Use user-defined width
                height: `${actualHeight}px`, // Use user-defined height
                top: `${actualTop}px`,
                left: `${actualLeft}px`,
                zIndex: image.zIndex || 1,
                border: isPreview ? 'none' : '1px solid #ccc',
                overflow: 'hidden', // Prevent content overflow
              }}
              onDoubleClick={() => openImageEditor(key, image)} // Open editor on double-click
              onContextMenu={(e) => handleImageRightClick(e, key)} // Handle right-click events
            >
              {/* Render image */}
              <Box
                component="img"
                src={image.imageUrl}
                alt={image.altText}
                sx={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain', // Keep image aspect ratio within bounds
                }}
              />
              
              {/* Overlay text */}
              {image.overlayText && (
                <Typography
                  variant="body1"
                  sx={{
                    position: 'absolute',
                    left: `${image.textLeft}%`,
                    top: `${image.textTop}%`,
                    color: image.textColor,
                    padding: '2px 4px',
                    borderRadius: '4px',
                    pointerEvents: 'none', // Ensure overlay text does not interfere with mouse events
                    whiteSpace: 'nowrap', // Prevent text wrapping
                  }}
                >
                  {image.overlayText}
                </Typography>
              )}
            </Box>
          );
        })}
    </>
  );
}
