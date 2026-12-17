import { useEffect, useRef, useState } from 'react';
import { Eye, VideoOff } from 'lucide-react';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

interface WebcamTrackerProps {
  onEyeContactUpdate: (pct: number) => void;
}

export function WebcamTracker({ onEyeContactUpdate }: WebcamTrackerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [eyeContactPct, setEyeContactPct] = useState(85);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let landmarker: FaceLandmarker | null = null;
    let animationFrameId = 0;
    let lastVideoTime = -1;
    let totalChecks = 0;
    let focusedChecks = 0;
    let active = true;

    const initTracker = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480, facingMode: 'user' },
          audio: false,
        });

        if (!active || !videoRef.current) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraReady(true);

        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
        );

        landmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          },
          runningMode: 'VIDEO',
          numFaces: 1,
        });

        const detectLoop = () => {
          if (!active || !videoRef.current || !landmarker) return;
          const video = videoRef.current;

          if (video.readyState >= 2 && video.videoWidth > 0 && video.currentTime !== lastVideoTime) {
            lastVideoTime = video.currentTime;
            const results = landmarker.detectForVideo(video, performance.now());
            totalChecks += 1;

            if (results.faceLandmarks && results.faceLandmarks.length > 0) {
              const lm = results.faceLandmarks[0];
              const nose = lm[1];
              const leftEye = lm[33];
              const rightEye = lm[263];
              const chin = lm[152];

              const eyeMidX = (leftEye.x + rightEye.x) / 2;
              const eyeMidY = (leftEye.y + rightEye.y) / 2;
              const eyeWidth = Math.abs(rightEye.x - leftEye.x) || 1;
              const faceHeight = Math.abs(chin.y - eyeMidY) || 1;

              const yawRatio = Math.abs(nose.x - eyeMidX) / eyeWidth;
              const pitchRatio = (nose.y - eyeMidY) / faceHeight;

              // Candidate is facing forward toward the screen/camera
              if (yawRatio < 0.22 && pitchRatio > 0.25 && pitchRatio < 0.65) {
                focusedChecks += 1;
              }
            }

            if (totalChecks % 10 === 0) {
              const pct = Math.round((focusedChecks / totalChecks) * 100);
              setEyeContactPct(pct);
              onEyeContactUpdate(pct);
            }
          }

          animationFrameId = requestAnimationFrame(detectLoop);
        };

        detectLoop();
      } catch {
        if (active) {
          setCameraError('Camera unavailable — continuing with default telemetry.');
        }
      }
    };

    initTracker();

    return () => {
      active = false;
      cancelAnimationFrame(animationFrameId);
      landmarker?.close();
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [onEyeContactUpdate]);

  return (
    <div className="bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 relative">
      {cameraError ? (
        <div className="h-44 flex flex-col items-center justify-center text-slate-400 text-xs gap-2 p-4 text-center">
          <VideoOff className="w-5 h-5 text-slate-500" />
          <span>{cameraError}</span>
        </div>
      ) : (
        <div className="relative h-48 sm:h-56 bg-black flex items-center justify-center">
          <video
            ref={videoRef}
            muted
            playsInline
            className="h-full w-full object-cover -scale-x-100"
          />
          {cameraReady && (
            <div className="absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/80 text-white text-xs font-medium backdrop-blur-sm">
              <Eye className="w-3.5 h-3.5 text-emerald-400" />
              Eye Contact: {eyeContactPct}%
            </div>
          )}
        </div>
      )}
    </div>
  );
}