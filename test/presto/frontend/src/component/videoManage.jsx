import { Box } from '@mui/material';

// VideoManager component for managing and displaying video elements on a slide
export default function VideoManager({
  content,
  openVideoEditor,
  handleVideoRightClick,
  slideWidth,
  slideHeight,
}) {
  // Define the thickness of the interactive borders (in pixels)
  const BORDER_THICKNESS = 4;

  return (
    <>
      {content &&
        Object.entries(content).map(([key, video]) => {
          // Calculate actual pixel dimensions based on slide size and video width/height percentages
          const actualWidth = (video.width / 100) * slideWidth;
          const actualHeight = (video.height / 100) * slideHeight;

          // Convert percentage-based position to pixel-based position
          const actualLeft = (video.left / 100) * slideWidth;
          const actualTop = (video.top / 100) * slideHeight;

          // Debug log to show positioning details
          console.log(`Video ${key}: left=${video.left}%, top=${video.top}%, actualLeft=${actualLeft}px, actualTop=${actualTop}px`);

          return (
            <Box
              key={key}
              sx={{
                width: `${actualWidth}px`,
                height: `${actualHeight}px`,
                position: 'absolute',
                top: `${actualTop}px`,
                left: `${actualLeft}px`,
                zIndex: video.zIndex || 1,
                boxSizing: 'border-box',
                overflow: 'hidden',
                borderRadius: '4px', // Optional: add rounded corners
              }}
            >
              {/* Video content area */}
              <iframe
                src={video.videoUrl}
                width="100%"
                height="100%"
                frameBorder="0"
                allow="autoplay; encrypted-media"
                allowFullScreen
                title={video.altText}
                style={{ pointerEvents: 'auto' }} // Allow interaction with video
              ></iframe>

              {/* Interactive border areas for resizing and positioning */}
              
              {/* Top border */}
              <Box
                sx={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: `${BORDER_THICKNESS}px`,
                  cursor: 'pointer',
                  transition: 'background-color 0.3s',
                  '&:hover': {
                    backgroundColor: 'rgba(0, 123, 255, 0.2)', // Light blue on hover
                  },
                }}
                onDoubleClick={() => openVideoEditor(key, video)}
                onContextMenu={(e) => handleVideoRightClick(e, key)}
              />

              {/* Bottom border */}
              <Box
                sx={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  width: '100%',
                  height: `${BORDER_THICKNESS}px`,
                  cursor: 'pointer',
                  transition: 'background-color 0.3s',
                  '&:hover': {
                    backgroundColor: 'rgba(0, 123, 255, 0.2)',
                  },
                }}
                onDoubleClick={() => openVideoEditor(key, video)}
                onContextMenu={(e) => handleVideoRightClick(e, key)}
              />

              {/* Left border */}
              <Box
                sx={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: `${BORDER_THICKNESS}px`,
                  height: '100%',
                  cursor: 'pointer',
                  transition: 'background-color 0.3s',
                  '&:hover': {
                    backgroundColor: 'rgba(0, 123, 255, 0.2)',
                  },
                }}
                onDoubleClick={() => openVideoEditor(key, video)}
                onContextMenu={(e) => handleVideoRightClick(e, key)}
              />

              {/* Right border */}
              <Box
                sx={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  width: `${BORDER_THICKNESS}px`,
                  height: '100%',
                  cursor: 'pointer',
                  transition: 'background-color 0.3s',
                  '&:hover': {
                    backgroundColor: 'rgba(0, 123, 255, 0.2)',
                  },
                }}
                onDoubleClick={() => openVideoEditor(key, video)}
                onContextMenu={(e) => handleVideoRightClick(e, key)}
              />

              {/* Overall border style for highlighting the video */}
              <Box
                sx={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  border: '2px solid #007BFF', // Distinct blue border
                  borderRadius: '4px', // Optional: add rounded corners
                  boxSizing: 'border-box',
                  pointerEvents: 'none', // Ensure the border itself is not interactive
                }}
              />
            </Box>
          );
        })}
    </>
  );
}
