import React, { useRef, useEffect, useState } from 'react';
import Webcam from 'react-webcam';

const POSE_CONNECTIONS = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [27, 29], [29, 31],
  [24, 26], [26, 28], [28, 30], [30, 32],
  [15, 17], [15, 19], [15, 21],
  [16, 18], [16, 20], [16, 22]
];

const WebcamCapture = ({
  onFrame,
  poseData,
  isCorrect,
  feedback,
  repCount
}) => {
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 640, height: 480 });

  useEffect(() => {
    const interval = setInterval(() => {
      if (webcamRef.current && onFrame) {
        const imageSrc = webcamRef.current.getScreenshot();
        if (imageSrc) {
          onFrame(imageSrc);
        }
      }
    }, 100);

    return () => clearInterval(interval);
  }, [onFrame]);

  useEffect(() => {
    if (poseData && poseData.landmarks && canvasRef.current && webcamRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      const video = webcamRef.current.video;

      if (video) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        setDimensions({ width: video.videoWidth, height: video.videoHeight });

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const landmarks = poseData.landmarks;

        POSE_CONNECTIONS.forEach(([start, end]) => {
          if (landmarks[start] && landmarks[end]) {
            const startX = landmarks[start].x * canvas.width;
            const startY = landmarks[start].y * canvas.height;
            const endX = landmarks[end].x * canvas.width;
            const endY = landmarks[end].y * canvas.height;

            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.lineTo(endX, endY);
            ctx.strokeStyle = isCorrect ? '#00ff00' : '#ff0000';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        });

        landmarks.forEach((landmark, idx) => {
          const x = landmark.x * canvas.width;
          const y = landmark.y * canvas.height;

          ctx.beginPath();
          ctx.arc(x, y, 4, 0, 2 * Math.PI);
          ctx.fillStyle = isCorrect ? '#00ff00' : '#ff0000';
          ctx.fill();
        });

        // ctx.font = 'bold 24px Arial';
        // ctx.fillStyle = isCorrect ? '#00ff00' : '#ff0000';
        // ctx.fillText(
        //   isCorrect ? 'CORRECT FORM' : 'INCORRECT FORM',
        //   10,
        //   30
        // );

        ctx.font = 'bold 20px Arial';
        ctx.fillStyle = '#000000ff';
        ctx.fillText(`Reps: ${repCount}`, 10, 30);
      }
    }
  }, [poseData, isCorrect, repCount]);

  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: '640px' }}>
      <Webcam
        ref={webcamRef}
        screenshotFormat="image/jpeg"
        style={{
          width: '100%',
          height: 'auto',
          transform: 'scaleX(1)'
        }}
      />
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: 'auto',
          transform: 'scaleX(1)'
        }}
      />
    </div>
  );
};

export default WebcamCapture;
