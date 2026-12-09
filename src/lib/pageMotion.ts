import { useReducedMotion } from 'framer-motion';

export function usePageMotion() {
  const reduceMotion = useReducedMotion();
  const disabled = reduceMotion === true;

  return {
    disabled,
    page: {
      initial: disabled ? false : { opacity: 0, y: 10 },
      animate: { opacity: 1, y: 0 },
      exit: disabled ? undefined : { opacity: 0, y: 10 },
      transition: disabled ? { duration: 0 } : { duration: 0.2 },
    },
    listItem: {
      hidden: disabled ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 },
      visible: { opacity: 1, y: 0 },
      exit: disabled ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 },
      transition: disabled ? { duration: 0 } : { duration: 0.2 },
      layout: disabled ? false : ('position' as const),
    },
    strike: {
      initial: disabled ? false : { opacity: 0, scaleX: 0 },
      transition: disabled ? { duration: 0 } : { duration: 0.2 },
    },
    drawerPanel: {
      initial: disabled ? false : { x: '-100%' },
      animate: { x: 0 },
      exit: disabled ? undefined : { x: '-100%' },
      transition: disabled ? { duration: 0 } : { duration: 0.2 },
    },
    drawerBackdrop: {
      initial: disabled ? false : { opacity: 0 },
      animate: { opacity: 1 },
      exit: disabled ? undefined : { opacity: 0 },
      transition: disabled ? { duration: 0 } : { duration: 0.2 },
    },
  };
}
