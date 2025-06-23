import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
  Box,
  Typography,
  AppBar,
  Toolbar
} from '@mui/material';
import { getStore, deletePresentation, pushStore } from '../component/storeService.jsx';
import TextBoxControl from '../component/textboxControl.jsx';
import TextBoxManager from '../component/textBoxManage.jsx'; 
import SlideControls from '../component/slideControl.jsx';
import ImageControl from '../component/imageControl.jsx';
import ImageManager from '../component/imageManage.jsx';
import VideoControl from '../component/videoControl.jsx';
import VideoManager from '../component/videoManage.jsx';
import CodeControl from '../component/codeControl.jsx';
import CodeManager from '../component/codeManage.jsx';
import ConfirmDeleteDialog from '../component/comfirmDeleteDialog.jsx';
import BackgroundModal from '../component/backgroundModal.jsx';
import ThumbnailDialog from '../component/thumbnailDialog.jsx';
import Logout from '../component/Logout.jsx';

export default function EditPresentation({ token, setToken }) {
  console.log('EditPresentation token:', token); 
  const { id, slideNumber } = useParams();
  const navigate = useNavigate();
  const slideRef = useRef(); 
  const [slideWidth, setSlideWidth] = useState(0);
  const [slideHeight, setSlideHeight] = useState(0);
  const [presentation, setPresentation] = useState(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showEditTitleDialog, setShowEditTitleDialog] = useState(false);
  const [showThumbnailDialog, setShowThumbnailDialog] = useState(false);
  const [thumbnailData, setThumbnailData] = useState('');
  const [showSlideDeleteError, setShowSlideDeleteError] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const initialSlideIndex = slideNumber ? parseInt(slideNumber, 10) - 1 : 0;
  const [currentSlideIndex, setCurrentSlideIndex] = useState(initialSlideIndex);
  const [slideCount, setSlideCount] = useState(0);
  const [showTextBoxDialog, setShowTextBoxDialog] = useState(false);
  const [textBoxData, setTextBoxData] = useState(null);
  const [showTextBoxDeleteDialog, setShowTextBoxDeleteDialog] = useState(false);
  const [deleteBoxKey, setDeleteBoxKey] = useState(null);
  const [showImageDialog, setShowImageDialog] = useState(false);
  const [imageData, setImageData] = useState(null);
  const [showImageDeleteDialog, setShowImageDeleteDialog] = useState(false);
  const [deleteImageKey, setDeleteImageKey] = useState(null);
  const [showVideoDialog, setShowVideoDialog] = useState(false);
  const [videoData, setVideoData] = useState(null);
  const [showVideoDeleteDialog, setShowVideoDeleteDialog] = useState(false);
  const [deleteVideoKey, setDeleteVideoKey] = useState(null);
  const [showCodeDialog, setShowCodeDialog] = useState(false);
  const [codeData, setCodeData] = useState(null);
  const [showCodeDeleteDialog, setShowCodeDeleteDialog] = useState(false);
  const [deleteCodeKey, setDeleteCodeKey] = useState(null);
  const [fontFamily, setFontFamily] = useState("'Arial', sans-serif");
  const [showBackgroundModal, setShowBackgroundModal] = useState(false);
  const [backgroundConfig, setBackgroundConfig] = useState(null);

  // Define currentSlideKey and ensure it is used
  let currentSlideKey = '';
  if (presentation && presentation.slides) {
    currentSlideKey = `slide${currentSlideIndex + 1}`;
  }

  // Fetch the presentation data
  const getPresentation = () => {
    getStore()
      .then(data => {
        const singlePresentation = data.store[id];
        setPresentation(singlePresentation);
        setCurrentSlideIndex(initialSlideIndex); 
      })
      .catch(error => {
        console.error('Error fetching presentation:', error);
      });
  };

  useEffect(() => {
    getPresentation();
  }, [id]);

  useEffect(() => {
    if (parseInt(slideNumber, 10) !== currentSlideIndex + 1) {
      navigate(`/presentation/${id}/slide/${currentSlideIndex + 1}`, { replace: true });
    }
  }, [currentSlideIndex, id, navigate, slideNumber]);

  useEffect(() => {
    if (presentation && presentation.slides) {
      setSlideCount(Object.keys(presentation.slides).length);
    }
  }, [presentation]);

  // Get the size of the slides
  useEffect(() => {
    if (slideRef.current) {
      const handleResize = () => {
        setSlideWidth(slideRef.current.offsetWidth);
        setSlideHeight(slideRef.current.offsetHeight);
        console.log(`Slide Size: ${slideRef.current.offsetWidth}px (width) x ${slideRef.current.offsetHeight}px (height)`);
      };

      handleResize(); // Initial size

      window.addEventListener('resize', handleResize); // Listen for resize events
      return () => window.removeEventListener('resize', handleResize);
    }
  }, [presentation]); 

  // Handle navigating back to the dashboard
  const handleBack = () => {
    navigate('/dashboard');
  };

  // Handle deleting the presentation
  const handleDelete = () => {
    deletePresentation(id)
      .then(() => {
        navigate('/dashboard');
      })
      .catch(error => {
        console.error('Error deleting presentation:', error);
      });
  };

  // Open the thumbnail dialog
  const openThumbnailDialog = () => {
    setThumbnailData(presentation?.thumbnail || '');
    setShowThumbnailDialog(true);
  };

  // Save the thumbnail data
  const saveThumbnailData = (newThumbnailData) => {
    if (!presentation) {
      return;
    }
  
    const updatedPresentation = { ...presentation, thumbnail: newThumbnailData };
  
    getStore()
      .then((data) => {
        const storeData = data.store;
        storeData[id] = updatedPresentation;
        return pushStore(storeData);
      })
      .then(() => {
        setPresentation(updatedPresentation);
        setShowThumbnailDialog(false);
      })
      .catch(error => {
        console.error('Error saving thumbnail:', error);
      });
  };

  // Handle editing the presentation title
  const handleEditTitle = () => {
    if (!presentation) return;
    setShowEditTitleDialog(true);
    setNewTitle(presentation.title);
  };

  // Save the new title
  const saveNewTitle = () => {
    getStore()
      .then(data => {
        const storeData = data.store;
        if (storeData[id]) {
          storeData[id].title = newTitle;
          return pushStore(storeData);
        }
      })
      .then(() => {
        setPresentation(prev => ({ ...prev, title: newTitle }));
      })
      .catch(error => {
        console.error('Error saving new title:', error);
      });

    setShowEditTitleDialog(false);
  };

  // Add a new slide to the presentation
  const addNewSlide = () => {
    if (!presentation || !presentation.slides) {
      return;
    }
    const updatedSlides = { ...presentation.slides };
    const newSlideKey = `slide${Object.keys(updatedSlides).length + 1}`;

    // Check the default background 
    const defaultBackground = presentation.defaultBackground || null;

    updatedSlides[newSlideKey] = {
      content: {},
      images: {},
      videos: {},
      codes: {},
      background: defaultBackground, 
    };

    const updatedPresentation = { ...presentation, slides: updatedSlides };

    getStore()
      .then((data) => {
        const storeData = data.store;
        storeData[id] = updatedPresentation;
        return pushStore(storeData);
      })
      .then(() => {
        setPresentation(updatedPresentation);
        setSlideCount(prevCount => prevCount + 1);
      })
      .catch(error => {
        console.error('Error adding new slide:', error);
      });
  };

  // Delete the current slide
  const deleteCurrentSlide = () => {
    if (!presentation || !presentation.slides) {
      return;
    }
    if (slideCount === 1) {
      setShowSlideDeleteError(true);
      return;
    }

    const updatedSlides = { ...presentation.slides };
    const slideKeyToDelete = `slide${currentSlideIndex + 1}`;

    delete updatedSlides[slideKeyToDelete];

    // Reorder the remaining slides
    const reorderedSlides = {};
    let newIndex = 1;
    Object.keys(updatedSlides)
      .sort((a, b) => {
        const numA = parseInt(a.replace('slide', ''), 10);
        const numB = parseInt(b.replace('slide', ''), 10);
        return numA - numB;
      })
      .forEach((key) => {
        reorderedSlides[`slide${newIndex}`] = updatedSlides[key];
        newIndex++;
      });

    const updatedPresentation = { ...presentation, slides: reorderedSlides };

    getStore()
      .then((data) => {
        const storeData = data.store;
        storeData[id] = updatedPresentation;
        return pushStore(storeData);
      })
      .then(() => {
        setPresentation(updatedPresentation);
        setSlideCount(Object.keys(reorderedSlides).length);
        setCurrentSlideIndex((prevIndex) => {
          const newSlideCount = Object.keys(reorderedSlides).length;
          return prevIndex >= newSlideCount ? newSlideCount - 1 : prevIndex;
        });
      })
      .catch(error => {
        console.error('Error deleting slide:', error);
      });
  };
  
  // Handle keyboard navigation
  const handleKeyDown = (event) => {
    switch (event.key) {
    case 'ArrowLeft':
      navigateToPreviousSlide();
      break;
    case 'ArrowRight':
      navigateToNextSlide();
      break;
    default:
      break;
    }
  };

  useEffect(() => {
    // Add keyboard event listener
    window.addEventListener('keydown', handleKeyDown);

    // Remove event listener on cleanup
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [currentSlideIndex, slideCount]); 

  // Navigate to the previous slide
  const navigateToPreviousSlide = () => {
    if (currentSlideIndex > 0) {
      setCurrentSlideIndex(currentSlideIndex - 1);
    }
  };

  // Navigate to the next slide
  const navigateToNextSlide = () => {
    if (currentSlideIndex < slideCount - 1) {
      setCurrentSlideIndex(currentSlideIndex + 1);
    }
  };

  // Open the TextBox control dialog
  const openTextBoxControl = () => {
    if (!presentation || !presentation.slides) {
      return;
    }

    setTextBoxData({
      text: 'Text',
      width: 50, 
      height: 20, 
      fontSize: '1',
      color: '#000000',
      left: 0,
      top: 0,
      zIndex: 1,
    });

    setShowTextBoxDialog(true);
  };

  // Shift elements vertically to make space for new elements
  const shiftElements = (elementsList, shiftAmount) => {
    const shiftAmountPercent = (shiftAmount / slideHeight) * 100;
  
    elementsList.forEach((elements) => {
      Object.keys(elements).forEach((key) => {
        elements[key] = {
          ...elements[key],
          top: (elements[key].top || 0) + shiftAmountPercent,
        };
      });
    });
  };

  // Save the data of the textbox
  const saveTextBoxData = (userInputData) => {
    if (!presentation || !presentation.slides) {
      return;
    }
    const updatedSlides = { ...presentation.slides };
    const currentSlideKey = `slide${currentSlideIndex + 1}`;

    // Ensure the slide has content, images, videos, and codes
    if (!updatedSlides[currentSlideKey].content) {
      updatedSlides[currentSlideKey].content = {};
    }
    if (!updatedSlides[currentSlideKey].images) {
      updatedSlides[currentSlideKey].images = {};
    }
    if (!updatedSlides[currentSlideKey].videos) {
      updatedSlides[currentSlideKey].videos = {};
    }
    if (!updatedSlides[currentSlideKey].codes) {
      updatedSlides[currentSlideKey].codes = {};
    }

    const updatedContent = { ...updatedSlides[currentSlideKey].content };
    const updatedImages = { ...updatedSlides[currentSlideKey].images };
    const updatedVideos = { ...updatedSlides[currentSlideKey].videos };
    const updatedCodes = { ...updatedSlides[currentSlideKey].codes };

    if (userInputData.key) {
      const boxKey = userInputData.key;
      updatedContent[boxKey] = {
        ...updatedContent[boxKey],
        ...userInputData,
      };
    } else {
      const spacing = 10;
      const shiftAmount = (userInputData.height / 100) * slideHeight + spacing;

      shiftElements(
        [updatedContent, updatedImages, updatedVideos, updatedCodes],
        shiftAmount
      );

      const boxKey = `box${Date.now()}`;
      updatedContent[boxKey] = {
        ...userInputData,
        top: 0,
        left: 0,
        zIndex:
          Object.keys(updatedContent).length +
          Object.keys(updatedImages).length +
          Object.keys(updatedVideos).length +
          Object.keys(updatedCodes).length +
          1,
      };
    }

    updatedSlides[currentSlideKey].content = updatedContent;
    updatedSlides[currentSlideKey].images = updatedImages;
    updatedSlides[currentSlideKey].videos = updatedVideos;
    updatedSlides[currentSlideKey].codes = updatedCodes;

    const updatedPresentation = { ...presentation, slides: updatedSlides };

    getStore()
      .then((data) => {
        const storeData = data.store;
        storeData[id] = updatedPresentation;
        return pushStore(storeData);
      })
      .then(() => setPresentation(updatedPresentation))
      .catch(error => {
        console.error('Error saving text box data:', error);
      });

    setShowTextBoxDialog(false); 
  };

  // Open the TextBox editor dialog with existing data
  const openTextBoxEditor = (boxKey, boxData) => {
    setTextBoxData({ ...boxData, key: boxKey }); 
    setShowTextBoxDialog(true);
  };

  // Handle right-click on a textbox to open delete confirmation
  const handleRightClick = (event, boxKey) => {
    event.preventDefault();
    setDeleteBoxKey(boxKey); 
    setShowTextBoxDeleteDialog(true); 
  };

  // Handle right-click on an image to open delete confirmation
  const handleImageRightClick = (event, imageKey) => {
    event.preventDefault();
    setDeleteImageKey(imageKey); 
    setShowImageDeleteDialog(true); 
  };

  // Confirm deletion of a textbox
  const confirmDeleteTextBox = () => {
    if (!presentation || !presentation.slides) {
      return;
    }
    const updatedSlides = { ...presentation.slides };
    const slideKey = `slide${currentSlideIndex + 1}`;

    if (updatedSlides[slideKey]?.content && updatedSlides[slideKey].content[deleteBoxKey]) {
      delete updatedSlides[slideKey].content[deleteBoxKey]; 
    }

    const updatedPresentation = { ...presentation, slides: updatedSlides };

    getStore()
      .then((data) => {
        const storeData = data.store;
        storeData[id] = updatedPresentation;
        return pushStore(storeData); 
      })
      .then(() => {
        setPresentation(updatedPresentation); 
        setDeleteBoxKey(null); 
      })
      .catch(error => {
        console.error('Error deleting text box:', error);
      });

    setShowTextBoxDeleteDialog(false); 
  };

  // Open the Image control dialog
  const openImageControl = () => {
    setImageData({
      width: 25, 
      height: 20, 
      altText: '',
      imageUrl: '',
      left: 0,
      top: 0,
      zIndex: 1,
    });
    setShowImageDialog(true);
  };

  // Save the image data and push to the database
  const saveImageData = (userInputData) => {
    if (!presentation || !presentation.slides) {
      return;
    }
    const updatedSlides = { ...presentation.slides };
    const currentSlideKey = `slide${currentSlideIndex + 1}`;

    // Ensure other content exists
    if (!updatedSlides[currentSlideKey].content) {
      updatedSlides[currentSlideKey].content = {};
    }
    if (!updatedSlides[currentSlideKey].images) {
      updatedSlides[currentSlideKey].images = {};
    }
    if (!updatedSlides[currentSlideKey].videos) {
      updatedSlides[currentSlideKey].videos = {};
    }
    if (!updatedSlides[currentSlideKey].codes) {
      updatedSlides[currentSlideKey].codes = {};
    }

    const updatedContent = { ...updatedSlides[currentSlideKey].content };
    const updatedImages = { ...updatedSlides[currentSlideKey].images };
    const updatedVideos = { ...updatedSlides[currentSlideKey].videos };
    const updatedCodes = { ...updatedSlides[currentSlideKey].codes };

    if (userInputData.key) {
      const imageKey = userInputData.key;
      updatedImages[imageKey] = {
        ...updatedImages[imageKey],
        ...userInputData,
      };
    } else {
      const spacing = 10;
      const shiftAmount = (userInputData.height / 100) * slideHeight + spacing;

      shiftElements(
        [updatedContent, updatedImages, updatedVideos, updatedCodes],
        shiftAmount
      );

      // Add a new image
      const imageKey = `image${Date.now()}`;
      updatedImages[imageKey] = {
        ...userInputData,
        top: 0,
        left: 0,
        zIndex:
          Object.keys(updatedContent).length +
          Object.keys(updatedImages).length +
          Object.keys(updatedVideos).length +
          1,
      };
    }

    // Refresh slide content
    updatedSlides[currentSlideKey].content = updatedContent;
    updatedSlides[currentSlideKey].images = updatedImages;
    updatedSlides[currentSlideKey].videos = updatedVideos;
    updatedSlides[currentSlideKey].codes = updatedCodes;

    const updatedPresentation = { ...presentation, slides: updatedSlides };

    // Push updates to storage
    getStore()
      .then((data) => {
        const storeData = data.store;
        storeData[id] = updatedPresentation;
        return pushStore(storeData);
      })
      .then(() => setPresentation(updatedPresentation))
      .catch(error => {
        console.error('Error saving image data:', error);
      });

    setShowImageDialog(false);
  };

  // Open the Image editor dialog with existing data
  const openImageEditor = (imageKey, imageData) => {
    setImageData({ ...imageData, key: imageKey });
    setShowImageDialog(true);
  };

  // Confirm deletion of an image
  const confirmDeleteImage = () => {
    if (!presentation || !presentation.slides) {
      return;
    }
    const updatedSlides = { ...presentation.slides };
    const currentSlideKey = `slide${currentSlideIndex + 1}`;

    if (
      updatedSlides[currentSlideKey]?.images &&
      updatedSlides[currentSlideKey].images[deleteImageKey]
    ) {
      delete updatedSlides[currentSlideKey].images[deleteImageKey];
    }

    const updatedPresentation = { ...presentation, slides: updatedSlides };

    getStore()
      .then((data) => {
        const storeData = data.store;
        storeData[id] = updatedPresentation;
        return pushStore(storeData);
      })
      .then(() => {
        setPresentation(updatedPresentation);
        setDeleteImageKey(null); // Clear deleteImageKey
      })
      .catch(error => {
        console.error('Error deleting image:', error);
      });

    setShowImageDeleteDialog(false); // Close the dialog
  };

  // Open the Video control dialog
  const openVideoControl = () => {
    setVideoData({
      width: 50, 
      height: 30, 
      videoUrl: '',
      autoPlay: false,
      left: 0,
      top: 0,
      zIndex: 1,
    });
    setShowVideoDialog(true);
  };

  // Save the video data
  const saveVideoData = (userInputData) => {
    if (!presentation || !presentation.slides) {
      return;
    }
    const updatedSlides = { ...presentation.slides };
    const currentSlideKey = `slide${currentSlideIndex + 1}`;

    // Ensure the current slide exists
    if (!updatedSlides[currentSlideKey].content) {
      updatedSlides[currentSlideKey].content = {};
    }
    if (!updatedSlides[currentSlideKey].images) {
      updatedSlides[currentSlideKey].images = {};
    }
    if (!updatedSlides[currentSlideKey].videos) {
      updatedSlides[currentSlideKey].videos = {};
    }
    if (!updatedSlides[currentSlideKey].codes) {
      updatedSlides[currentSlideKey].codes = {};
    }

    const updatedContent = { ...updatedSlides[currentSlideKey].content };
    const updatedImages = { ...updatedSlides[currentSlideKey].images };
    const updatedVideos = { ...updatedSlides[currentSlideKey].videos };
    const updatedCodes = { ...updatedSlides[currentSlideKey].codes };

    if (userInputData.key) {
      // Edit existing video content
      const videoKey = userInputData.key;
      updatedVideos[videoKey] = {
        ...updatedVideos[videoKey],
        ...userInputData,
      };
    } else {
      // Add new video content
      const spacing = 10;
      const shiftAmount = (userInputData.height / 100) * slideHeight + spacing;

      // Shift existing elements to make space
      shiftElements(
        [updatedContent, updatedImages, updatedVideos, updatedCodes],
        shiftAmount
      );

      // Add new video
      const videoKey = `video${Date.now()}`;
      updatedVideos[videoKey] = {
        ...userInputData,
        top: 0, 
        left: 0, 
        zIndex:
          Object.keys(updatedContent).length +
          Object.keys(updatedImages).length +
          Object.keys(updatedVideos).length +
          1,
      };
    }

    // Update slide content
    updatedSlides[currentSlideKey].content = updatedContent;
    updatedSlides[currentSlideKey].images = updatedImages;
    updatedSlides[currentSlideKey].videos = updatedVideos;
    updatedSlides[currentSlideKey].codes = updatedCodes;

    const updatedPresentation = { ...presentation, slides: updatedSlides };

    // Refresh storage
    getStore()
      .then((data) => {
        const storeData = data.store;
        storeData[id] = updatedPresentation;
        return pushStore(storeData);
      })
      .then(() => setPresentation(updatedPresentation))
      .catch(error => {
        console.error('Error saving video data:', error);
      });

    setShowVideoDialog(false);
  };

  // Open the Video editor dialog with existing data
  const openVideoEditor = (videoKey, videoData) => {
    setVideoData({ ...videoData, key: videoKey });
    setShowVideoDialog(true);
  };

  // Handle right-click on a video to open delete confirmation
  const handleVideoRightClick = (event, videoKey) => {
    event.preventDefault();
    setDeleteVideoKey(videoKey);
    setShowVideoDeleteDialog(true);
  };

  // Confirm deletion of a video
  const confirmDeleteVideo = () => {
    if (!presentation || !presentation.slides) {
      return;
    }
    const updatedSlides = { ...presentation.slides };
    const currentSlideKey = `slide${currentSlideIndex + 1}`;

    if (
      updatedSlides[currentSlideKey]?.videos &&
      updatedSlides[currentSlideKey].videos[deleteVideoKey]
    ) {
      delete updatedSlides[currentSlideKey].videos[deleteVideoKey];
    }

    const updatedPresentation = { ...presentation, slides: updatedSlides };

    getStore()
      .then((data) => {
        const storeData = data.store;
        storeData[id] = updatedPresentation;
        return pushStore(storeData);
      })
      .then(() => {
        setPresentation(updatedPresentation);
        setDeleteVideoKey(null);
      })
      .catch(error => {
        console.error('Error deleting video:', error);
      });

    setShowVideoDeleteDialog(false);
  };

  // Open the Code control dialog
  const openCodeControl = () => {
    setCodeData({
      width: 40, // Percentage
      height: 20, 
      code: '',
      fontSize: '1',
      left: 0,
      top: 0,
      zIndex: 1,
    });
    setShowCodeDialog(true);
  };

  // Save the code data
  const saveCodeData = (userInputData) => {
    if (!presentation || !presentation.slides) {
      return;
    }
    const updatedSlides = { ...presentation.slides };
    const currentSlideKey = `slide${currentSlideIndex + 1}`;

    // Ensure the current slide exists
    if (!updatedSlides[currentSlideKey].content) {
      updatedSlides[currentSlideKey].content = {};
    }
    if (!updatedSlides[currentSlideKey].images) {
      updatedSlides[currentSlideKey].images = {};
    }
    if (!updatedSlides[currentSlideKey].videos) {
      updatedSlides[currentSlideKey].videos = {};
    }
    if (!updatedSlides[currentSlideKey].codes) {
      updatedSlides[currentSlideKey].codes = {};
    }

    const updatedContent = { ...updatedSlides[currentSlideKey].content };
    const updatedImages = { ...updatedSlides[currentSlideKey].images };
    const updatedVideos = { ...updatedSlides[currentSlideKey].videos };
    const updatedCodes = { ...updatedSlides[currentSlideKey].codes };

    if (userInputData.key) {
      const codeKey = userInputData.key;
      updatedCodes[codeKey] = {
        ...updatedCodes[codeKey],
        ...userInputData,
      };
    } else {
      const spacing = 10;
      const shiftAmount = (userInputData.height / 100) * slideHeight + spacing;

      // Shift elements to make space
      shiftElements(
        [updatedContent, updatedImages, updatedVideos, updatedCodes],
        shiftAmount
      );

      // Add new code block
      const codeKey = `code${Date.now()}`;
      updatedCodes[codeKey] = {
        ...userInputData,
        top: 0,
        left: 0,
        zIndex:
          Object.keys(updatedContent).length +
          Object.keys(updatedImages).length +
          Object.keys(updatedVideos).length +
          Object.keys(updatedCodes).length +
          1,
      };
    }

    // Refresh slide content
    updatedSlides[currentSlideKey].content = updatedContent;
    updatedSlides[currentSlideKey].images = updatedImages;
    updatedSlides[currentSlideKey].videos = updatedVideos;
    updatedSlides[currentSlideKey].codes = updatedCodes;

    const updatedPresentation = { ...presentation, slides: updatedSlides };

    // Push updated presentation to storage
    getStore()
      .then((data) => {
        const storeData = data.store;
        storeData[id] = updatedPresentation;
        return pushStore(storeData);
      })
      .then(() => setPresentation(updatedPresentation))
      .catch(error => {
        console.error('Error saving code data:', error);
      });

    setShowCodeDialog(false);
  };

  // Open the Code editor dialog with existing data
  const openCodeEditor = (codeKey, codeData) => {
    setCodeData({ ...codeData, key: codeKey });
    setShowCodeDialog(true);
  };

  // Handle right-click on a code block to open delete confirmation
  const handleCodeRightClick = (event, codeKey) => {
    event.preventDefault();
    setDeleteCodeKey(codeKey);
    setShowCodeDeleteDialog(true);
  };

  // Confirm deletion of a code block
  const confirmDeleteCode = () => {
    if (!presentation || !presentation.slides) {
      return;
    }
    const updatedSlides = { ...presentation.slides };
    const currentSlideKey = `slide${currentSlideIndex + 1}`;

    if (
      updatedSlides[currentSlideKey]?.codes &&
      updatedSlides[currentSlideKey].codes[deleteCodeKey]
    ) {
      delete updatedSlides[currentSlideKey].codes[deleteCodeKey];
    }

    const updatedPresentation = { ...presentation, slides: updatedSlides };

    getStore()
      .then((data) => {
        const storeData = data.store;
        storeData[id] = updatedPresentation;
        return pushStore(storeData);
      })
      .then(() => {
        setPresentation(updatedPresentation);
        setDeleteCodeKey(null);
      })
      .catch(error => {
        console.error('Error deleting code block:', error);
      });

    setShowCodeDeleteDialog(false);
  };

  // Change the font family of the textbox
  const handleFontFamilyChange = (event) => {
    const newFontFamily = event.target.value;
    setFontFamily(newFontFamily);
    console.log('Selected font family:', newFontFamily); 

    // Update the font family for the current slide
    const updatedSlides = { ...presentation.slides };
    const currentSlideKey = `slide${currentSlideIndex + 1}`;
    updatedSlides[currentSlideKey].fontFamily = newFontFamily;

    const updatedPresentation = { ...presentation, slides: updatedSlides };

    getStore()
      .then((data) => {
        const storeData = data.store;
        storeData[id] = updatedPresentation;
        return pushStore(storeData);
      })
      .then(() => setPresentation(updatedPresentation))
      .catch(error => {
        console.error('Error changing font family:', error);
      });
  };

  useEffect(() => {
    if (presentation && presentation.slides) {
      const currentSlideKey = `slide${currentSlideIndex + 1}`;
      const slideFontFamily = presentation.slides[currentSlideKey].fontFamily || "'Arial', sans-serif";
      setFontFamily(slideFontFamily);
      console.log('Loaded font family:', slideFontFamily);
    }
  }, [presentation, currentSlideIndex]);

  // Open the Background modal dialog
  const openBackgroundModal = () => {
    if (!presentation || !presentation.slides) {
      return;
    }
    const currentSlideKey = `slide${currentSlideIndex + 1}`;
    const currentBackground = presentation.slides[currentSlideKey]?.background || null;
    setBackgroundConfig(currentBackground);
    setShowBackgroundModal(true);
  };

  // Save the background configuration
  const saveBackgroundConfig = (config, applyOption) => {
    if (!presentation || !presentation.slides) {
      return;
    }
    const updatedSlides = { ...presentation.slides };

    if (applyOption === 'current') {
      // Apply to the current slide only
      const currentSlideKey = `slide${currentSlideIndex + 1}`;
      updatedSlides[currentSlideKey].background = config;
    } else if (applyOption === 'all') {
      // Apply to all slides
      Object.keys(updatedSlides).forEach((slideKey) => {
        updatedSlides[slideKey].background = config;
      });
    } else if (applyOption === 'default') {
      // Set as the default background
      presentation.defaultBackground = config;
    }
    const updatedPresentation = { ...presentation, slides: updatedSlides };

    // If set to default, update defaultBackground
    if (applyOption === 'default') {
      updatedPresentation.defaultBackground = config;
    }

    getStore()
      .then((data) => {
        const storeData = data.store;
        storeData[id] = updatedPresentation;
        return pushStore(storeData);
      })
      .then(() => {
        setPresentation(updatedPresentation);
        setShowBackgroundModal(false);
      })
      .catch(error => {
        console.error('Error saving background config:', error);
      });
  };

  // Get the background style based on the configuration
  const getBackgroundStyle = (backgroundConfig, defaultBackgroundConfig) => {
    const config = backgroundConfig || defaultBackgroundConfig || { type: 'solid', color: '#FFFFFF' };
    const { type } = config;
  
    if (type === 'solid') {
      return { backgroundColor: config.color || '#FFFFFF' };
    } else if (type === 'gradient') {
      const colors = config.colors || ['#FFFFFF', '#FFFFFF'];
      const direction = config.direction || 'to bottom';
      return {
        backgroundImage: `linear-gradient(${direction}, ${colors.join(', ')})`,
      };
    } else if (type === 'image') {
      const imageUrl = config.imageUrl || '';
      return {
        backgroundImage: `url(${imageUrl})`,
        backgroundSize: 'contain', // Or 'cover' for proportional scaling
        backgroundRepeat: 'no-repeat', // Prevent image repetition
        backgroundPosition: 'center', // Center the image
      };
    } else {
      return { backgroundColor: '#FFFFFF' };
    }
  };

  return (
    <div>
      {/* AppBar with navigation and logout */}
      <AppBar position="static" sx={{ bgcolor: '#333', color: 'white' }}>
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1, fontWeight: 'bold' }}>
            Edit Presentation
          </Typography>

          {/* Back button */}
          <Button
            variant="text"
            onClick={handleBack}
            sx={{ color: '#add8e6', fontSize: { xs: '1rem', sm: '1.2rem' }, fontWeight: 'bold' }} 
          >
            Back
          </Button>

          {/* Delete button */}
          <Button
            variant="text"
            color="error"
            onClick={() => setShowDeleteDialog(true)}
            sx={{ color: '#f8d7da', fontSize: { xs: '1rem', sm: '1.2rem' }, fontWeight: 'bold' }} 
          >
            Delete
          </Button>

          {/* Logout button */}
          {token && <Logout token={token} setToken={setToken} />}
        </Toolbar>
      </AppBar>

      {/* Presentation Title and Actions */}
      <h2>
        <Box display="flex" justifyContent="space-between" alignItems="center" width="100%">
          <Box
            display="flex"
            alignItems="center"
            sx={{ fontSize: { xs: '0.85rem', sm: '1rem', md: '1.25rem', lg: '1.5rem' } }}
          >
            {/* Display presentation title with truncation if necessary */}
            {presentation
              ? `Presentation: ${presentation.title.split(' ').slice(0, 5).join(' ')}${presentation.title.split(' ').length > 5 ? '...' : ''}`
              : "Loading..."}
            
            {presentation && (
              <Button
                onClick={handleEditTitle}
                size="small"
                variant="outlined"
                sx={{ ml: 1, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
              >
                Title
              </Button>
            )}
          </Box>

          {/* Preview and Thumbnail buttons */}
          <Box display="flex" alignItems="center">
            <Button
              variant="outlined"
              size="small"
              color="primary"
              component={Link}
              to={`/preview/${id}/slide/${currentSlideIndex + 1}`}
              target="_blank"
              sx={{ mx: 1, fontSize: { xs: '0.75rem', sm: '0.875rem' } }} 
            >
              Preview
            </Button>
            {/* Open Thumbnail Dialog */}
            <Button
              onClick={openThumbnailDialog}
              size="small"
              variant="outlined"
              sx={{ ml: 1, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
            >
              Thumbnail
            </Button>
          </Box>

          {/* Thumbnail Dialog */}
          {showThumbnailDialog && (
            <ThumbnailDialog
              open={showThumbnailDialog}
              onClose={() => setShowThumbnailDialog(false)}
              onSave={saveThumbnailData}
              initialData={thumbnailData}
            />
          )}
        </Box>
      </h2>

      {/* Slide Display Area */}
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
      >
        {presentation && (
          <Box
            ref={slideRef}
            display="flex"
            flexDirection="column"
            alignItems="center"
            mt={4}
            p={2}
            border="1px solid #ccc"
            position="relative"
            minHeight="400px"
            maxHeight="400px"
            width="800px"
            overflow="hidden"
            sx={{
              ...getBackgroundStyle(
                presentation.slides[currentSlideKey]?.background,
                presentation.defaultBackground
              ),
            }}
          >
            {/* Slide Information */}
            <Typography variant="h6">Slide {currentSlideIndex + 1} / {slideCount}</Typography>
            <Typography variant="body2">
              Slide Size: {slideWidth}px (width) x {slideHeight}px (height)
            </Typography>

            {/* Managers for TextBoxes, Images, Videos, and Codes */}
            <TextBoxManager
              content={presentation.slides[currentSlideKey]?.content}
              openTextBoxEditor={openTextBoxEditor}
              handleRightClick={handleRightClick}
              fontFamily={fontFamily}
              slideWidth={slideWidth} 
              slideHeight={slideHeight} 
            />
            <ImageManager
              content={presentation.slides[currentSlideKey]?.images}
              openImageEditor={openImageEditor}
              handleImageRightClick={handleImageRightClick}
              slideWidth={slideWidth}
              slideHeight={slideHeight}
            />
            <VideoManager
              content={presentation.slides[currentSlideKey]?.videos}
              openVideoEditor={openVideoEditor}
              handleVideoRightClick={handleVideoRightClick}
              slideWidth={slideWidth}
              slideHeight={slideHeight}
            />
            <CodeManager
              content={presentation.slides[currentSlideKey]?.codes}
              openCodeEditor={openCodeEditor}
              handleCodeRightClick={handleCodeRightClick}
              slideWidth={slideWidth}
              slideHeight={slideHeight}
            />

            {/* Slide Number Display */}
            <Box
              position="absolute"
              bottom={0}
              left={0}
              width="50px"
              height="50px"
              display="flex"
              alignItems="center"
              justifyContent="center"
              fontSize="1em"
              color="black"
            >
              {currentSlideIndex + 1}
            </Box>
          </Box>
        )}
      </Box>

      {/* Dialogs for Editing TextBoxes, Images, Videos, Codes, and Background */}
      {showTextBoxDialog && (
        <TextBoxControl
          open={showTextBoxDialog}
          onClose={() => setShowTextBoxDialog(false)}
          onSave={saveTextBoxData}
          initialData={textBoxData}
        />
      )}
      {showImageDialog && (
        <ImageControl
          open={showImageDialog}
          onClose={() => setShowImageDialog(false)}
          onSave={saveImageData}
          initialData={imageData}
        />
      )}
      {showVideoDialog && (
        <VideoControl
          open={showVideoDialog}
          onClose={() => setShowVideoDialog(false)}
          onSave={saveVideoData}
          initialData={videoData}
        />
      )}
      {showCodeDialog && (
        <CodeControl
          open={showCodeDialog}
          onClose={() => setShowCodeDialog(false)}
          onSave={saveCodeData}
          initialData={codeData}
        />
      )}
      {showBackgroundModal && (
        <BackgroundModal
          open={showBackgroundModal}
          onClose={() => setShowBackgroundModal(false)}
          onSave={saveBackgroundConfig}
          initialConfig={backgroundConfig}
        />
      )}

      {/* Slide Controls for Adding, Deleting, and Navigating Slides */}
      {presentation && (
        <SlideControls
          slideCount={slideCount}
          currentSlideIndex={currentSlideIndex}
          addNewSlide={addNewSlide}
          deleteCurrentSlide={deleteCurrentSlide}
          navigateToPreviousSlide={navigateToPreviousSlide}
          navigateToNextSlide={navigateToNextSlide}
          openTextBoxControl={openTextBoxControl}
          openImageControl={openImageControl}
          openVideoControl={openVideoControl} 
          openCodeControl={openCodeControl}
          fontFamily={fontFamily}
          handleFontFamilyChange={handleFontFamilyChange}
          openBackgroundModal={openBackgroundModal} 
        />
      )}

      {/* Confirmation Dialogs for Deleting Presentation, TextBoxes, Images, Videos, and Codes */}
      <ConfirmDeleteDialog
        open={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDelete}
        message="Do you really want to delete this presentation?"
      />

      <ConfirmDeleteDialog
        open={showTextBoxDeleteDialog}
        onClose={() => setShowTextBoxDeleteDialog(false)}
        onConfirm={confirmDeleteTextBox}
        message="Are you sure you want to delete this text box?"
      />
      <ConfirmDeleteDialog
        open={showImageDeleteDialog}
        onClose={() => setShowImageDeleteDialog(false)}
        onConfirm={confirmDeleteImage}
        message="Are you sure you want to delete this image?"
      />
      <ConfirmDeleteDialog
        open={showVideoDeleteDialog}
        onClose={() => setShowVideoDeleteDialog(false)}
        onConfirm={confirmDeleteVideo}
        message="Are you sure you want to delete this video?"
      />
      <ConfirmDeleteDialog
        open={showCodeDeleteDialog}
        onClose={() => setShowCodeDeleteDialog(false)}
        onConfirm={confirmDeleteCode}
        message="Are you sure you want to delete this code block?"
      />

      {/* Dialog for Editing the Presentation Title */}
      <Dialog open={showEditTitleDialog} onClose={() => setShowEditTitleDialog(false)}>
        <DialogTitle>Edit Presentation Title</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="New Title"
            type="text"
            fullWidth
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowEditTitleDialog(false)}>Cancel</Button>
          <Button onClick={saveNewTitle} color="primary" data-testid="create-button">Save</Button>
        </DialogActions>
      </Dialog>

      {/* Dialog for Handling Slide Deletion Errors */}
      <Dialog open={showSlideDeleteError} onClose={() => setShowSlideDeleteError(false)}>
        <DialogTitle>Error</DialogTitle>
        <DialogContent>
          <DialogContentText>
            You cannot delete the only slide. Would you like to delete the entire presentation instead?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowSlideDeleteError(false)}>Cancel</Button>
          <Button onClick={handleDelete} color="error" data-testid="delete-current-slide">Delete Current Slide</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
