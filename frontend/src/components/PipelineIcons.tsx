"use client";

import React from "react";

export function IconIngestion() {
  return (
    <svg width="56" height="44" viewBox="0 0 56 44" fill="none" stroke="#141413" strokeWidth="1.2">
      <path d="M8 28 C14 6, 26 6, 30 28 C34 40, 42 40, 48 22" />
      {[8, 16, 24, 32, 40, 48].map((cx, i) => (
        <circle key={i} cx={cx} cy={28} r="2.8" fill="#ffffff" />
      ))}
    </svg>
  );
}

export function IconFeatures() {
  return (
    <svg width="56" height="44" viewBox="0 0 56 44" fill="none" stroke="#141413" strokeWidth="1.2">
      <circle cx="28" cy="15" r="9.5" />
      <circle cx="22" cy="26" r="9.5" />
      <circle cx="34" cy="26" r="9.5" />
    </svg>
  );
}

export function IconSentiment() {
  return (
    <svg width="56" height="44" viewBox="0 0 56 44" fill="none" stroke="#141413" strokeWidth="1.2">
      <path d="M12 10 H42 V36 L34 36 V20 L18 36 L12 30 L28 14 H12 Z" />
      <path d="M18 36 L24 36 L42 18" strokeOpacity="0.45" />
    </svg>
  );
}

export function IconTopics() {
  return (
    <svg width="56" height="44" viewBox="0 0 56 44" fill="none" stroke="#141413" strokeWidth="1.2">
      <line x1="12" y1="26" x2="21" y2="14" />
      <line x1="21" y1="14" x2="28" y2="25" />
      <line x1="28" y1="25" x2="39" y2="16" />
      <line x1="28" y1="25" x2="40" y2="33" />
      <circle cx="12" cy="26" r="3.5" fill="#ffffff" />
      <circle cx="21" cy="14" r="3.5" fill="#ffffff" />
      <circle cx="28" cy="25" r="3.5" fill="#ffffff" />
      <circle cx="39" cy="16" r="3.5" fill="#ffffff" />
      <circle cx="40" cy="33" r="3.5" fill="#ffffff" />
    </svg>
  );
}
