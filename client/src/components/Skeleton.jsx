import React from 'react';

export default function Skeleton({ width = '100%', height = '20px', borderRadius = '6px', className = '' }) {
  return (
    <div 
      className={`shimmer ${className}`}
      style={{
        width,
        height,
        borderRadius
      }}
    />
  );
}
