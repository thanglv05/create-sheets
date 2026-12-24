import './globals.css';
import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import { ColorSchemeScript, MantineProvider, createTheme, type MantineColorsTuple } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import { Be_Vietnam_Pro } from 'next/font/google';
import type { Metadata } from 'next';

const sans = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  display: 'swap',
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'Auto Sheet',
  description: 'Công cụ tự động tạo và cập nhật Google Sheets',
};

// Màu nhấn duy nhất: xanh thông, gần với màu Google Sheets nhưng trầm hơn.
const pine: MantineColorsTuple = [
  '#edf6f0',
  '#dcebe1',
  '#b6d6c1',
  '#8dc09f',
  '#6aad82',
  '#54a070',
  '#469a66',
  '#368555',
  '#2b764a',
  '#1b663d',
];

const fontStack = `${sans.style.fontFamily}, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`;

const theme = createTheme({
  fontFamily: fontStack,
  colors: { pine },
  primaryColor: 'pine',
  primaryShade: { light: 7, dark: 6 },
  defaultRadius: 'sm',
  radius: {
    xs: '3px',
    sm: '5px',
    md: '6px',
    lg: '8px',
    xl: '10px',
  },
  shadows: {
    xs: 'none',
    sm: '0 1px 2px rgba(0, 0, 0, 0.06)',
    md: '0 4px 12px rgba(0, 0, 0, 0.08)',
    lg: '0 8px 24px rgba(0, 0, 0, 0.10)',
    xl: '0 12px 32px rgba(0, 0, 0, 0.12)',
  },
  headings: {
    fontFamily: fontStack,
    fontWeight: '600',
    sizes: {
      h1: { fontSize: '1.5rem', lineHeight: '1.3' },
      h2: { fontSize: '1.25rem', lineHeight: '1.35' },
      h3: { fontSize: '1.05rem', lineHeight: '1.4' },
      h4: { fontSize: '0.95rem', lineHeight: '1.4' },
      h5: { fontSize: '0.875rem', lineHeight: '1.45' },
      h6: { fontSize: '0.8rem', lineHeight: '1.45' },
    },
  },
  fontSizes: {
    xs: '0.75rem',
    sm: '0.875rem',
    md: '0.9375rem',
    lg: '1.0625rem',
    xl: '1.25rem',
  },
  components: {
    Text: {
      defaultProps: { size: 'sm' },
    },
    Paper: {
      defaultProps: { withBorder: true, shadow: 'none' },
    },
    Button: {
      defaultProps: { fw: 500 },
    },
    Badge: {
      defaultProps: { radius: 'sm', tt: 'none', fw: 500 },
    },
    Tooltip: {
      defaultProps: { withArrow: true, openDelay: 300 },
    },
  },
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning className={sans.className}>
      <head>
        <ColorSchemeScript defaultColorScheme="light" />
      </head>
      <body>
        <MantineProvider defaultColorScheme="light" theme={theme}>
          <Notifications position="bottom-right" zIndex={1000} />
          {children}
        </MantineProvider>
      </body>
    </html>
  );
}
