import './globals.css';
import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import { ColorSchemeScript, MantineProvider, createTheme } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import { Inter } from 'next/font/google';
import type { Metadata } from 'next';

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  display: 'swap',
  weight: ['400', '500', '600', '700', '800'],
});

export const metadata: Metadata = {
  title: 'Auto Sheet Automation 🎄',
  description: 'Auto Sheet Google Sheets Automation System — Christmas Edition',
};

const theme = createTheme({
  fontFamily: `${inter.style.fontFamily}, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`,
  primaryColor: 'red',
  defaultRadius: 'md',
  headings: {
    fontFamily: `${inter.style.fontFamily}, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`,
    sizes: {
      h1: { fontSize: '1.75rem', lineHeight: '1.25', fontWeight: '800' },
      h2: { fontSize: '1.35rem', lineHeight: '1.3', fontWeight: '800' },
      h3: { fontSize: '1.1rem', lineHeight: '1.35', fontWeight: '700' },
      h4: { fontSize: '0.95rem', lineHeight: '1.4', fontWeight: '700' },
      h5: { fontSize: '0.85rem', lineHeight: '1.45', fontWeight: '600' },
      h6: { fontSize: '0.75rem', lineHeight: '1.45', fontWeight: '600' },
    },
  },
  fontSizes: {
    xs: '0.75rem',     // 12px
    sm: '0.875rem',    // 14px
    md: '0.9375rem',   // 15px
    lg: '1.0625rem',   // 17px
    xl: '1.25rem',     // 20px
  },
  components: {
    Title: {
      defaultProps: {
        style: {
          letterSpacing: '-0.02em',
        },
      },
    },
    Text: {
      defaultProps: {
        size: 'sm',
      },
    },
    Button: {
      defaultProps: {
        style: {
          letterSpacing: '-0.01em',
        },
      },
    },
  },
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning className={inter.className}>
      <head>
        <ColorSchemeScript defaultColorScheme="dark" />
      </head>
      <body>
        <MantineProvider defaultColorScheme="dark" theme={theme}>
          <Notifications position="bottom-right" zIndex={1000} />
          {children}
        </MantineProvider>
      </body>
    </html>
  );
}
