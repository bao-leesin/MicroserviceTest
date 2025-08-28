import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { Alert } from 'antd';

interface HLSPlayerProps {
  url: string;
  width?: string | number;
  height?: string | number;
  debug?: boolean;
  isInModal?: boolean;
  onError?: (error: string) => void;
  onLoad?: () => void;
}

const HLSPlayer: React.FC<HLSPlayerProps> = ({
  url,
  width = '100%',
  height = 300,
  debug = false,
  isInModal = false,
  onError,
  onLoad
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !url) return;

    if (debug) {
      console.log('HLSPlayer: Initializing for URL:', url);
      console.log('HLSPlayer: HLS supported:', Hls.isSupported());
    }

    // Clean up previous instance
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    setError(null);

    if (Hls.isSupported()) {
      // Use the same simple configuration as the working test
      const hls = new Hls({
        debug: debug,
      });

      hlsRef.current = hls;

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (debug) console.log('✅ HLSPlayer: Manifest parsed successfully');
        onLoad?.();
      });

      hls.on(Hls.Events.ERROR, (event, data) => {
        console.error('❌ HLSPlayer: Error:', event, data);
        if (data.fatal) {
          const errorMessage = `HLS Error: ${data.details || 'Unknown error'}`;
          setError(errorMessage);
          onError?.(errorMessage);
        }
      });

      hls.on(Hls.Events.MEDIA_ATTACHED, () => {
        if (debug) console.log('📹 HLSPlayer: Media attached, loading source');
        hls.loadSource(url);
      });

      // Simple attachment like the working test
      hls.attachMedia(video);

      return () => {
        hls.destroy();
      };
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      if (debug) console.log('HLSPlayer: Using native HLS support');
      video.src = url;
      
      const handleLoad = () => onLoad?.();
      const handleError = () => {
        const errorMessage = 'Failed to load HLS stream';
        setError(errorMessage);
        onError?.(errorMessage);
      };
      
      video.addEventListener('loadeddata', handleLoad);
      video.addEventListener('error', handleError);
      
      return () => {
        video.removeEventListener('loadeddata', handleLoad);
        video.removeEventListener('error', handleError);
      };
    } else {
      const errorMessage = 'HLS not supported in this browser';
      setError(errorMessage);
      onError?.(errorMessage);
    }
  }, [url, debug, onError, onLoad]);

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

  if (error) {
    return (
      <div style={containerStyle}>
        <Alert
          message="Video Error"
          description={error}
          type="error"
          showIcon
        />
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      <video
        ref={videoRef}
        controls
        playsInline
        style={{
          width: '100%',
          height: '100%',
          maxHeight: isInModal ? '70vh' : height,
        }}
      >
        Your browser does not support HLS video playback.
      </video>
    </div>
  );
};

export default HLSPlayer;
