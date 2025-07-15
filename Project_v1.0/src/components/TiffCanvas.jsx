import React, { useRef, useEffect } from "react";

const TiffCanvas = ({ url }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!url) return;
    const fetchAndDraw = async () => {
      try {
        const res = await fetch(url);
        const buf = await res.arrayBuffer();
        const ifds = window.UTIF.decode(buf);
        window.UTIF.decodeImage(buf, ifds[0]);
        let rgba = window.UTIF.toRGBA8(ifds[0]); // Uint8ClampedArray

        const width = ifds[0].width;
        const height = ifds[0].height;
        const canvas = canvasRef.current;
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        let imgData = ctx.createImageData(width, height);
        imgData.data.set(rgba);
        ctx.putImageData(imgData, 0, 0);
      } catch (err) {
        console.error("TIFF 加载失败:", err);
      }
    };
    fetchAndDraw();
  }, [url]);

  return <canvas ref={canvasRef} style={{ width: "100%", height: "100%" }} />;
};

export default TiffCanvas;
