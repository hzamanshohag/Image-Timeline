import { useState, useRef, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { format, parseISO, startOfDay, setHours, setMinutes, setSeconds, differenceInMinutes, differenceInSeconds, isSameDay } from 'date-fns';
import { Calendar as CalendarIcon, ZoomIn, ZoomOut } from 'lucide-react';
import Calendar from './Calendar';

const Timeline = ({ images, selectedDate, currentTime, onSeek, onImageSelect, onDateChange, allImages }) => {
  const timelineRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const datePickerRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredImage, setHoveredImage] = useState(null);
  const [seekPosition, setSeekPosition] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [showCalendar, setShowCalendar] = useState(false);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [calendarPosition, setCalendarPosition] = useState({ top: 0, left: 0 });
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  // Calculate timeline width based on zoom level
  const timelineWidth = Math.max(100, 100 * zoomLevel);
  const minImageSpacing = 60; // Minimum spacing between images in pixels

  // Get available dates from all images
  const availableDates = [...new Set(
    allImages.map(img => format(startOfDay(parseISO(img.captured_at)), 'yyyy-MM-dd'))
  )].sort();

  // Generate time markers based on zoom level
  const getTimeMarkers = useCallback(() => {
    let intervalSeconds;
    let formatString;
    
    if (zoomLevel <= 1) {
      // 1 hour intervals
      intervalSeconds = 3600;
      formatString = 'HH:00';
    } else if (zoomLevel <= 2) {
      // 30 minute intervals
      intervalSeconds = 1800;
      formatString = 'HH:mm';
    } else if (zoomLevel <= 4) {
      // 15 minute intervals
      intervalSeconds = 900;
      formatString = 'HH:mm';
    } else if (zoomLevel <= 6) {
      // 5 minute intervals
      intervalSeconds = 300;
      formatString = 'HH:mm';
    } else {
      // 1 minute intervals
      intervalSeconds = 60;
      formatString = 'HH:mm';
    }
    
    const totalSeconds = 24 * 60 * 60; // 24 hours in seconds
    const markerCount = Math.floor(totalSeconds / intervalSeconds) + 1;
    
    return Array.from({ length: markerCount }, (_, i) => {
      const seconds = i * intervalSeconds;
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const secs = seconds % 60;
      
      const time = setSeconds(setMinutes(setHours(startOfDay(selectedDate), hours), minutes), secs);
      return {
        time,
        label: format(time, formatString),
        position: (seconds / totalSeconds) * 100
      };
    });
  }, [selectedDate, zoomLevel]);

  const timeMarkers = getTimeMarkers();

  // Calculate image positions with dynamic spacing
  const getImagePositions = useCallback(() => {
    if (!images.length) return [];

    const positions = images.map(image => {
      const imageTime = parseISO(image.captured_at);
      const startTime = startOfDay(selectedDate);
      const minutesFromStart = differenceInMinutes(imageTime, startTime);
      const totalMinutesInDay = 24 * 60;
      const basePosition = (minutesFromStart / totalMinutesInDay) * 100;
      
      return {
        ...image,
        basePosition,
        time: imageTime,
        minutesFromStart
      };
    });

    // Sort by time to handle spacing
    positions.sort((a, b) => a.minutesFromStart - b.minutesFromStart);

    // Apply dynamic spacing to prevent overlaps
    const containerWidth = timelineRef.current?.offsetWidth || 1000;
    const imageWidth = 48 + (zoomLevel - 1) * 16; // Base 48px + zoom scaling
    const minSpacingPercent = (minImageSpacing / containerWidth) * 100;

    for (let i = 1; i < positions.length; i++) {
      const prevPos = positions[i - 1];
      const currentPos = positions[i];
      
      if (currentPos.basePosition - prevPos.basePosition < minSpacingPercent) {
        currentPos.basePosition = prevPos.basePosition + minSpacingPercent;
      }
    }

    return positions.map(pos => ({
      ...pos,
      position: Math.max(0, Math.min(100, pos.basePosition))
    }));
  }, [images, selectedDate, zoomLevel]);

  const imagePositions = getImagePositions();

  // Calculate seek position with SECOND precision
  useEffect(() => {
    if (currentTime) {
      const startTime = startOfDay(selectedDate);
      const secondsFromStart = differenceInSeconds(currentTime, startTime);
      const totalSecondsInDay = 24 * 60 * 60;
      const position = (secondsFromStart / totalSecondsInDay) * 100;
      setSeekPosition(Math.max(0, Math.min(100, position)));
    }
  }, [currentTime, selectedDate]);

  // Get time from mouse position - ACCURATE calculation
  const getTimeFromPosition = useCallback((clientX) => {
    if (!timelineRef.current) return null;
    
    const timelineContainer = timelineRef.current;
    const scrollContainer = scrollContainerRef.current;
    
    if (!scrollContainer) return null;
    
    // Get the exact timeline track element (the gray track with images)
    const timelineTrack = timelineContainer.querySelector('.timeline-track');
    if (!timelineTrack) return null;
    
    const trackRect = timelineTrack.getBoundingClientRect();
    const scrollLeft = scrollContainer.scrollLeft;
    
    // Calculate exact position within the track
    const x = clientX - trackRect.left;
    const trackWidth = trackRect.width;
    
    // Convert to percentage (0-100%)
    const percentage = Math.max(0, Math.min(100, (x / trackWidth) * 100));
    
    // Convert to time
    const totalSeconds = 24 * 60 * 60; // 24 hours in seconds
    const secondsFromStart = (percentage / 100) * totalSeconds;
    
    const startTime = startOfDay(selectedDate);
    return new Date(startTime.getTime() + secondsFromStart * 1000);
  }, [selectedDate]);

  // Find nearest image to a time - OPTIMIZED and ACCURATE
  const findNearestImage = useCallback((targetTime) => {
    if (!imagePositions.length) return null;
    
    let nearestImage = null;
    let minDiff = Infinity;
    
    for (const image of imagePositions) {
      const imageTime = parseISO(image.captured_at);
      const diff = Math.abs(targetTime.getTime() - imageTime.getTime());
      
      if (diff < minDiff) {
        minDiff = diff;
        nearestImage = image;
      }
    }
    
    // Return nearest image if within 2 minutes (more tolerant)
    return minDiff <= 2 * 60 * 1000 ? nearestImage : null;
  }, [imagePositions]);

  // Handle mouse interactions - PRECISE and REAL-TIME
  const handleMouseDown = useCallback((e) => {
    // Prevent image click events from interfering
    if (e.target.closest('.timeline-image')) return;
    
    setIsDragging(true);
    e.preventDefault();
    
    const time = getTimeFromPosition(e.clientX);
    if (time) {
      onSeek(time);
      const nearestImage = findNearestImage(time);
      if (nearestImage) {
        onImageSelect(nearestImage);
      }
    }
  }, [getTimeFromPosition, onSeek, findNearestImage, onImageSelect]);

  const handleMouseMove = useCallback((e) => {
    if (!isDragging) return;
    
    e.preventDefault();
    const time = getTimeFromPosition(e.clientX);
    
    if (time) {
      onSeek(time);
      // Real-time image selection during drag
      const nearestImage = findNearestImage(time);
      if (nearestImage) {
        onImageSelect(nearestImage);
      }
    }
  }, [isDragging, getTimeFromPosition, onSeek, findNearestImage, onImageSelect]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Global mouse events
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  // Zoom controls
  const handleZoomIn = () => {
    setZoomLevel(prev => Math.min(prev * 1.5, 8));
  };
  
  const handleZoomOut = () => {
    setZoomLevel(prev => Math.max(prev / 1.5, 0.5));
  };

  // Auto-scroll to current time when zoomed - SMOOTH and PRECISE
  useEffect(() => {
    if (scrollContainerRef.current && zoomLevel > 1 && isDragging) {
      const container = scrollContainerRef.current;
      const scrollWidth = container.scrollWidth;
      const containerWidth = container.clientWidth;
      
      // Calculate exact pixel position
      const targetPosition = (seekPosition / 100) * scrollWidth;
      const centerPosition = targetPosition - containerWidth / 2;
      
      // Only scroll if seek line is near edges
      const scrollLeft = container.scrollLeft;
      const leftEdge = scrollLeft + 50;
      const rightEdge = scrollLeft + containerWidth - 50;
      
      if (targetPosition < leftEdge || targetPosition > rightEdge) {
        container.scrollTo({
          left: Math.max(0, Math.min(scrollWidth - containerWidth, centerPosition)),
          behavior: 'smooth'
        });
      }
    }
  }, [seekPosition, zoomLevel, isDragging]);

  // Calendar handlers
  const handleDateSelect = (date) => {
    onDateChange(date);
    setShowCalendar(false);
  };

  const handleCalendarToggle = () => {
    if (!showCalendar && datePickerRef.current) {
      const rect = datePickerRef.current.getBoundingClientRect();
      setCalendarPosition({
        top: rect.top - 320, // Calendar height is approximately 320px
        left: rect.left
      });
    }
    setShowCalendar(!showCalendar);
  };

  // Calculate time lapse info
  const getTimeLapseInfo = useCallback(() => {
    if (imagePositions.length < 2) return null;
    
    const firstImage = imagePositions[0];
    const lastImage = imagePositions[imagePositions.length - 1];
    const duration = differenceInMinutes(lastImage.time, firstImage.time);
    
    return {
      duration: duration,
      count: imagePositions.length,
      interval: duration / (imagePositions.length - 1)
    };
  }, [imagePositions]);

  const timeLapseInfo = getTimeLapseInfo();

  return (
    <div className="h-full bg-gray-900 flex flex-col overflow-hidden">
      {/* Top Bar - Date Picker & Zoom Controls */}
      <div className="h-12 bg-gray-800 border-b border-gray-700 flex items-center justify-between px-4 flex-shrink-0">
        <div className="flex items-center space-x-4">
          {/* Date Picker */}
          <div className="relative">
            <button
              ref={datePickerRef}
              onClick={handleCalendarToggle}
              className="flex items-center space-x-2 px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded text-sm text-gray-300"
            >
              <CalendarIcon size={14} />
              <span>{format(selectedDate, 'MMM dd, yyyy')}</span>
              <span className="text-xs text-gray-400">({images.length} images)</span>
            </button>
          </div>

          {/* Time Lapse Info */}
          {timeLapseInfo && (
            <div className="text-xs text-gray-400">
              <span className="bg-gray-700 px-2 py-1 rounded">
                {timeLapseInfo.count} images • {Math.round(timeLapseInfo.duration)}min span • 
                ~{Math.round(timeLapseInfo.interval)}min intervals
              </span>
            </div>
          )}
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center space-x-2">
          <span className="text-xs text-gray-400">Zoom:</span>
          <button
            onClick={handleZoomOut}
            className="p-1 bg-gray-700 hover:bg-gray-600 rounded text-gray-300"
          >
            <ZoomOut size={14} />
          </button>
          <span className="text-xs text-gray-300 min-w-8 text-center">{zoomLevel.toFixed(1)}x</span>
          <button
            onClick={handleZoomIn}
            className="p-1 bg-gray-700 hover:bg-gray-600 rounded text-gray-300"
          >
            <ZoomIn size={14} />
          </button>
        </div>
      </div>

      {/* Timeline Track - Scrollable */}
      <div className="flex-1 overflow-hidden">
        <div 
          ref={scrollContainerRef}
          className="h-full overflow-x-auto overflow-y-hidden"
          style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
        >
          <div 
            ref={timelineRef}
            className="relative h-full select-none py-2"
            style={{ width: `${timelineWidth}%`, minWidth: '100%' }}
            onMouseDown={handleMouseDown}
          >
            {/* Time Markers */}
            <div className="absolute top-2 left-0 right-0 h-4">
              {timeMarkers.map((marker, index) => (
                <div
                  key={index}
                  className="absolute top-0 flex flex-col items-center"
                  style={{ left: `${marker.position}%` }}
                >
                  <div className="w-px h-3 bg-gray-600" />
                  <span className="text-xs text-gray-400 mt-1 whitespace-nowrap">
                    {marker.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Main Timeline Track */}
            <div className="timeline-track absolute top-6 left-0 right-0 h-20 bg-gray-950 border border-gray-700 rounded mx-5">
              {/* Grid Lines */}
              {timeMarkers.filter((_, i) => i % Math.max(1, Math.floor(4 / zoomLevel)) === 0).map((marker, index) => (
                <div
                  key={index}
                  className="absolute top-0 bottom-0 w-px bg-gray-800 opacity-30"
                  style={{ left: `${marker.position}%` }}
                />
              ))}

              {/* Image Indicators */}
              {imagePositions.map(image => {
                const indicatorWidth = Math.max(3, 2 + zoomLevel); // Width scales with zoom
                const indicatorHeight = Math.max(16, 12 + zoomLevel * 4); // Height scales with zoom
                return (
                  <div
                    key={image.id}
                    className="timeline-image absolute cursor-pointer group"
                    style={{ 
                      left: `${image.position}%`,
                      transform: 'translateX(-50%)',
                      bottom: '4px'
                    }}
                    onMouseEnter={(e) => {
                      setHoveredImage(image);
                      setMousePosition({ x: e.clientX, y: e.clientY });
                    }}
                    onMouseMove={(e) => {
                      setMousePosition({ x: e.clientX, y: e.clientY });
                    }}
                    onMouseLeave={() => setHoveredImage(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      onImageSelect(image);
                      // Set seek line to exact image time
                      onSeek(parseISO(image.captured_at));
                    }}
                  >
                    {/* Vertical Bar Indicator */}
                    <div 
                      className={`rounded-sm transition-all ${
                        hoveredImage?.id === image.id 
                          ? 'bg-blue-400 shadow-lg shadow-blue-400/50 scale-110' 
                          : image.file_available 
                            ? 'bg-green-500 hover:bg-green-400' 
                            : 'bg-red-500 hover:bg-red-400'
                      }`}
                      style={{
                        width: `${indicatorWidth}px`,
                        height: `${indicatorHeight}px`
                      }}
                    />

                    {/* Hover Dialog with Image Preview */}
                    {hoveredImage?.id === image.id && createPortal(
                      <div 
                        className="fixed z-50 pointer-events-none"
                        style={{
                          left: `${Math.min(window.innerWidth - 220, Math.max(20, mousePosition.x + 15))}px`,
                          top: `${Math.max(20, mousePosition.y - 140)}px`
                        }}
                      >
                        <div className="bg-gray-800 rounded-lg border border-gray-600 shadow-xl overflow-hidden">
                          {/* Image Preview */}
                          <div className="w-48 h-32 bg-gray-700">
                            <img
                              src={image.imageUrl}
                              alt={image.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.nextSibling.style.display = 'flex';
                              }}
                            />
                            <div className="w-full h-full hidden items-center justify-center text-gray-500">
                              <span className="text-xs">Image not available</span>
                            </div>
                          </div>
                          
                          {/* Image Info */}
                          <div className="p-3">
                            <div className="text-xs font-medium text-white mb-1 truncate">
                              {image.name}
                            </div>
                            <div className="text-xs text-gray-400 mb-2">
                              {format(image.time, 'HH:mm:ss')} • {image.distance_cm}cm
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-gray-500">
                                #{image.sequenceNumber}
                              </span>
                              <div className={`w-2 h-2 rounded-full ${
                                image.file_available ? 'bg-green-500' : 'bg-red-500'
                              }`} />
                            </div>
                          </div>
                        </div>
                      </div>,
                      document.body
                    )}
                  </div>
                );
              })}

              {/* Seek Line */}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-20 pointer-events-none"
                style={{
                  left: `${seekPosition}%`,
                  transform: 'translateX(-50%)',
                }}
              >
                <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-red-500 rounded-full" />
                {/* Current time display */}
                {currentTime && (
                  <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-red-500 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                    {format(currentTime, 'HH:mm:ss')}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Calendar Portal */}
      {showCalendar && createPortal(
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setShowCalendar(false)} 
          />
          <div 
            className="fixed z-50"
            style={{
              top: `${calendarPosition.top}px`,
              left: `${calendarPosition.left}px`
            }}
          >
            <Calendar
              selectedDate={selectedDate}
              availableDates={availableDates}
              onDateSelect={handleDateSelect}
              onClose={() => setShowCalendar(false)}
            />
          </div>
        </>,
        document.body
      )}
    </div>
  );
};

export default Timeline;