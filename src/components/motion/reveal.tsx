"use client";

import { m, type Variants } from "motion/react";

const EASE = [0.22, 1, 0.36, 1] as const;
/** Start a little before the element is fully in view, and only animate once. */
const VIEWPORT = { once: true, margin: "0px 0px -10% 0px" } as const;

const group: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } },
};

type Tag = "div" | "li" | "ul" | "ol" | "section";

type Props = {
  children: React.ReactNode;
  className?: string;
  as?: Tag;
  /** Names the element, e.g. a section from its heading or a plan card. */
  "aria-labelledby"?: string;
  "aria-label"?: string;
};

const tags = { div: m.div, li: m.li, ul: m.ul, ol: m.ol, section: m.section };

/**
 * Fades its children in and lifts them about 16px the first time they enter
 * the viewport. Only opacity and transform change, so nothing shifts layout.
 */
export function Reveal({ children, as = "div", ...rest }: Props) {
  const Component = tags[as];
  return (
    <Component
      {...rest}
      data-reveal=""
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT}
      variants={item}
    >
      {children}
    </Component>
  );
}

/** Reveals its RevealItem children one after another, about 60ms apart. */
export function RevealGroup({ children, as = "div", ...rest }: Props) {
  const Component = tags[as];
  return (
    <Component
      {...rest}
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT}
      variants={group}
    >
      {children}
    </Component>
  );
}

/** One staggered item inside a RevealGroup. */
export function RevealItem({ children, as = "div", ...rest }: Props) {
  const Component = tags[as];
  return (
    <Component {...rest} data-reveal="" variants={item}>
      {children}
    </Component>
  );
}
