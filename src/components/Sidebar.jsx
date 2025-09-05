import { format, parseISO } from 'date-fns';
import { Camera, MapPin, Clock, Hash, Server, FileText, Zap, Database } from 'lucide-react';

const Sidebar = ({ selectedImage }) => {
  if (!selectedImage) {
    return (
      <div className="h-full p-6 flex items-center justify-center text-gray-500 bg-gray-900">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-800 rounded-lg mx-auto mb-3 flex items-center justify-center">
            <FileText size={24} className="text-gray-600" />
          </div>
          <p className="text-sm">No image selected</p>
        </div>
      </div>
    );
  }

  const formatDate = (dateString) => {
    return format(parseISO(dateString), 'MMM dd, yyyy HH:mm:ss');
  };

  const InfoCard = ({ icon: Icon, title, children, className = "" }) => (
    <div className={`bg-gray-850 rounded-lg p-4 ${className}`}>
      <div className="flex items-center space-x-2 mb-3">
        <Icon size={16} className="text-gray-400" />
        <h3 className="text-sm font-medium text-gray-300">{title}</h3>
      </div>
      <div className="space-y-2">
        {children}
      </div>
    </div>
  );

  const InfoItem = ({ label, value, mono = false }) => (
    <div>
      <p className="text-xs text-gray-500 uppercase tracking-wide">{label}</p>
      <p className={`text-sm text-gray-200 ${mono ? 'font-mono' : ''} break-all`}>
        {value || 'N/A'}
      </p>
    </div>
  );

  const StatusBadge = ({ status, available }) => (
    <div className="flex items-center space-x-2">
      <div className={`w-2 h-2 rounded-full ${available ? 'bg-green-500' : 'bg-red-500'}`} />
      <span className={`text-xs px-2 py-1 rounded ${
        available ? 'bg-green-900 text-green-200' : 'bg-red-900 text-red-200'
      }`}>
        {status}
      </span>
    </div>
  );

  return (
    <div className="h-screen bg-gray-900 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-800">
        <h2 className="text-lg font-semibold text-gray-200">Image Details</h2>
        <p className="text-xs text-gray-500 mt-1">ID: #{selectedImage.id}</p>
      </div>

      <div className="flex-1 p-4 space-y-4 overflow-y-auto">
        {/* Image Preview */}
        <div className="aspect-video bg-gray-850 rounded-lg overflow-hidden">
          <img
            src={selectedImage.imageUrl}
            alt={selectedImage.name}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Basic Information */}
        <InfoCard icon={FileText} title="File Information">
          <InfoItem 
            label="Name" 
            value={selectedImage.name}
            mono={true}
          />
          <InfoItem 
            label="Captured At" 
            value={formatDate(selectedImage.captured_at)}
          />
          <InfoItem 
            label="Sequence" 
            value={`#${selectedImage.sequenceNumber}`}
            mono={true}
          />
          <div className="pt-2">
            <StatusBadge 
              status={selectedImage.file_available ? 'Available' : 'Unavailable'}
              available={selectedImage.file_available}
            />
          </div>
        </InfoCard>

        {/* Device Information */}
        <InfoCard icon={Server} title="Device">
          <InfoItem 
            label="Name" 
            value={selectedImage.device.name}
            mono={true}
          />
          <InfoItem 
            label="Description" 
            value={selectedImage.device.description}
          />
          <InfoItem 
            label="RPI Number" 
            value={selectedImage.rpi_no}
            mono={true}
          />
          <InfoItem 
            label="Device ID" 
            value={selectedImage.device_id}
            mono={true}
          />
          <div className="pt-2">
            <StatusBadge 
              status={selectedImage.device.status}
              available={selectedImage.device.status === 'activated'}
            />
          </div>
        </InfoCard>

        {/* Measurement Data */}
        <InfoCard icon={MapPin} title="Measurement">
          <InfoItem 
            label="Distance" 
            value={`${selectedImage.distance_cm} cm`}
            mono={true}
          />
          <InfoItem 
            label="Location" 
            value={selectedImage.location}
          />
          <InfoItem 
            label="Camera ID" 
            value={selectedImage.camera_id}
            mono={true}
          />
        </InfoCard>

        {/* Storage Information */}
        <InfoCard icon={Database} title="Storage">
          <InfoItem 
            label="Bucket" 
            value={selectedImage.device.bucket}
            mono={true}
          />
          <InfoItem 
            label="Path" 
            value={selectedImage.image_path}
            mono={true}
          />
          <InfoItem 
            label="Last Modified" 
            value={formatDate(selectedImage.last_modified)}
          />
        </InfoCard>

        {/* Navigation */}
        <InfoCard icon={Hash} title="Navigation">
          <div className="grid grid-cols-2 gap-4">
            <InfoItem 
              label="Previous" 
              value={selectedImage.previousId ? `#${selectedImage.previousId}` : 'None'}
              mono={true}
            />
            <InfoItem 
              label="Next" 
              value={selectedImage.nextId ? `#${selectedImage.nextId}` : 'None'}
              mono={true}
            />
          </div>
        </InfoCard>

        {/* Detection Data */}
        {selectedImage.detection && Object.keys(selectedImage.detection.objects).length > 0 && (
          <InfoCard icon={Zap} title="Detection">
            <div className="bg-gray-900 rounded p-3">
              <pre className="text-xs font-mono text-gray-400">
                {JSON.stringify(selectedImage.detection.objects, null, 2)}
              </pre>
            </div>
          </InfoCard>
        )}
      </div>
    </div>
  );
};

export default Sidebar;