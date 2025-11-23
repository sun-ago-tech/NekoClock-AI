import React, { useEffect, useState, useMemo } from 'react';
import { BoundingBox, ClockData, ClockStyle } from '../types';

interface ClockOverlayProps {
  box: BoundingBox;
  style: ClockStyle;
}

const ClockOverlay: React.FC<ClockOverlayProps> = ({ box, style }) => {
  const [time, setTime] = useState<ClockData>({ hours: '00', minutes: '00' });

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime({
        hours: now.getHours().toString().padStart(2, '0'),
        minutes: now.getMinutes().toString().padStart(2, '0'),
      });
    };

    updateTime();
    // Sync to the start of the next minute for cleaner updates, then every minute
    const now = new Date();
    const msUntilNextMinute = (60 - now.getSeconds()) * 1000 - now.getMilliseconds();
    
    const timeout = setTimeout(() => {
      updateTime();
      const interval = setInterval(updateTime, 60000);
      return () => clearInterval(interval);
    }, msUntilNextMinute);

    return () => clearTimeout(timeout);
  }, []);

  // Calculate dynamic font size and viewBox to fit the board perfectly
  const { fontSize, viewBox } = useMemo(() => {
    // Board width and height in normalized coordinates (0-1)
    const w = box.xmax - box.xmin;
    const h = box.ymax - box.ymin;
    
    // Convert to a virtual coordinate system for SVG (e.g., 1000 units wide/high relative to image)
    // This maintains the aspect ratio of the actual board.
    const vW = 1000 * w;
    const vH = 1000 * h;
    
    // Heuristics for fitting text "00:00"
    // We want the text to be contained within the board with some padding (e.g., 20% total padding).
    const safeW = vW * 0.8;
    const safeH = vH * 0.7; // Slightly more vertical padding for aesthetics
    
    // Estimate needed font size based on constraints
    // Width constraint: A time string "00:00" is roughly 3-4em wide depending on font.
    // We assume width ≈ fontSize * 3.5 (conservative estimate for wide fonts like Doto)
    const fontSizeFitW = safeW / 3.5;
    
    // Height constraint: height ≈ fontSize (approx cap height)
    const fontSizeFitH = safeH;
    
    // Use the limiting dimension
    const size = Math.min(fontSizeFitW, fontSizeFitH);

    return {
        fontSize: size,
        viewBox: `0 0 ${vW} ${vH}`
    };
  }, [box]);

  const containerStyle: React.CSSProperties = {
    position: 'absolute',
    top: `${box.ymin * 100}%`,
    left: `${box.xmin * 100}%`,
    width: `${(box.xmax - box.xmin) * 100}%`,
    height: `${(box.ymax - box.ymin) * 100}%`,
    pointerEvents: 'none',
  };

  return (
    <div style={containerStyle} className="z-20 flex items-center justify-center">
      {/* 
        SVG fills the container. 
        viewBox matches the aspect ratio of the bounding box.
        Text is centered and scaled to fit.
      */}
       <svg 
         viewBox={viewBox} 
         className="w-full h-full drop-shadow-md"
         preserveAspectRatio="xMidYMid meet"
       >
          <text 
            x="50%" 
            y="55%" 
            dominantBaseline="middle" 
            textAnchor="middle" 
            fontFamily={style.fontFamily} 
            fontSize={fontSize} 
            fill={style.color}
            fontWeight="800"
            style={{ textShadow: '0 2px 4px rgba(0,0,0,0.2)' }}
          >
            {time.hours}:{time.minutes}
          </text>
       </svg>
    </div>
  );
};

export default ClockOverlay;