import { useState } from 'react';
import { ZoomIn, ZoomOut, RotateCw, Maximize2 } from 'lucide-react';

const ImageViewer = ({ selectedImage }) => {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  if (!selectedImage) {
    return (
      <div className="h-full flex items-center justify-center text-gray-500 bg-gray-950">
        <div className="text-center">
          <div className="w-20 h-20 bg-gray-800 rounded-lg mx-auto mb-4 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-gray-600 rounded"></div>
          </div>
          <p className="text-lg">No image selected</p>
        </div>
      </div>
    );
  }

  const handleZoomIn = () => setZoom(prev => Math.min(prev * 1.2, 5));
  const handleZoomOut = () => setZoom(prev => Math.max(prev / 1.2, 0.1));
  const handleRotate = () => setRotation(prev => (prev + 90) % 360);
  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setPosition({ x: 0, y: 0 });
  };

  const handleMouseDown = (e) => {
    if (zoom > 1) {
      setIsDragging(true);
      setDragStart({
        x: e.clientX - position.x,
        y: e.clientY - position.y
      });
    }
  };

  const handleMouseMove = (e) => {
    if (isDragging) {
      setPosition({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleMouseUp = () => setIsDragging(false);

  return (
    <div className="h-full relative bg-gray-950 overflow-hidden">
      {/* Top Controls */}
      <div className="absolute top-4 right-4 z-10 flex space-x-2">
        <button
          onClick={handleZoomOut}
          className="p-2 bg-gray-800 hover:bg-gray-700 rounded transition-colors text-gray-300"
        >
          <ZoomOut size={16} />
        </button>
        <button
          onClick={handleZoomIn}
          className="p-2 bg-gray-800 hover:bg-gray-700 rounded transition-colors text-gray-300"
        >
          <ZoomIn size={16} />
        </button>
        <button
          onClick={handleRotate}
          className="p-2 bg-gray-800 hover:bg-gray-700 rounded transition-colors text-gray-300"
        >
          <RotateCw size={16} />
        </button>
        <button
          onClick={handleReset}
          className="p-2 bg-gray-800 hover:bg-gray-700 rounded transition-colors text-gray-300"
        >
          <Maximize2 size={16} />
        </button>
      </div>

      {/* Image Container */}
      <div 
        className="h-full flex items-center justify-center cursor-move"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <div
          className="transition-transform duration-150 ease-out"
          style={{
            transform: `translate(${position.x}px, ${position.y}px) scale(${zoom}) rotate(${rotation}deg)`,
          }}
        >
          <img
            src={selectedImage.imageUrl}
            alt={selectedImage.name}
            className="max-w-full max-h-full object-contain select-none"
            draggable={false}
          />
        </div>
      </div>

      {/* Bottom Info */}
      <div className="absolute bottom-4 left-4 bg-gray-800 bg-opacity-80 px-3 py-2 rounded text-sm text-gray-300">
        <div>{selectedImage.name}</div>
        <div className="text-xs text-gray-400">Zoom: {Math.round(zoom * 100)}%</div>
      </div>
    </div>
  );
};

export default ImageViewer;