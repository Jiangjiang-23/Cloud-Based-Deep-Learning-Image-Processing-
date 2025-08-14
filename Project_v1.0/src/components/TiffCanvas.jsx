import React, { useRef, useEffect } from "react";

/**
 * @param {string} url 
 * @param {number} brightness - light
 * @param {number} contrast - contrast
 */
const TiffCanvas = ({ url, brightness = 0, contrast = 1 }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!url || !window.UTIF) return;

    let isUnmounted = false; 

    const fetchAndDraw = async () => {
      try {
        const res = await fetch(url);
        const buf = await res.arrayBuffer();
        const ifds = window.UTIF.decode(buf);
        window.UTIF.decodeImage(buf, ifds[0]);
        let rgba = window.UTIF.toRGBA8(ifds[0]); // Uint8ClampedArray, RGBA
        const width = ifds[0].width;
        const height = ifds[0].height;

        for (let i = 0; i < rgba.length; i += 4) {
          for (let c = 0; c < 3; c++) {
            let val = rgba[i + c];
            val = ((val - 128) * contrast) + 128; 
            val = val + brightness; 
            rgba[i + c] = Math.max(0, Math.min(255, val));
          }
        }

        const canvas = canvasRef.current;
        if (!canvas || isUnmounted) return;
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        let imgData = ctx.createImageData(width, height);
        imgData.data.set(rgba);
        ctx.putImageData(imgData, 0, 0);
      } catch (err) {
        console.error("TIFFload failed:", err);
      }
    };
    fetchAndDraw();

    return () => { isUnmounted = true; };
  }, [url, brightness, contrast]);

  return <canvas ref={canvasRef} style={{ maxWidth: "100%", maxHeight: "100%" }} />;
};

export default TiffCanvas;
