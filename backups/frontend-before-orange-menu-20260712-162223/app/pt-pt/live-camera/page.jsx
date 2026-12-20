'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

const controls = ['Avatar', 'Background', 'Voice', 'Lighting'];

export default function LiveCameraPage() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('Camera preview is ready to start.');

  async function startCamera() {
    if (!navigator?.mediaDevices?.getUserMedia) {
      setStatus('unavailable');
      setMessage('Your browser does not expose camera access. You can still configure an avatar scene.');
      return;
    }
    try {
      setStatus('requesting');
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setStatus('live');
      setMessage('Camera is live locally. No video is uploaded from this preview.');
    } catch {
      setStatus('denied');
      setMessage('Camera access was denied or unavailable. Use the avatar fallback preview below.');
    }
  }

  useEffect(() => () => { streamRef.current?.getTracks?.().forEach((track) => track.stop()); }, []);

  return (
    <main className="liveCameraExperience">
      <section className="liveCameraTopbar">
        <Link href="/" className="liveCameraBrand"><span>P</span><strong>PopiPlug AI</strong></Link>
        <nav aria-label="Live camera navigation"><Link href="/pt-pt/apps/avatar-video/edit">Avatar Studio</Link><Link href="/pt-pt/pricing">Plans</Link><Link href="/login">Sign in</Link></nav>
      </section>

      <section className="liveCameraHero">
        <div className="liveCameraCopy">
          <span>POPIPLUG LIVE CAMERA</span>
          <h1>Live avatar camera for meetings, streams and creator workflows.</h1>
          <p>Preview your camera, configure an AI avatar scene and prepare a virtual presence without inheriting the application sidebar.</p>
          <div className="liveCameraActions"><button type="button" onClick={startCamera}>{status === 'live' ? 'Restart camera' : 'Start camera preview'}</button><Link href="/pt-pt/apps/streaming-avatar/edit">Open avatar editor</Link></div>
        </div>

        <div className="liveCameraStage" data-status={status}>
          <div className="liveCameraVideoFrame">
            <video ref={videoRef} autoPlay playsInline muted aria-label="Local camera preview" />
            {status !== 'live' ? <div className="liveCameraFallback"><span>AI</span><strong>Avatar fallback preview</strong><p>{message}</p></div> : null}
          </div>
          <div className="liveCameraStatus"><span className={`statusDot ${status}`} /> <strong>{status === 'live' ? 'Camera live' : 'Preview mode'}</strong><p>{message}</p></div>
        </div>
      </section>

      <section className="liveCameraControls" aria-label="Live camera controls">
        {controls.map((control) => <article key={control}><span>{control.slice(0, 1)}</span><strong>{control}</strong><p>Configure {control.toLowerCase()} settings for your live avatar scene.</p></article>)}
      </section>
    </main>
  );
}
