import {
  createRootRoute,
  Outlet,
  useRouterState,
} from '@tanstack/react-router';

import {
  useEffect,
  useState,
} from 'react';

import { Toaster } from '@project/components/ui/sonner';

export const Route = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  return (
    <>
      <NavigationProgress />
      <Outlet />
      <Toaster />
    </>
  );
}

const PHASE_CLASSES = {
  idle: 'scale-x-0 opacity-0 [transition:none]',
  running:
    'scale-x-90 opacity-100 [transition:transform_8s_cubic-bezier(0.1,0.7,0.3,1),opacity_150ms]',
  done:
    'scale-x-100 opacity-0 [transition:transform_200ms_ease-out,opacity_300ms_ease-out_200ms]',
} as const;

function NavigationProgress() {
  const navigating = useRouterState({
    select: state => state.status === 'pending',
  });

  const [phase, setPhase] =
    useState<keyof typeof PHASE_CLASSES>('idle');

  useEffect(() => {
    if (navigating) {
      setPhase(current =>
        current === 'done' ? 'idle' : current
      );

      const show = setTimeout(
        () => setPhase('running'),
        150
      );
      return () => clearTimeout(show);
    }

    setPhase(current =>
      current === 'running' ? 'done' : 'idle'
    );

    const hide = setTimeout(
      () => setPhase('idle'),
      500
    );

    return () => clearTimeout(hide);
  }, [navigating]);

  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-primary motion-reduce:[transition:none] ${PHASE_CLASSES[phase]}`}
    />
  );
}
