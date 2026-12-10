const color = name => `rgb(var(--${name}) / <alpha-value>)`;
const scale = (name, shades) => Object.fromEntries(shades.map(shade => [shade, color(`${name}-${shade}`)]));

/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        './pages/**/*.{js,ts,jsx,tsx}',
        './components/**/*.{js,ts,jsx,tsx}',
    ],
    theme: {
        extend: {
            colors: {
                canvas: color('canvas'),
                surface: color('surface'),
                action: { DEFAULT: color('action'), hover: color('action-hover') },
                slate: scale('slate', [50, 100, 200, 400, 500, 600, 700, 800, 900]),
                amber: scale('amber', [100, 700]),
                blue: scale('blue', [100, 700]),
                emerald: scale('emerald', [100, 700]),
                red: scale('red', [50, 100, 200, 600, 700]),
                rose: scale('rose', [100, 800]),
                brand: {
                    ...scale('brand', [50, 100, 200, 600, 700]),
                    400: '#22d3ee',
                    500: '#0ea5a4',
                },
            },
        },
    },
    plugins: [],
}
