import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Button, Typography } from '@mui/material';
import { getStore } from '../component/storeService.jsx';
import TextBoxManager from '../component/textBoxManage.jsx';
import ImageManager from '../component/imageManage.jsx';
import VideoManager from '../component/videoManage.jsx';
import CodeManager from '../component/codeManage.jsx';

export default function PresentationPreview() {
  const { id, slideNumber } = useParams();
  const navigate = useNavigate(); 
  const [presentation, setPresentation] = useState(null);
  const [slideWidth, setSlideWidth] = useState(0);
  const [slideHeight, setSlideHeight] = useState(0);
  const slideRef = useRef(); // Reference to the slide container

  const initialSlideIndex = slideNumber ? parseInt(slideNumber, 10) - 1 : 0;
  const [currentSlideIndex, setCurrentSlideIndex] = useState(initialSlideIndex);

  // Fetch presentation data
  useEffect(() => {
    getStore()
      .then(data => {
        const singlePresentation = data.store[id];
        setPresentation(singlePresentation);
      })
      .catch(error => console.error("Error fetching presentation data:", error));
  }, [id]);

  // Update URL when currentSlideIndex changes
  useEffect(() => {
    if (parseInt(slideNumber, 10) !== currentSlideIndex + 1) {
      navigate(`/preview/${id}/slide/${currentSlideIndex + 1}`, { replace: true });
    }
  }, [currentSlideIndex, id, navigate, slideNumber]);

  // Add keyboard event listeners
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowLeft') {
        navigateToPreviousSlide();
      } else if (e.key === 'ArrowRight') {
        navigateToNextSlide();
      }
    };
  
    window.addEventListener('keydown', handleKeyDown);
  
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [currentSlideIndex, presentation]);

  const navigateToPreviousSlide = () => {
    if (currentSlideIndex > 0) {
      setCurrentSlideIndex(currentSlideIndex - 1);
    }
  };

  const navigateToNextSlide = () => {
    if (presentation && currentSlideIndex < Object.keys(presentation.slides).length - 1) {
      setCurrentSlideIndex(currentSlideIndex + 1);
    }
  };

  const currentSlideKey = `slide${currentSlideIndex + 1}`;

  // Get slide dimensions
  useEffect(() => {
    if (slideRef.current) {
      const handleResize = () => {
        setSlideWidth(slideRef.current.offsetWidth);
        setSlideHeight(slideRef.current.offsetHeight);
        console.log(`Slide Size: ${slideRef.current.offsetWidth}px (width) x ${slideRef.current.offsetHeight}px (height)`);
      };

      handleResize(); // Initial size

      window.addEventListener('resize', handleResize); // Listen for window resize
      return () => window.removeEventListener('resize', handleResize);
    }
  }, [presentation]);

  return (
    <Box
      position="relative"
      minHeight="100vh"
      sx={{
        backgroundColor: '#FFFFFF',
        cursor: 'none',
      }}
    >
      {/* Button Container */}
      <Box
        sx={{
          position: 'absolute',
          top: 16,
          right: 16,
          zIndex: 1000,
          display: 'flex',
          gap: 1, // Optional: add some space between buttons
        }}
      >
        {/* Back to Editor Button */}
        <Button
          variant="contained"
          color="secondary"
          onClick={() => navigate(`/presentation/${id}/slide/${currentSlideIndex + 1}`)}
        >
          Back
        </Button>

        {/* Full Screen Button */}
        <Button
          variant="contained"
          color="primary"
          onClick={() => {
            const elem = document.documentElement;
            if (elem.requestFullscreen) {
              elem.requestFullscreen();
            }
          }}
        >
          Full
        </Button>
      </Box>


      {presentation && (
        <Box
          ref={slideRef} // Reference binding
          width="100%"
          height="100vh"
          position="relative" 
          sx={{
            ...getBackgroundStyle(
              presentation.slides[currentSlideKey]?.background ||
              presentation.defaultBackground
            ),
            zIndex: 1, 
            border: 'none',
          }}
        >
          {/* Render Slide Content */}
          <TextBoxManager
            content={presentation.slides[currentSlideKey]?.content}
            fontFamily={presentation.slides[currentSlideKey]?.fontFamily || "'Arial', sans-serif"}
            isPreview={true}
            slideWidth={slideWidth} // Pass slide width
            slideHeight={slideHeight} // Pass slide height
          />
          <ImageManager
            content={presentation.slides[currentSlideKey]?.images}
            isPreview={true}
            slideWidth={slideWidth} // Pass slide width
            slideHeight={slideHeight} // Pass slide height
          />
          <VideoManager
            content={presentation.slides[currentSlideKey]?.videos}
            isPreview={true}
            slideWidth={slideWidth} // Pass slide width
            slideHeight={slideHeight} // Pass slide height
          />
          <CodeManager
            content={presentation.slides[currentSlideKey]?.codes}
            isPreview={true}
            slideWidth={slideWidth} // Pass slide width
            slideHeight={slideHeight} // Pass slide height
          />
        </Box>
      )}

      {/* Navigation Buttons (Previous and Next) */}
      <Box
        position="absolute"
        top="50%"
        left={16} // Position on the left
        transform="translateY(-50%)"
        display="flex"
        alignItems="center"
        zIndex={1000} // Ensure buttons are on top
      >
        <Button
          variant="contained"
          onClick={navigateToPreviousSlide}
          disabled={currentSlideIndex === 0}
          sx={{
            width: 40, 
            height: 40, 
            borderRadius: '50%', 
            minWidth: 0, 
            mb: 1,
          }}
        >
          &lt;
        </Button>

      </Box>

      <Box
        position="absolute"
        top="50%"
        right={16} // Position on the right
        transform="translateY(-50%)"
        display="flex"
        alignItems="center"
        zIndex={1000} // Ensure buttons are on top
      >
        <Button
          variant="contained"
          onClick={navigateToNextSlide}
          disabled={
            presentation
              ? currentSlideIndex === Object.keys(presentation.slides).length - 1
              : true
          }
          sx={{
            width: 40,
            height: 40,
            borderRadius: '50%',
            minWidth: 0,
            mt: 1,
          }}
        >
          &gt;
        </Button>

      </Box>

      {/* Slide Number */}
      <Box
        position="absolute"
        bottom={16}
        left={16}
        width="50px"
        height="50px"
        display="flex"
        alignItems="center"
        justifyContent="center"
        borderRadius="5px" // Optional: rounded corners
        zIndex={1000} // Ensure slide number is on top
      >
        <Typography
          variant="body1"
          sx={{
            fontSize: '1em',
            color: '#000', // Set text color
          }}
        >
          {presentation && Object.keys(presentation.slides).length === 1
            ? '1': presentation? `${currentSlideIndex + 1}`: '1'}
        </Typography>
      </Box>
    </Box>
  );
}

// Helper Function: Get Background Style
const getBackgroundStyle = (backgroundConfig) => {
  if (!backgroundConfig) {
    return { backgroundColor: '#FFFFFF' }; // default bgc is white
  }

  const { type } = backgroundConfig;

  if (type === 'solid') {
    return { backgroundColor: backgroundConfig.color || '#FFFFFF' };
  } else if (type === 'gradient') {
    const colors = backgroundConfig.colors || ['#FFFFFF', '#FFFFFF'];
    const direction = backgroundConfig.direction || 'to bottom';
    return {
      backgroundImage: `linear-gradient(${direction}, ${colors.join(', ')})`,
    };
  } else if (type === 'image') {
    const imageUrl = backgroundConfig.imageUrl || '';
    return {
      backgroundImage: `url(${imageUrl})`,
      backgroundSize: 'contain', 
      backgroundRepeat: 'no-repeat',
      backgroundPosition: 'center',
    };
  } else {
    return { backgroundColor: '#FFFFFF' }; // default bgc is white
  }
};

