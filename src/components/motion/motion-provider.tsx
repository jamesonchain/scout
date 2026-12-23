"use client";

import { LazyMotion, MotionConfig, useReducedMotion } from "motion/react";

const loadFeatures = () => import("./features").then((mod) => mod.default);

/**
 * Motion for the marketing site. Features load after the page is
 * interactive, and `strict` keeps every component on the lightweight `m`.
 * With reduced motion requested, every transition is instant.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user" transition={reduce ? { duration: 0 } : undefined}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
