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
    const timer = setTimeout(() => setShow(false), 1500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, y: -20, filter: 'blur(10px)' }}
          transition={{ duration: 0.6, ease: 'easeInOut' }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: isDark
              ? 'radial-gradient(circle at 50% 40%, #14332a 0%, #08110e 65%)'
              : 'radial-gradient(circle at 50% 40%, #ecfdf5 0%, #fef2f2 100%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          >
            <Logo size={88} />
          </motion.div>

          <motion.h1
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2, ease: 'easeOut' }}
            style={{
              marginTop: 18,
              fontSize: '2.1rem',
              fontWeight: 800,
              background: 'linear-gradient(90deg, #ef4444, #facc15, #10b981)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Auto Sheet 🎄
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            style={{ color: isDark ? '#a7f3d0' : '#991b1b', marginTop: 8, fontWeight: 500 }}
          >
            ❄️ Giáng Sinh An Lành • Đang khởi động hệ thống...
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
