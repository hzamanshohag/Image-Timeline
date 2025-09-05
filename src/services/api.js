import apiResponse from '../assets/api_response.json';

export const fetchImages = async () => {
  try {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // In future, replace with actual API call:
    // const response = await fetch('/api/images');
    // return await response.json();
    
    return apiResponse;
  } catch (error) {
    console.error('Error fetching images:', error);
    return [];
  }
};

export const processImageData = (images) => {
  return images.map(img => ({
    ...img,
    // Use placeholder images if imageUrl doesn't exist
    imageUrl: img.imageUrl || `https://picsum.photos/400/300?random=${img.id}`,
    captured_at: new Date(img.captured_at).toISOString(),
  }));
};