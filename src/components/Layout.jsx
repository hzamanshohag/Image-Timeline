import { useState, useEffect, useCallback } from 'react';
import { parseISO, isSameDay } from 'date-fns';
import Sidebar from './Sidebar';
import ImageViewer from './ImageViewer';
import Timeline from './Timeline';
import { fetchImages, processImageData } from '../services/api';

const Layout = () => {
  const [images, setImages] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentTime, setCurrentTime] = useState(new Date());
  const [loading, setLoading] = useState(true);
  
  const filteredImages = images.filter(img => {
    const imageDate = parseISO(img.captured_at);
    return isSameDay(imageDate, selectedDate);
  });

  useEffect(() => {
    const loadImages = async () => {
      setLoading(true);
      const rawImages = await fetchImages();
      const processedImages = processImageData(rawImages);
      setImages(processedImages);
      
      if (processedImages.length > 0) {
        const firstImage = processedImages[0];
        setSelectedImage(firstImage);
        setSelectedDate(parseISO(firstImage.captured_at));
        setCurrentTime(parseISO(firstImage.captured_at));
      }
      setLoading(false);
    };
    
    loadImages();
  }, []);

  const handleTimelineSeek = useCallback((time) => {
    setCurrentTime(time);
    
    const targetImage = filteredImages.find(img => {
      const imgTime = parseISO(img.captured_at);
      const timeDiff = Math.abs(imgTime.getTime() - time.getTime());
      return timeDiff < 60000;
    });
    
    if (targetImage) {
      setSelectedImage(targetImage);
    }
  }, [filteredImages]);

  const handleImageSelect = useCallback((image) => {
    setSelectedImage(image);
    setCurrentTime(parseISO(image.captured_at));
  }, []);

  const handleDateChange = useCallback((date) => {
    setSelectedDate(date);
  }, []);

  if (loading) {
    return (
      <div className="h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-gray-400">Loading...</div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-950 flex overflow-hidden">
      {/* Minimal Left Sidebar - Only JSON Data */}
      <div className="w-80 bg-gray-900 border-r border-gray-800 flex-shrink-0">
        <Sidebar selectedImage={selectedImage} />
      </div>

      {/* Main Content Area - Fullscreen */}
      <div className="flex-1 flex flex-col min-h-0">
        {/* Image Viewer - Takes remaining space */}
        <div className="flex-1 bg-gray-950 min-h-0">
          <ImageViewer selectedImage={selectedImage} />
        </div>

        {/* Timeline Area - Fixed height */}
        <div className="h-40 bg-gray-900 border-t border-gray-800 flex-shrink-0">
          <Timeline
            images={filteredImages}
            selectedDate={selectedDate}
            currentTime={currentTime}
            onSeek={handleTimelineSeek}
            onImageSelect={handleImageSelect}
            onDateChange={handleDateChange}
            allImages={images}
          />
        </div>
      </div>
    </div>
  );
};

export default Layout;