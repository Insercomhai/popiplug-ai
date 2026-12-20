import './globals.css';
import './ui-controls.css';
import './route-fallbacks.css';
import './home-creator.css';
import './app-shell.css';
import 'swiper/css';

export const metadata = {
  title: 'POPIPLUG AI | Studio de Video IA',
  description: 'Plataforma de IA para avatar video, face swap, traducao, dublagem e criativos de marketing.'
};

export const viewport = {
  width: 'device-width',
  initialScale: 1
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
