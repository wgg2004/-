import React, { useEffect, useRef, useState } from 'react';
import { Camera, Hand, Zap, Scissors } from 'lucide-react';

// Declare global types for MediaPipe
declare global {
  interface Window {
    Hands: any;
    Camera: any;
  }
}

const HeartCanvas: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [librariesReady, setLibrariesReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Poll for MediaPipe libraries to be ready
  useEffect(() => {
    const checkLibraries = () => {
      if (window.Hands && window.Camera) {
        setLibrariesReady(true);
      } else {
        setTimeout(checkLibraries, 500);
      }
    };
    checkLibraries();
  }, []);

  // Toggle Camera
  const toggleCamera = async () => {
    setError(null);
    
    if (isCameraActive) {
      setIsCameraActive(false);
      // Clean stop of video tracks
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
    } else {
      if (!librariesReady) {
        setError("Gesture core loading... please wait.");
        return;
      }
      setCameraLoading(true);
      setIsCameraActive(true);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let particles: Particle[] = [];
    let width = window.innerWidth;
    let height = window.innerHeight;
    
    // --- Helper: Generate Text Points ---
    const getTextPoints = (text: string): {x: number, y: number}[] => {
      const offCanvas = document.createElement('canvas');
      offCanvas.width = width;
      offCanvas.height = height;
      const offCtx = offCanvas.getContext('2d');
      if (!offCtx) return [];

      const fontSize = Math.min(width, height) / 2.5; // Larger font
      offCtx.font = `900 ${fontSize}px "Microsoft YaHei", "SimHei", "Arial", sans-serif`; // Heavy weight font
      offCtx.fillStyle = '#ffffff';
      offCtx.textAlign = 'center';
      offCtx.textBaseline = 'middle';
      offCtx.fillText(text, width / 2, height / 2);

      const imageData = offCtx.getImageData(0, 0, width, height);
      const data = imageData.data;
      const points = [];
      const step = 6; // Denser sampling

      for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
          const index = (y * width + x) * 4;
          // Check Alpha > 128
          if (data[index + 3] > 128) { 
            points.push({
              x: x - width / 2, 
              y: y - height / 2
            });
          }
        }
      }
      return points;
    };

    let textPoints = getTextPoints("王敢敢");
    
    // --- Interaction state ---
    const inputState = { 
      x: 0, 
      y: 0,
      isGrabbing: true,
      isVictory: false // Changed from isThumbsUp to isVictory
    }; 
    
    const targetRotation = { x: 0, y: 0 };
    const currentRotation = { x: 0, y: 0 };
    
    let scatterLevel = 0; 
    let morphToTextLevel = 0; 

    // --- Particle System Classes & Functions (Moved Up) ---
    const getHeartPosition = (t: number, scale: number) => {
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      return { x: x * scale, y: y * scale };
    };

    class Particle {
      x: number;
      y: number;
      
      baseT: number;
      baseScale: number;
      baseZ: number;
      
      scatterX: number;
      scatterY: number;
      scatterZ: number;
      
      textX: number;
      textY: number;
      
      velocity: { x: number; y: number };
      size: number;
      color: string;
      friction: number;
      ease: number;

      constructor(textPoint?: {x: number, y: number}) {
        this.x = (Math.random() - 0.5) * width;
        this.y = (Math.random() - 0.5) * height;
        this.velocity = { x: 0, y: 0 };
        this.size = Math.random() * 2 + 0.5;
        const hue = Math.random() * 40 + 330; 
        this.color = `hsla(${hue}, 80%, 60%, ${Math.random() * 0.5 + 0.3})`;
        
        this.friction = 0.92; // Less friction for smoother movement
        this.ease = 0.18;     // High responsiveness

        this.baseT = Math.random() * Math.PI * 2;
        const scaleBase = Math.min(width, height) / 35;
        const r = Math.random();
        this.baseScale = (r > 0.5 ? 1 : Math.sqrt(r)) * scaleBase;
        this.baseZ = (Math.random() - 0.5) * 60; 
        
        this.scatterX = (Math.random() - 0.5) * width * 1.5;
        this.scatterY = (Math.random() - 0.5) * height * 1.5;
        this.scatterZ = (Math.random() - 0.5) * 500;

        // If text generation failed, default to Heart Position (flat)
        // We calculate a static heart position for the fallback text target
        const fallbackPos = getHeartPosition(this.baseT, scaleBase);

        if (textPoint) {
           this.textX = textPoint.x;
           this.textY = textPoint.y;
        } else {
           // Fallback: Just map to heart shape so it doesn't collapse to (0,0)
           this.textX = fallbackPos.x;
           this.textY = fallbackPos.y;
        }
      }

      update(pulse: number, rotX: number, rotY: number, scatter: number, textMorph: number) {
        // 1. Heart Position
        const currentScale = this.baseScale * (1 + pulse * 0.1); 
        const heartPos = getHeartPosition(this.baseT, currentScale);
        const heartZ = this.baseZ * (1 + pulse * 0.2);

        // 2. Scatter Position
        const drift = Math.sin(Date.now() * 0.002 + this.baseT) * 5;
        const sX = this.scatterX + drift;
        const sY = this.scatterY + drift;
        const sZ = this.scatterZ;

        // 3. Text Position
        const tX = this.textX;
        const tY = this.textY;
        const tZ = this.baseZ * 0.1; // Flatter text

        // Morph Logic
        let formedX = heartPos.x * (1 - textMorph) + tX * textMorph;
        let formedY = heartPos.y * (1 - textMorph) + tY * textMorph;
        let formedZ = heartZ * (1 - textMorph) + tZ * textMorph;

        // Scatter Logic
        let rawX = formedX * (1 - scatter) + sX * scatter;
        let rawY = formedY * (1 - scatter) + sY * scatter;
        let rawZ = formedZ * (1 - scatter) + sZ * scatter;

        // Rotation
        const cosY = Math.cos(rotY);
        const sinY = Math.sin(rotY);
        let x1 = rawX * cosY - rawZ * sinY;
        let z1 = rawX * sinY + rawZ * cosY;

        const cosX = Math.cos(rotX);
        const sinX = Math.sin(rotX);
        let y1 = rawY * cosX - z1 * sinX;
        
        const targetX = x1 + width / 2;
        const targetY = y1 + height / 2;

        this.velocity.x += (targetX - this.x) * this.ease;
        this.velocity.y += (targetY - this.y) * this.ease;
        this.velocity.x *= this.friction;
        this.velocity.y *= this.friction;
        this.x += this.velocity.x;
        this.y += this.velocity.y;
      }

      draw(c: CanvasRenderingContext2D) {
        c.fillStyle = this.color;
        c.beginPath();
        c.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        c.fill();
      }
    }

    const initParticles = () => {
      particles = [];
      const tpCount = textPoints.length;
      
      // If we have text points, match particle count to them (or max out)
      // If we don't (tpCount=0), use a default large number for the heart
      const targetCount = tpCount > 0 ? Math.max(tpCount, 1500) : 2000;
      
      for (let i = 0; i < targetCount; i++) {
        // Safe access
        const pText = tpCount > 0 ? textPoints[i % tpCount] : undefined;
        particles.push(new Particle(pText));
      }
    };

    // --- Event Listeners (Depends on initParticles) ---
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      textPoints = getTextPoints("王敢敢");
      initParticles();
    };
    window.addEventListener('resize', resize);
    // Initialize
    resize();
    
    const handleMouseMove = (e: MouseEvent) => {
      if (!isCameraActive) {
        inputState.x = (e.clientX / width) * 2 - 1;
        inputState.y = (e.clientY / height) * 2 - 1;
        inputState.isGrabbing = true;
      }
    };
    
    // Debug trigger
    const handleContextMenu = (e: MouseEvent) => {
       e.preventDefault();
       if (!isCameraActive) {
         inputState.isVictory = !inputState.isVictory;
       }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('contextmenu', handleContextMenu);

    // --- MediaPipe Setup ---
    let hands: any = null;
    let camera: any = null;

    const startCamera = async () => {
      if (isCameraActive && videoRef.current && window.Hands && window.Camera) {
         try {
            hands = new window.Hands({locateFile: (file: string) => {
              return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
            }});
            
            hands.setOptions({
              maxNumHands: 1,
              modelComplexity: 0, // Lite model
              minDetectionConfidence: 0.5,
              minTrackingConfidence: 0.5
            });
            
            hands.onResults((results: any) => {
               setCameraLoading(false); // Camera is working
               if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
                 const landmarks = results.multiHandLandmarks[0];
                 
                 // 1. Rotation Logic
                 const wrist = landmarks[0];
                 const middle = landmarks[9];
                 const palmX = (wrist.x + middle.x) / 2;
                 const palmY = (wrist.y + middle.y) / 2;

                 // Map palm position to rotation (-1 to 1)
                 inputState.x = ((1 - palmX) * 2 - 1); 
                 inputState.y = (palmY * 2 - 1);

                 // 2. Gesture Logic
                 const indexTip = landmarks[8];
                 const indexPip = landmarks[6];
                 const middleTip = landmarks[12];
                 const middlePip = landmarks[10];
                 const ringTip = landmarks[16];
                 const ringPip = landmarks[14];
                 const pinkyTip = landmarks[20];
                 const pinkyPip = landmarks[18];

                 // Peace Sign / Victory Logic:
                 // Index and Middle extended (Tip above PIP in image space, so Tip.y < Pip.y)
                 // Ring and Pinky folded (Tip below PIP in image space, so Tip.y > Pip.y)
                 const isIndexOpen = indexTip.y < indexPip.y;
                 const isMiddleOpen = middleTip.y < middlePip.y;
                 const isRingClosed = ringTip.y > ringPip.y;
                 const isPinkyClosed = pinkyTip.y > pinkyPip.y;
                 
                 const isVictoryGesture = isIndexOpen && isMiddleOpen && isRingClosed && isPinkyClosed;

                 // Fist Logic (All tips close to wrist)
                 const distIndex = Math.hypot(indexTip.x - wrist.x, indexTip.y - wrist.y);
                 const distPinky = Math.hypot(pinkyTip.x - wrist.x, pinkyTip.y - wrist.y);
                 const isClosed = distIndex < 0.35 && distPinky < 0.35;

                 if (isVictoryGesture) {
                    inputState.isVictory = true;
                    inputState.isGrabbing = true; // Stay formed
                 } else {
                    inputState.isVictory = false;
                    inputState.isGrabbing = isClosed;
                 }
               } else {
                 // No hands found
                 inputState.isGrabbing = true; 
                 inputState.isVictory = false;
               }
            });

            camera = new window.Camera(videoRef.current, {
              onFrame: async () => {
                if (hands) await hands.send({image: videoRef.current});
              },
              width: 640,
              height: 480
            });
            
            await camera.start();
         } catch (err) {
            console.error(err);
            setError("Could not start camera. Check permissions.");
            setCameraLoading(false);
            setIsCameraActive(false);
         }
      }
    };

    if (isCameraActive) {
      startCamera();
    }

    // --- Animation Loop ---
    let time = 0;
    const animate = () => {
      ctx.fillStyle = 'rgba(15, 5, 5, 0.25)';
      ctx.fillRect(0, 0, width, height);

      time += 0.05; 
      const pulse = Math.pow(Math.sin(time), 3) * 0.5;

      targetRotation.x = -inputState.y * 0.8; 
      targetRotation.y = inputState.x * 0.8;

      currentRotation.x += (targetRotation.x - currentRotation.x) * 0.2;
      currentRotation.y += (targetRotation.y - currentRotation.y) * 0.2;

      // Logic: Scatter if Open Hand AND Not Victory
      const targetScatter = (!inputState.isGrabbing && !inputState.isVictory) ? 1 : 0;
      scatterLevel += (targetScatter - scatterLevel) * 0.15;

      // Logic: Morph to text if Victory
      const targetMorph = inputState.isVictory ? 1 : 0;
      morphToTextLevel += (targetMorph - morphToTextLevel) * 0.15; 

      particles.forEach(p => {
        p.update(pulse, currentRotation.x, currentRotation.y, scatterLevel, morphToTextLevel);
        p.draw(ctx);
      });

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('contextmenu', handleContextMenu);
      cancelAnimationFrame(animationFrameId);
      
      // Cleanup camera
      if (camera) {
        // We don't stop camera here to allow quick toggles, but could if needed.
        // Usually good to stop tracks if component unmounts.
        if (videoRef.current && videoRef.current.srcObject) {
           (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
        }
      }
      if (hands) hands.close();
    };
  }, [isCameraActive]);

  return (
    <>
      <div className="absolute inset-0 cursor-pointer z-10 group" onClick={onClick}>
         <canvas ref={canvasRef} className="block" />
         
         <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none text-center select-none z-0">
           <p className="text-white/80 font-script text-2xl md:text-3xl animate-pulse tracking-widest opacity-0 group-hover:opacity-100 transition-opacity duration-700">
             Click to Open My Heart
           </p>
         </div>
      </div>

      {/* FIXED: Use opacity-0 instead of hidden to ensure MediaPipe can read the video stream */}
      <video ref={videoRef} className="absolute top-0 left-0 opacity-0 pointer-events-none" playsInline></video>

      {/* Controls */}
      <div className="absolute bottom-4 left-4 z-20 flex flex-col gap-2">
        {error && (
          <div className="bg-red-500/80 text-white text-xs px-3 py-1 rounded-md animate-bounce">
            {error}
          </div>
        )}
        
        <button 
          onClick={(e) => { e.stopPropagation(); toggleCamera(); }}
          disabled={!librariesReady && !isCameraActive}
          className={`flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-md transition-all border ${
            isCameraActive 
            ? 'bg-pink-600/50 border-pink-400 text-white' 
            : !librariesReady 
              ? 'bg-gray-500/20 border-gray-500/20 text-gray-400 cursor-not-allowed'
              : 'bg-white/10 border-white/20 text-white/70 hover:bg-white/20'
          }`}
        >
          {cameraLoading || (!librariesReady && !isCameraActive) ? (
            <div className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin" />
          ) : (
            <Camera size={18} />
          )}
          <span className="text-sm font-serif">
            {!librariesReady && !isCameraActive ? 'Loading AI...' : 
              isCameraActive ? 'Disable Gesture' : 'Enable Gesture'}
          </span>
        </button>
        
        {isCameraActive && !cameraLoading && !error && (
          <div className="bg-black/40 backdrop-blur text-white/80 text-xs p-3 rounded-lg max-w-[240px] border border-white/10 space-y-1 animate-fade-in">
            <div className="flex items-center gap-2 mb-1">
               <Zap size={14} className="text-yellow-400" />
               <span className="font-bold">Magic Gestures:</span>
            </div>
            <ul className="space-y-1">
              <li className="flex items-center gap-2">
                <span className="text-pink-300 w-4"><Hand size={12}/></span> 
                <span>Open Hand: Scatter</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-pink-300 w-4 text-xs">✊</span> 
                <span>Fist: Heart</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-pink-300 w-4 text-sm">✌️</span> 
                <span className="text-yellow-200 font-bold">Peace: "王敢敢"</span>
              </li>
            </ul>
          </div>
        )}
      </div>
    </>
  );
};

export default HeartCanvas;