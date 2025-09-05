import { useState, useMemo } from 'react';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const Calendar = ({ selectedDate, onDateSelect, availableDates, onClose }) => {
  const [currentMonth, setCurrentMonth] = useState(selectedDate || new Date());

  const availableDateSet = useMemo(() => {
    return new Set(availableDates.map(date => format(new Date(date), 'yyyy-MM-dd')));
  }, [availableDates]);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 1 }); // Monday
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const dateRange = eachDayOfInterval({ start: startDate, end: endDate });

  const handlePrevMonth = () => {
    setCurrentMonth(prev => subMonths(prev, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(prev => addMonths(prev, 1));
  };

  const handleDateClick = (date) => {
    const dateString = format(date, 'yyyy-MM-dd');
    if (availableDateSet.has(dateString)) {
      onDateSelect(date);
      onClose();
    }
  };

  const isDateAvailable = (date) => {
    const dateString = format(date, 'yyyy-MM-dd');
    return availableDateSet.has(dateString);
  };

  const isToday = (date) => {
    return isSameDay(date, new Date());
  };

  const isSelected = (date) => {
    return selectedDate && isSameDay(date, selectedDate);
  };

  return (
    <div className="bg-gray-800 rounded-lg border border-gray-600 shadow-lg p-4 w-80">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={handlePrevMonth}
          className="p-1 hover:bg-gray-700 rounded transition-colors text-gray-400"
        >
          <ChevronLeft size={20} />
        </button>
        
        <h2 className="text-lg font-semibold text-gray-200">
          {format(currentMonth, 'MMMM yyyy')}
        </h2>
        
        <button
          onClick={handleNextMonth}
          className="p-1 hover:bg-gray-700 rounded transition-colors text-gray-400"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Days of week header */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
          <div key={day} className="text-center text-xs font-medium text-gray-400 py-2">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-1">
        {dateRange.map(date => {
          const isCurrentMonth = isSameMonth(date, currentMonth);
          const isAvailable = isDateAvailable(date);
          const isTodayDate = isToday(date);
          const isSelectedDate = isSelected(date);

          return (
            <button
              key={date.toISOString()}
              onClick={() => handleDateClick(date)}
              disabled={!isAvailable}
              className={`
                h-8 w-8 text-sm rounded transition-colors relative
                ${!isCurrentMonth 
                  ? 'text-gray-600' 
                  : isAvailable
                    ? isSelectedDate
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'text-gray-200 hover:bg-gray-700'
                    : 'text-gray-600 cursor-not-allowed'
                }
                ${isTodayDate && !isSelectedDate ? 'ring-1 ring-gray-500' : ''}
              `}
            >
              {format(date, 'd')}
              
              {/* Dot indicator for available dates */}
              {isAvailable && !isSelectedDate && (
                <div className="absolute bottom-0.5 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-green-400 rounded-full"></div>
              )}
            </button>
          );
        })}
      </div>

      {/* Footer */}
      <div className="mt-4 pt-3 border-t border-gray-700">
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>{availableDates.length} dates available</span>
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-green-400 rounded-full"></div>
              <span>Available</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 ring-1 ring-gray-500 rounded-full"></div>
              <span>Today</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Calendar;