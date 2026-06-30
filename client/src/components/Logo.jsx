import React, { useState } from 'react';

export default function Logo({ size = 'default' }) {
  const [logoSrc, setLogoSrc] = useState('/src/assets/logo.svg');
  const [imgErr, setImgErr] = useState(false);

  const sizes = {
    small: { icon: 24, text: 'text-base' },   // Sidebar
    default: { icon: 32, text: 'text-xl' },   // Navbar
    large: { icon: 40, text: 'text-2xl' },    // Landing page
  };
  const { icon, text } = sizes[size];

  const handleImgError = () => {
    if (logoSrc === '/src/assets/logo.svg') {
      setLogoSrc('/src/assets/logo.png');
    } else {
      setImgErr(true);
    }
  };

  return (
    <div className="flex items-center gap-2.5 select-none shrink-0">
      {!imgErr ? (
        <img 
          src={logoSrc} 
          alt="FlowMate Logo" 
          style={{ width: icon, height: icon }}
          className="object-contain rounded-lg"
          onError={handleImgError}
        />
      ) : (
        <div 
          className="bg-[#1f1f1f] rounded-xl flex items-center justify-center flex-shrink-0 transition-colors"
          style={{ width: icon, height: icon }}
        >
          <span className="text-white font-extrabold leading-none" style={{ fontSize: icon * 0.5 }}>
            F
          </span>
        </div>
      )}
      <span className={`font-bold text-text-primary ${text}`}>FlowMate</span>
    </div>
  );
}
