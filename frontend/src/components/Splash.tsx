'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMantineColorScheme } from '@mantine/core';
import Logo from './Logo';

export default function Splash() {
  const [show, setShow] = useState(true);
  const { colorScheme } = useMantineColorScheme();
  const isDark = colorScheme === 'dark';

  useEffect(() => {
    const timer = setTimeout(() => setShow(false), 700);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: isDark ? '#121413' : '#f5f5f2',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          >
            <Logo size={56} />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2, ease: 'easeOut' }}
            style={{
              marginTop: 16,
              fontSize: '1.35rem',
              fontWeight: 600,
              color: isDark ? '#e8eae8' : '#1f2321',
            }}
          >
            Auto Sheet
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            style={{ color: isDark ? '#9a9f9b' : '#6b6f69', marginTop: 4, fontSize: 14 }}
          >
            Đang tải…
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
