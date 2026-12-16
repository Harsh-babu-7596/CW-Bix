import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

/** Rises into place once when scrolled to. Server HTML stays visible, so text never waits for JavaScript. */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div className={className} initial={false} whileInView={{ y: [22, 0] }} viewport={{ once: true, margin: '0px 0px -8% 0px' }}
      transition={{ duration: 0.55, delay, ease: [0.2, 0.7, 0.2, 1] }}>
      {children}
    </motion.div>
  );
}
