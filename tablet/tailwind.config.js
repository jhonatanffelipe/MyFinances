import desktop from '../desktop/tailwind.config.js';

/** Mesmo tema do desktop; só muda onde o Tailwind procura as classes. @type {import('tailwindcss').Config} */
export default {
  presets: [desktop],
  content: ['./index.html', './src/**/*.{ts,tsx}', '../desktop/src/**/*.{ts,tsx}'],
};
