// src/__tests__/ImageManager.test.jsx
import { render, screen, fireEvent } from '@testing-library/react';
import ImageManager from '../component/imageManage'; // Correct import path
import { describe, it, expect, vi } from 'vitest';
import '@testing-library/jest-dom';

describe('ImageManager Component', () => {
  // Define mock content
  const mockContent = {
    image1: {
      imageUrl: 'https://example.com/image1.jpg',
      altText: 'Image 1',
      width: 50, // Percentage
      height: 30, // Percentage
      left: 10, // Percentage
      top: 20, // Percentage
      zIndex: 2,
      overlayText: 'Overlay 1',
      textLeft: 50, // Percentage relative to image
      textTop: 10, // Percentage relative to image
      textColor: '#ffffff',
    },
    image2: {
      imageUrl: 'https://example.com/image2.jpg',
      altText: 'Image 2',
      width: 30,
      height: 20,
      left: 60,
      top: 40,
      zIndex: 1,
      // No overlayText
    },
  };

  const mockOpenImageEditor = vi.fn();
  const mockHandleImageRightClick = vi.fn();
  const mockSlideWidth = 800; // px
  const mockSlideHeight = 600; // px

  beforeEach(() => {
    // Clear all mock function calls
    vi.clearAllMocks();
  });

  it('renders all images correctly with optional overlay text', () => {
    render(
      <ImageManager
        content={mockContent}
        openImageEditor={mockOpenImageEditor}
        handleImageRightClick={mockHandleImageRightClick}
        slideWidth={mockSlideWidth}
        slideHeight={mockSlideHeight}
        isPreview={false}
      />
    );

    // Check if each image's alt text is in the document
    expect(screen.getByAltText('Image 1')).toBeInTheDocument();
    expect(screen.getByAltText('Image 2')).toBeInTheDocument();

    // Check if overlay text is displayed for images with overlayText
    expect(screen.getByText('Overlay 1')).toBeInTheDocument();

    // Check that images without overlayText do not display any overlay text
    expect(screen.queryByText('No content')).not.toBeInTheDocument();
  });

  it('applies correct styles to each image container', () => {
    render(
      <ImageManager
        content={mockContent}
        openImageEditor={mockOpenImageEditor}
        handleImageRightClick={mockHandleImageRightClick}
        slideWidth={mockSlideWidth}
        slideHeight={mockSlideHeight}
        isPreview={false}
      />
    );

    const image1Container = screen.getByAltText('Image 1').parentElement;
    const image2Container = screen.getByAltText('Image 2').parentElement;

    // Calculate expected styles
    const expectedStylesImage1 = {
      position: 'absolute',
      width: '400px', // 50% of 800px
      height: '180px', // 30% of 600px
      top: '120px', // 20% of 600px
      left: '80px', // 10% of 800px
      zIndex: '2',
      border: '1px solid #ccc',
      overflow: 'hidden',
    };

    const expectedStylesImage2 = {
      position: 'absolute',
      width: '240px', // 30% of 800px
      height: '120px', // 20% of 600px
      top: '240px', // 40% of 600px
      left: '480px', // 60% of 800px
      zIndex: '1',
      border: '1px solid #ccc',
      overflow: 'hidden',
    };

    // Assert styles
    expect(image1Container).toHaveStyle(expectedStylesImage1);
    expect(image2Container).toHaveStyle(expectedStylesImage2);
  });

  it('does not apply border when in preview mode', () => {
    render(
      <ImageManager
        content={mockContent}
        openImageEditor={mockOpenImageEditor}
        handleImageRightClick={mockHandleImageRightClick}
        slideWidth={mockSlideWidth}
        slideHeight={mockSlideHeight}
        isPreview={true}
      />
    );

    const image1Container = screen.getByAltText('Image 1').parentElement;
    const image2Container = screen.getByAltText('Image 2').parentElement;

    // Assert that the border is none
    expect(image1Container).toHaveStyle('border: none');
    expect(image2Container).toHaveStyle('border: none');
  });

  it('calls openImageEditor on double-clicking an image', () => {
    render(
      <ImageManager
        content={mockContent}
        openImageEditor={mockOpenImageEditor}
        handleImageRightClick={mockHandleImageRightClick}
        slideWidth={mockSlideWidth}
        slideHeight={mockSlideHeight}
        isPreview={false}
      />
    );

    const image1 = screen.getByAltText('Image 1');
    const image2 = screen.getByAltText('Image 2');

    // Double-click image1Container
    fireEvent.dblClick(image1.parentElement);
    expect(mockOpenImageEditor).toHaveBeenCalledWith('image1', mockContent.image1);

    // Double-click image2Container
    fireEvent.dblClick(image2.parentElement);
    expect(mockOpenImageEditor).toHaveBeenCalledWith('image2', mockContent.image2);
  });

  it('calls handleImageRightClick on right-clicking an image', () => {
    render(
      <ImageManager
        content={mockContent}
        openImageEditor={mockOpenImageEditor}
        handleImageRightClick={mockHandleImageRightClick}
        slideWidth={mockSlideWidth}
        slideHeight={mockSlideHeight}
        isPreview={false}
      />
    );

    const image1Container = screen.getByAltText('Image 1').parentElement;

    // Ensure parentElement exists
    expect(image1Container).toBeInTheDocument();

    // Simulate right-click with fireEvent.contextMenu
    fireEvent.contextMenu(image1Container);
    expect(mockHandleImageRightClick).toHaveBeenCalledWith(expect.any(Object), 'image1');
  });

  it('does not display "No content" when overlayText is empty', () => {
    const mockContentWithEmptyOverlay = {
      image3: {
        imageUrl: 'https://example.com/image3.jpg',
        altText: 'Image 3',
        width: 40,
        height: 25,
        left: 30,
        top: 50,
        zIndex: 3,
        overlayText: '', // Empty text
        textLeft: 50,
        textTop: 10,
        textColor: '#000000',
      },
    };

    render(
      <ImageManager
        content={mockContentWithEmptyOverlay}
        openImageEditor={mockOpenImageEditor}
        handleImageRightClick={mockHandleImageRightClick}
        slideWidth={mockSlideWidth}
        slideHeight={mockSlideHeight}
        isPreview={false}
      />
    );

    // Check that "No content" is not displayed
    expect(screen.queryByText('No content')).not.toBeInTheDocument();
  });
});
