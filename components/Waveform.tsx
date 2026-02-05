
import React, { useEffect, useState } from 'react';

interface WaveformProps {
  isAnalyzing: boolean;
  color?: string;
}

const Waveform: React.FC<WaveformProps> = ({ isAnalyzing, color = "#38bdf8" }) => {
  const [heights, setHeights] = useState<number[]>(new Array(40).fill(10));

  useEffect(() => {
    let interval: any;
    if (isAnalyzing) {
      interval = setInterval(() => {
        setHeights(prev => prev.map(() => Math.floor(Math.random() * 40) + 5));
      }, 100);
    } else {
      setHeights(new Array(40).fill(10));
    }
    return () => clearInterval(interval);
  }, [isAnalyzing]);

  return (
    <div className="flex items-center justify-center gap-[2px] h-20 w-full overflow-hidden">
      {heights.map((h, i) => (
        <div
          key={i}
          className="w-1 rounded-full transition-all duration-150"
          style={{
            height: `${h}px`,
            backgroundColor: color,
            opacity: 0.3 + (h / 60)
          }}
        />
      ))}
    </div>
  );
};

export default Waveform;