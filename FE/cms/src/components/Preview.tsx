import React, { useEffect, useRef, useState } from 'react';
import { Button, Modal, Spin, Alert } from 'antd';
import { PlayCircleOutlined, EyeOutlined, FileImageOutlined, SoundOutlined } from '@ant-design/icons';
import HLSPlayer from './players/HLSPlayer';

interface PreviewProps {
  url?: string;
  title?: string;
  width?: number | string;
  height?: number | string;
  showModal?: boolean;
  className?: string;
  debug?: boolean; // Add debug prop to show additional info
}

// Helper function to determine media type from URL
const getMediaType = (url: string): 'image' | 'video' | 'audio' | 'm3u8' | 'youtube' | 'unknown' => {
  if (!url) return 'unknown';
  
  const lowerUrl = url.toLowerCase();
  
  // Check for YouTube URLs
  if (lowerUrl.includes('youtube.com/watch') || 
      lowerUrl.includes('youtu.be/') || 
      lowerUrl.includes('youtube.com/embed/') ||
      lowerUrl.includes('youtube.com/v/')) {
    return 'youtube';
  }
  
  // Check for m3u8 (HLS streaming)
  if (lowerUrl.includes('.m3u8') || lowerUrl.includes('m3u8')) {
    return 'm3u8';
  }
  
  // Check for audio formats
  if (lowerUrl.match(/\.(mp3|wav|ogg|aac|flac|m4a|wma|opus)(\?|$)/)) {
    return 'audio';
  }
  
  // Check for video formats
  if (lowerUrl.match(/\.(mp4|webm|ogg|avi|mov|wmv|flv|mkv)(\?|$)/)) {
    return 'video';
  }
  
  // Check for image formats
  if (lowerUrl.match(/\.(jpg|jpeg|png|gif|bmp|webp|svg)(\?|$)/)) {
    return 'image';
  }
  
  return 'unknown';
};

