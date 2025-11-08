import React, { useEffect, useRef } from 'react';
import './chat.css';

export default function CallModal({ call, onAccept, onEnd }) {
  const localRef = useRef(null);
  const remoteRef = useRef(null);

  useEffect(() => {
    if (!call) return;
    if (localRef.current && call.localStream) {
      localRef.current.srcObject = call.localStream;
    }
    if (remoteRef.current && call.remoteStream) {
      remoteRef.current.srcObject = call.remoteStream;
    }
  }, [call]);

  if (!call) return null;

  return (
    <div className="call-overlay">
      <div className="call-card">
        <div className="call-videos">
          <video ref={remoteRef} autoPlay playsInline className="call-remote" />
          <video ref={localRef} autoPlay playsInline muted className="call-local" />
        </div>
        <div className="call-controls">
          {call.incoming && !call.localStream && (
            <button className="call-accept" onClick={() => onAccept({ chatId: call.chatId, type: call.type })}>
              <i className="fas fa-phone" /> Accept
            </button>
          )}
          <button className="call-end" onClick={onEnd}>
            <i className="fas fa-phone-slash" /> End
          </button>
        </div>
      </div>
    </div>
  );
}


