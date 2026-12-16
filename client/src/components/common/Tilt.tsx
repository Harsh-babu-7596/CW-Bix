import type { ReactNode } from 'react';
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';

/** Leans towards the mouse. Touch and reduced-motion visitors get a still card. */
export function Tilt({ children, className }: { children: ReactNode; className?: string }) {
  const still = useReducedMotion();
  const rx = useSpring(useMotionValue(0), { stiffness: 160, damping: 18 });
  const ry = useSpring(useMotionValue(0), { stiffness: 160, damping: 18 });
  const transform = useMotionTemplate`perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
  return (
    <motion.div className={className} style={{ transform }}
      onPointerMove={(e) => {
        if (still || e.pointerType !== 'mouse') return;
        const b = e.currentTarget.getBoundingClientRect();
        ry.set(((e.clientX - b.left) / b.width - 0.5) * 7);
        rx.set(-((e.clientY - b.top) / b.height - 0.5) * 7);
      }}
      onPointerLeave={() => { rx.set(0); ry.set(0); }}>
      {children}
    </motion.div>
  );
}
