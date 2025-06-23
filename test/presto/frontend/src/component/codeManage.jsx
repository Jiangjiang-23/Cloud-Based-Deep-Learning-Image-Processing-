import { useEffect, useRef } from 'react';
import { Box } from '@mui/material';
import hljs from 'highlight.js';
import 'highlight.js/styles/default.css'; // Optionally, choose a different style

// Import specific language support for syntax highlighting
import 'highlight.js/lib/languages/javascript';
import 'highlight.js/lib/languages/python';
import 'highlight.js/lib/languages/c';

// CodeManager component for managing and displaying multiple code blocks
export default function CodeManager({ content, openCodeEditor, handleCodeRightClick, slideWidth, slideHeight }) {
  return (
    <>
      {/* Map over the content and render each code block */}
      {content &&
        Object.entries(content).map(([key, codeBlock]) => (
          <CodeBlock
            key={key}
            codeBlock={codeBlock}
            codeKey={key}
            openCodeEditor={openCodeEditor}
            handleCodeRightClick={handleCodeRightClick}
            slideWidth={slideWidth}
            slideHeight={slideHeight}
          />
        ))}
    </>
  );
}

// CodeBlock component for displaying a single code block with syntax highlighting
function CodeBlock({ codeBlock, codeKey, openCodeEditor, handleCodeRightClick, slideWidth, slideHeight }) {
  const codeRef = useRef(null); // Reference to the code element for highlighting

  // Apply syntax highlighting to the code element whenever the code changes
  useEffect(() => {
    if (codeRef.current) {
      hljs.highlightElement(codeRef.current); // Automatically detect language and apply highlighting
    }
  }, [codeBlock.code]);

  // Calculate actual pixel dimensions based on slide dimensions and percentage values
  const actualWidth = (codeBlock.width / 100) * slideWidth;
  const actualHeight = (codeBlock.height / 100) * slideHeight;

  // Calculate actual pixel position for left and top based on percentage values
  const actualLeft = (codeBlock.left / 100) * slideWidth;
  const actualTop = (codeBlock.top / 100) * slideHeight;

  return (
    <Box
      position="absolute"
      top={`${actualTop}px`}
      left={`${actualLeft}px`}
      width={`${actualWidth}px`}
      height={`${actualHeight}px`}
      zIndex={codeBlock.zIndex || 1}
      onDoubleClick={() => openCodeEditor(codeKey, codeBlock)} // Open editor on double-click
      onContextMenu={(e) => handleCodeRightClick(e, codeKey)} // Handle right-click actions
      sx={{
        overflow: 'auto',
        border: '1px solid #ccc',
        backgroundColor: '#f5f5f5',
        padding: '8px',
        boxSizing: 'border-box',
      }}
    >
      {/* Code block with syntax highlighting */}
      <pre
        style={{
          fontSize: `${codeBlock.fontSize}em`,
          margin: 0,
          fontFamily: 'monospace',
        }}
      >
        <code ref={codeRef} className="hljs">
          {codeBlock.code}
        </code>
      </pre>
    </Box>
  );
}
