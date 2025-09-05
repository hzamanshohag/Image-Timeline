export interface Detection {
  objects: Record<string, any>;
}

export interface Device {
  id: number;
  name: string;
  description: string;
  last_modified: string;
  user_name: string;
  password: string;
  device_user_id: number;
  auto_bucket: boolean;
  status: string;
  bucket: string;
}

export interface ImageData {
  id: number;
  name: string;
  device_id: number;
  rpi_no: string;
  distance_cm: string;
  image_path: string;
  camera_id: number | null;
  authenticated_url: string;
  captured_at: string;
  file_available: boolean;
  detection: Detection;
  location: string | null;
  last_modified: string;
  device: Device;
  camera: any | null;
  imageUrl: string;
  sequenceNumber: number;
  previousId: number | null;
  nextId: number | null;
}

export interface TimelinePosition {
  x: number;
  time: Date;
}

export interface PlaybackState {
  isPlaying: boolean;
  currentIndex: number;
  playbackSpeed: number;
}