import './tailwind.css';
import './globals.css';
import './ui-controls.css';
import './route-fallbacks.css';
import './home-creator.css';
import './app-shell.css';
import './global-shell.css';
import './service-landing.css';
import './service-prompt.css';
import 'swiper/css';
import GlobalShell from '../components/GlobalShell';

export const metadata = {
  title: 'POPIPLUG AI | Global AI Platform',
  description: 'Plataforma global de IA para video, imagem, avatares, marketplace, developers e workflows empresariais.'
};

export const viewport = {
  width: 'device-width',
  initialScale: 1
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" data-theme="dark">
      <body><GlobalShell>{children}</GlobalShell></body>
    </html>
  );
}
