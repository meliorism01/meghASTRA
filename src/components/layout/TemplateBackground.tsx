import React from 'react';

/**
 * Clean Ice-Slate Architectural Background Canvas (`#F6F9FC` -> `#FFFFFF`)
 * matching Screenshots 1, 3, 4, and lower Screenshot 5, while allowing the
 * Midnight-to-Cobalt `SoundField` Hero banners to take center stage at the top!
 */
export function TemplateBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none fixed inset-0 -z-10 overflow-hidden bg-[#F6F9FC]"
    >
      <div
        className="absolute inset-x-0 top-0 h-[520px] opacity-80"
        style={{
          background:
            'radial-gradient(65% 85% at 50% 0%, rgba(216, 244, 255, 0.65) 0%, rgba(234, 244, 255, 0.35) 48%, rgba(246, 249, 252, 0) 100%)',
        }}
      />
    </div>
  );
}