// Helper function to extract YouTube video ID from URL
 const getYouTubeVideoId = (url: string): string | null => {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/)([^&\n?#]+)/,
    /youtube\.com\/watch\?.*v=([^&\n?#]+)/
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }
  
  return null;
};

export const Preview: React.FC<PreviewProps> = ({
  url,
  title = 'Preview',
  width = '100%',
  height = 300,
  showModal = true,
  className = '',
  debug = false
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentMediaType, setCurrentMediaType] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const detectedMediaType = url ? getMediaType(url) : 'unknown';
  const mediaType = currentMediaType || detectedMediaType;

  // Only log when debug is enabled to reduce console spam
  if (debug) {
    console.log('Preview component - URL:', url, 'Detected Type:', detectedMediaType, 'Current Type:', mediaType);
  }

  // Clean up effect
  useEffect(() => {
    return () => {
      // Cleanup when component unmounts
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, []);

  // Reset state when URL changes
  useEffect(() => {
    // Clear any existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    
    setCurrentMediaType(null);
    setError(null);
    setLoading(false);
  }, [url]);

  // Handle video load events
  const handleVideoLoad = () => {
    // Clear timeout if video loads successfully
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    
    setLoading(false);
    setError(null);
  };

  const handleVideoError = (event: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = event.currentTarget;
    const error = video.error;
    
    console.log('Video failed to load:', event, 'Error code:', error?.code, 'Error message:', error?.message);
    setLoading(false);
    
    // Try fallback to image only for originally detected video types
    if (detectedMediaType === 'video') {
      console.log('Video failed, trying fallback to image...');
      setError(null);
      setTimeout(() => {
        setCurrentMediaType('image');
      }, 100);
    } else {
      // Show specific error message based on error code
      let errorMessage = 'Failed to load video';
      if (error) {
        switch (error.code) {
          case 1: // MEDIA_ERR_ABORTED
            errorMessage = 'Video loading was aborted';
            break;
          case 2: // MEDIA_ERR_NETWORK
            errorMessage = 'Network error while loading video';
            break;
          case 3: // MEDIA_ERR_DECODE
            errorMessage = 'Video format not supported or corrupted';
            break;
          case 4: // MEDIA_ERR_SRC_NOT_SUPPORTED
            errorMessage = 'Video format or URL not supported';
            break;
          default:
            errorMessage = `Video error (code: ${error.code})`;
        }
      }
      errorMessage += '. This might be due to CORS restrictions or unsupported format.';
      setError(errorMessage);
    }
  };

  // Handle image load events
  const handleImageLoad = () => {
    setLoading(false);
    setError(null);
  };

  const handleImageError = () => {
    setError('Failed to load image');
    setLoading(false);
  };

  // Render preview based on media type
  const renderPreview = (isInModal = false) => {
    if (!url) {
      return (
        <div className="flex items-center justify-center bg-gray-100 rounded" style={{ width, height }}>
          <span className="text-gray-500">No preview available</span>
        </div>
      );
    }

    const containerStyle: React.CSSProperties = {
      width: isInModal ? '100%' : width,
      height: isInModal ? 'auto' : height,
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#f5f5f5',
      borderRadius: 8,
      overflow: 'hidden',
    };

    if (loading) {
      return (
        <div style={containerStyle}>
          <Spin size="large" />
          {debug && (
            <div style={{
              position: 'absolute',
              bottom: '8px',
              left: '8px',
              background: 'rgba(0,0,0,0.7)',
              color: 'white',
              padding: '4px 8px',
              borderRadius: '4px',
              fontSize: '12px',
            }}>
              Loading: {mediaType}
            </div>
          )}
        </div>
      );
    }

    if (error) {
      return (
        <div style={containerStyle}>
          <Alert
            message="Preview Error"
            description={error}
            type="error"
            showIcon
          />
          {debug && (
            <div style={{ marginTop: '8px', fontSize: '12px', color: '#666' }}>
              Debug: URL={url}, Type={mediaType}
            </div>
          )}
        </div>
      );
    }

    switch (mediaType) {
      case 'youtube': {
        const videoId = getYouTubeVideoId(url);
        if (!videoId) {
          return (
            <div style={containerStyle}>
              <Alert
                message="Invalid YouTube URL"
                description="Could not extract video ID from the URL"
                type="error"
                showIcon
              />
            </div>
          );
        }
        
        return (
          <div style={containerStyle}>
            <iframe
              src={`https://www.youtube.com/embed/${videoId}`}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                minHeight: isInModal ? '400px' : height,
              }}
              allowFullScreen
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              title={title}
            />
          </div>
        );
      }

      case 'm3u8':
        // Use dedicated HLS player
        return (
          <HLSPlayer
            url={url}
            width={isInModal ? '100%' : width}
            height={isInModal ? 'auto' : height}
            debug={debug}
            isInModal={isInModal}
            onError={(errorMessage: string) => {
              setError(errorMessage);
              // If HLS fails, try as regular video
              setTimeout(() => {
                setCurrentMediaType('video');
                setError(null);
              }, 2000);
            }}
            onLoad={() => {
              setLoading(false);
              setError(null);
            }}
          />
        );

      case 'video':
        return (
          <div style={containerStyle}>
            {debug && (
              <div style={{
                position: 'absolute',
                top: '8px',
                left: '8px',
                background: 'rgba(0,0,0,0.7)',
                color: 'white',
                padding: '4px 8px',
                borderRadius: '4px',
                fontSize: '12px',
                zIndex: 10
              }}>
                VIDEO | Loading: {loading ? 'YES' : 'NO'}
              </div>
            )}
            {/* Show a play overlay for small videos (like in tables) */}
            {!isInModal && typeof width === 'number' && width < 200 && (
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                background: 'rgba(0,0,0,0.5)',
                borderRadius: '50%',
                width: '40px',
                height: '40px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 5,
                pointerEvents: 'none'
              }}>
                <PlayCircleOutlined style={{ color: 'white', fontSize: '24px' }} />
              </div>
            )}
            <video
              key={`video-${url}`}
              ref={videoRef}
              controls
              playsInline
              preload="none"
              autoPlay={false}
              muted={false}
              poster={url.replace(/\.(mp4|webm|ogg|avi|mov|wmv|flv|mkv)(\?.*)?$/i, '.jpg')} // Try to use a poster image
              src={url}
              crossOrigin="anonymous"
              style={{
                width: '100%',
                height: '100%',
                maxHeight: isInModal ? '70vh' : height,
                display: 'block', // Ensure video is displayed
                backgroundColor: '#000', // Add background to see video bounds
                border: debug ? '2px solid red' : 'none', // Debug border
              }}
              onCanPlay={() => {
                console.log('Video can play');
                if (videoRef.current) {
                  console.log('Video element properties:', {
                    readyState: videoRef.current.readyState,
                    networkState: videoRef.current.networkState,
                    videoWidth: videoRef.current.videoWidth,
                    videoHeight: videoRef.current.videoHeight,
                    duration: videoRef.current.duration,
                    currentSrc: videoRef.current.currentSrc
                  });
                }
                handleVideoLoad();
              }}
              onCanPlayThrough={() => {
                console.log('Video can play through');
                setLoading(false);
              }}
              onError={handleVideoError}
              onLoadStart={() => {
                console.log('Video load started for:', url);
                setLoading(true);
              }}
              onLoadedMetadata={() => {
                console.log('Video metadata loaded');
                if (videoRef.current) {
                  console.log('Video metadata:', {
                    videoWidth: videoRef.current.videoWidth,
                    videoHeight: videoRef.current.videoHeight,
                    duration: videoRef.current.duration
                  });
                }
              }}
              onLoadedData={() => {
                console.log('Video data loaded');
                // Clear timeout on successful load
                if (timeoutRef.current) {
                  clearTimeout(timeoutRef.current);
                  timeoutRef.current = null;
                }
                setLoading(false);
              }}
              onProgress={() => {
                console.log('Video loading progress');
              }}
              onSuspend={() => {
                console.log('Video loading suspended');
                setLoading(false); // Clear loading when suspended
              }}
              onWaiting={() => {
                console.log('Video waiting for data');
              }}
              onStalled={() => {
                console.log('Video stalled');
                setLoading(false); // Clear loading when stalled
              }}
              onAbort={() => {
                console.log('Video loading aborted');
                setLoading(false);
              }}
              onEmptied={() => {
                console.log('Video emptied');
                setLoading(false);
              }}
            >
              Your browser does not support the video tag.
            </video>
          </div>
        );

      case 'audio':
        return (
          <div style={{
            ...containerStyle,
            height: isInModal ? 'auto' : Math.max(60, typeof height === 'number' ? height : 60),
            minHeight: '60px',
            flexDirection: 'column',
            padding: '10px',
            gap: '8px'
          }}>
            {/* Audio icon */}
            <div style={{
              color: '#667eea',
              fontSize: '20px',
              textAlign: 'center'
            }}>
              <SoundOutlined /> Audio File
            </div>
            
            {/* Audio element with error handling */}
            <audio
              controls
              preload="none"
              src={url}
              style={{
                width: '100%',
                maxWidth: '300px',
                height: '32px'
              }}
              onError={(e) => {
                console.error('Audio failed to load:', e);
                console.error('Audio error details:', e.currentTarget.error);
                console.error('Audio URL:', url);
              }}
              onCanPlay={() => {
                console.log('Audio can play:', url);
              }}
              onLoadStart={() => {
                console.log('Audio load started:', url);
              }}
            />
            
            {/* Always show direct link as primary option */}
            <div style={{
              textAlign: 'center',
              fontSize: '12px'
            }}>
              <a 
                href={url} 
                target="_blank" 
                rel="noopener noreferrer"
                style={{ 
                  color: '#1890ff',
                  textDecoration: 'underline'
                }}
              >
                🎵 Open in new tab
              </a>
            </div>
          </div>
        );

      case 'image':
        return (
          <div style={containerStyle}>
            <img
              src={url}
              alt={title}
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                objectFit: 'contain',
              }}
              onLoad={handleImageLoad}
              onError={handleImageError}
              onLoadStart={() => {
                console.log('Image load started');
                setLoading(true);
                // Clear loading after 5 seconds if image doesn't load
                setTimeout(() => {
                  setLoading(false);
                }, 5000);
              }}
            />
          </div>
        );

      default:
        // For unknown types, show unsupported message if we haven't tried fallback yet
        if (currentMediaType === mediaType) {
          return (
            <div style={containerStyle}>
              <Alert
                message="Unsupported Media Type"
                description="This URL format is not supported for preview. Supported formats: Images (jpg, png, gif, etc.), Videos (mp4, webm, etc.), Audio files (mp3, wav, ogg, etc.), HLS streams (m3u8), and YouTube URLs."
                type="warning"
                showIcon
              />
            </div>
          );
        }
        
        // If we're in fallback mode, try rendering based on the current media type
        return renderPreview(isInModal);
    }
  };

  // Get appropriate icon for preview button
  const getPreviewIcon = () => {
    switch (mediaType) {
      case 'youtube':
      case 'm3u8':
      case 'video':
        return <PlayCircleOutlined />;
      case 'audio':
        return <SoundOutlined />;
      case 'image':
        return <FileImageOutlined />;
      default:
        return <EyeOutlined />;
    }
  };

  // Get preview button text
  const getPreviewText = () => {
    switch (mediaType) {
      case 'youtube':
        return 'Watch YouTube';
      case 'm3u8':
        return 'Play Stream';
      case 'video':
        return 'Play Video';
      case 'audio':
        return 'Play Audio';
      case 'image':
        return 'View Image';
      default:
        return 'Preview';
    }
  };

  if (!showModal) {
    return <div className={className}>{renderPreview()}</div>;
  }

  return (
    <div className={className}>
      {url ? (
        <Button
          type="link"
          icon={getPreviewIcon()}
          onClick={(e) => {
            e.stopPropagation();
            setIsModalOpen(true);
          }}
          size="small"
        >
          {getPreviewText()}
        </Button>
      ) : (
        <span className="text-gray-400">No preview</span>
      )}

      <Modal
        open={isModalOpen}
        title={title}
        footer={null}
        onCancel={() => setIsModalOpen(false)}
        width="80%"
        style={{ maxWidth: '1000px' }}
        destroyOnHidden
      >
        {renderPreview(true)}
      </Modal>
    </div>
  );
};
