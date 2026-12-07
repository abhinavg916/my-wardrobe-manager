import type { Transition, Variants } from 'motion/react'
import { motion } from 'motion/react'
import { animatedIcon, svgProps } from './animated-icon'

const fadeInInTurn: Variants = {
  normal: { opacity: 1 },
  animate: (index: number) => ({
    opacity: [0, 1],
    transition: { delay: index * 0.1, duration: 0.3 },
  }),
}

const barGrow: Variants = {
  visible: { pathLength: 1, opacity: 1 },
  hidden: { pathLength: 0, opacity: 0 },
}

export const ChartColumnIncreasingIcon = animatedIcon('ChartColumnIncreasingIcon', {
  start: async (controls) => {
    await controls.start((index: number) => ({
      pathLength: 0,
      opacity: 0,
      transition: { delay: index * 0.1, duration: 0.3 },
    }))
    await controls.start((index: number) => ({
      pathLength: 1,
      opacity: 1,
      transition: { delay: index * 0.1, duration: 0.3 },
    }))
  },
  stop: (controls) => controls.start('visible'),
  draw: (controls, size) => (
    <svg {...svgProps(size)}>
      <motion.path
        animate={controls}
        custom={1}
        d="M13 17V9"
        initial="visible"
        variants={barGrow}
      />
      <motion.path
        animate={controls}
        custom={2}
        d="M18 17V5"
        initial="visible"
        variants={barGrow}
      />
      <path d="M3 3v16a2 2 0 0 0 2 2h16" />
      <motion.path
        animate={controls}
        custom={0}
        d="M8 17v-3"
        initial="visible"
        variants={barGrow}
      />
    </svg>
  ),
})

const rainFalls: Variants = { animate: { transition: { staggerChildren: 0.2 } } }

const rainDrop: Variants = {
  normal: { opacity: 1 },
  animate: {
    opacity: [1, 0.2, 1],
    transition: { duration: 1, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' },
  },
}

export const CloudRainIcon = animatedIcon('CloudRainIcon', {
  draw: (controls, size) => (
    <svg {...svgProps(size)}>
      <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
      <motion.g animate={controls} initial="normal" variants={rainFalls}>
        <motion.path d="M16 14v6" variants={rainDrop} />
        <motion.path d="M8 14v6" variants={rainDrop} />
        <motion.path d="M12 16v6" variants={rainDrop} />
      </motion.g>
    </svg>
  ),
})

const cloudDrift: Variants = {
  normal: { x: 0, y: 0 },
  animate: {
    x: [-1, 1, -1, 1, 0],
    y: [-1, 1, -1, 1, 0],
    transition: { duration: 1, ease: 'easeInOut' },
  },
}

const CLOUD_SUN_RAYS = [
  'M12 2v2',
  'm4.93 4.93 1.41 1.41',
  'M20 12h2',
  'm19.07 4.93-1.41 1.41',
  'M15.947 12.65a4 4 0 0 0-5.925-4.128',
]

export const CloudSunIcon = animatedIcon('CloudSunIcon', {
  draw: (controls, size) => (
    <svg {...svgProps(size)} style={{ overflow: 'visible' }}>
      <motion.g animate={controls} initial="normal" variants={cloudDrift}>
        <path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z" />
      </motion.g>
      {CLOUD_SUN_RAYS.map((d, index) => (
        <motion.path
          key={d}
          animate={controls}
          custom={index + 1}
          d={d}
          initial="normal"
          variants={fadeInInTurn}
        />
      ))}
    </svg>
  ),
})

export const HeartIcon = animatedIcon('HeartIcon', {
  draw: (controls, size) => (
    <motion.svg
      {...svgProps(size)}
      animate={controls}
      transition={{ duration: 0.45, repeat: 2 }}
      variants={{ normal: { scale: 1 }, animate: { scale: [1, 1.08, 1] } }}
    >
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </motion.svg>
  ),
})

const tileSwap = (x: number, y: number): Variants => ({
  normal: { translateX: 0, translateY: 0 },
  animate: {
    translateX: [0, x, x, 0],
    translateY: [0, y, y, 0],
    transition: { duration: 0.8, ease: 'easeInOut', times: [0, 0.4, 0.6, 1] },
  },
})

const GRID_TILES = [
  { x: 3, y: 3, variants: tileSwap(11, 0) },
  { x: 14, y: 3, variants: tileSwap(0, 11) },
  { x: 14, y: 14, variants: tileSwap(-11, 0) },
  { x: 3, y: 14, variants: tileSwap(0, -11) },
]

export const LayoutGridIcon = animatedIcon('LayoutGridIcon', {
  draw: (controls, size) => (
    <svg {...svgProps(size)}>
      {GRID_TILES.map((tile) => (
        <motion.rect
          key={`${tile.x}-${tile.y}`}
          animate={controls}
          initial="normal"
          variants={tile.variants}
          x={tile.x}
          y={tile.y}
          width="7"
          height="7"
          rx="1"
        />
      ))}
    </svg>
  ),
})

const pinHop: Variants = {
  normal: { y: 0 },
  animate: { y: [0, -5, -3], transition: { duration: 0.5, times: [0, 0.6, 1] } },
}

const pinDot: Variants = {
  normal: { opacity: 1 },
  animate: {
    opacity: [0, 1],
    pathLength: [0, 1],
    pathOffset: [0.5, 0],
    transition: { delay: 0.3, duration: 0.5, opacity: { duration: 0.1, delay: 0.3 } },
  },
}

export const MapPinIcon = animatedIcon('MapPinIcon', {
  draw: (controls, size) => (
    <motion.svg {...svgProps(size)} animate={controls} initial="normal" variants={pinHop}>
      <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
      <motion.circle animate={controls} cx="12" cy="10" r="3" initial="normal" variants={pinDot} />
    </motion.svg>
  ),
})

export const PlusIcon = animatedIcon('PlusIcon', {
  draw: (controls, size) => (
    <motion.svg
      {...svgProps(size)}
      animate={controls}
      transition={{ type: 'spring', stiffness: 100, damping: 15 }}
      variants={{ normal: { rotate: 0 }, animate: { rotate: 180 } }}
    >
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </motion.svg>
  ),
})

export const SearchIcon = animatedIcon('SearchIcon', {
  draw: (controls, size) => (
    <motion.svg
      {...svgProps(size)}
      animate={controls}
      transition={{ duration: 1, bounce: 0.3 }}
      variants={{
        normal: { x: 0, y: 0 },
        animate: { x: [0, 0, -3, 0], y: [0, -4, 0, 0] },
      }}
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </motion.svg>
  ),
})

const sliderSpring: Transition = { type: 'spring', stiffness: 100, damping: 12, mass: 0.4 }

const SLIDER_LINES = [
  { x1: 21, x2: 14, y1: 4, y2: 4, normal: { x2: 14 }, animate: { x2: 10 } },
  { x1: 10, x2: 3, y1: 4, y2: 4, normal: { x1: 10 }, animate: { x1: 5 } },
  { x1: 21, x2: 12, y1: 12, y2: 12, normal: { x2: 12 }, animate: { x2: 18 } },
  { x1: 8, x2: 3, y1: 12, y2: 12, normal: { x1: 8 }, animate: { x1: 13 } },
  { x1: 3, x2: 12, y1: 20, y2: 20, normal: { x2: 12 }, animate: { x2: 4 } },
  { x1: 16, x2: 21, y1: 20, y2: 20, normal: { x1: 16 }, animate: { x1: 8 } },
  { x1: 14, x2: 14, y1: 2, y2: 6, normal: { x1: 14, x2: 14 }, animate: { x1: 9, x2: 9 } },
  { x1: 8, x2: 8, y1: 10, y2: 14, normal: { x1: 8, x2: 8 }, animate: { x1: 14, x2: 14 } },
  { x1: 16, x2: 16, y1: 18, y2: 22, normal: { x1: 16, x2: 16 }, animate: { x1: 8, x2: 8 } },
]

export const SlidersHorizontalIcon = animatedIcon('SlidersHorizontalIcon', {
  draw: (controls, size) => (
    <svg {...svgProps(size)}>
      {SLIDER_LINES.map(({ normal, animate, ...line }, index) => (
        <motion.line
          key={`${line.x1}-${line.y1}`}
          {...line}
          animate={controls}
          initial={index === 0 ? false : undefined}
          transition={sliderSpring}
          variants={{ normal, animate }}
        />
      ))}
    </svg>
  ),
})

const SNOWFLAKE_PATHS = [
  'm10 20-1.25-2.5L6 18',
  'M10 4 8.75 6.5 6 6',
  'm14 20 1.25-2.5L18 18',
  'm14 4 1.25 2.5L18 6',
  'm17 21-3-6h-4',
  'm17 3-3 6 1.5 3',
  'M2 12h6.5L10 9',
  'm20 10-1.5 2 1.5 2',
  'M22 12h-6.5L14 15',
  'm4 10 1.5 2L4 14',
  'm7 21 3-6-1.5-3',
  'm7 3 3 6h4',
]

export const SnowflakeIcon = animatedIcon('SnowflakeIcon', {
  draw: (controls, size) => (
    <motion.svg
      {...svgProps(size)}
      animate={controls}
      style={{ transformOrigin: 'center' }}
      variants={{
        normal: { rotate: 0 },
        animate: {
          rotate: [0, -5, 5, -5, 5, 0],
          transition: { duration: 0.4, times: [0, 0.2, 0.4, 0.6, 0.8, 1] },
        },
      }}
    >
      {SNOWFLAKE_PATHS.map((d) => (
        <path key={d} d={d} />
      ))}
    </motion.svg>
  ),
})

const sparkleFill: Variants = {
  normal: { y: 0, fill: 'none' },
  animate: { y: [0, -1, 0, 0], fill: 'currentColor', transition: { duration: 1, bounce: 0.3 } },
}

const starBlink: Variants = {
  normal: { opacity: 1, x: 0, y: 0 },
  animate: { opacity: [0, 1, 0, 0, 0, 0, 1], transition: { delay: 1 } },
}

export const SparklesIcon = animatedIcon('SparklesIcon', {
  draw: (controls, size) => (
    <svg {...svgProps(size)}>
      <motion.path
        animate={controls}
        d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"
        variants={sparkleFill}
      />
      {['M20 3v4', 'M22 5h-4', 'M4 17v2', 'M5 18H3'].map((d) => (
        <motion.path key={d} animate={controls} d={d} variants={starBlink} />
      ))}
    </svg>
  ),
})

export const SquarePenIcon = animatedIcon('SquarePenIcon', {
  draw: (controls, size) => (
    <svg {...svgProps(size)} style={{ overflow: 'visible' }}>
      <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <motion.path
        animate={controls}
        d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z"
        variants={{
          normal: { rotate: 0, x: 0, y: 0 },
          animate: { rotate: [-0.5, 0.5, -0.5], x: [0, -1, 1.5, 0], y: [0, 1.5, -1, 0] },
        }}
      />
    </svg>
  ),
})

const stampPress: Variants = {
  normal: { translateY: 0, transition: { duration: 0.4, ease: [0.34, 1.56, 0.64, 1] } },
  animate: {
    translateY: [0, 4, 4, -1, 0],
    transition: { duration: 0.8, ease: 'easeInOut', times: [0, 0.35, 0.65, 0.82, 1] },
  },
}

const stampInk: Variants = {
  normal: { opacity: 1, scaleX: 1, transition: { duration: 0.4 } },
  animate: {
    opacity: [1, 0.4, 1.4, 1],
    scaleX: [1, 0.85, 0.85, 1],
    transition: { duration: 0.8, ease: 'easeInOut', times: [0, 0.35, 0.65, 1] },
  },
}

export const StampIcon = animatedIcon('StampIcon', {
  draw: (controls, size) => (
    <svg {...svgProps(size)}>
      <motion.path
        animate={controls}
        d="M14 13V8.5C14 7 15 7 15 5a3 3 0 0 0-6 0c0 2 1 2 1 3.5V13"
        initial="normal"
        variants={stampPress}
      />
      <motion.path
        animate={controls}
        d="M20 15.5a2.5 2.5 0 0 0-2.5-2.5h-11A2.5 2.5 0 0 0 4 15.5V17a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1z"
        initial="normal"
        variants={stampPress}
      />
      <motion.path
        animate={controls}
        d="M5 22h14"
        initial="normal"
        style={{ transformOrigin: '12px 22px' }}
        variants={stampInk}
      />
    </svg>
  ),
})

const SUN_RAYS = [
  'M12 2v2',
  'm19.07 4.93-1.41 1.41',
  'M20 12h2',
  'm17.66 17.66 1.41 1.41',
  'M12 20v2',
  'm6.34 17.66-1.41 1.41',
  'M2 12h2',
  'm4.93 4.93 1.41 1.41',
]

export const SunIcon = animatedIcon('SunIcon', {
  draw: (controls, size) => (
    <svg {...svgProps(size)}>
      <circle cx="12" cy="12" r="4" />
      {SUN_RAYS.map((d, index) => (
        <motion.path key={d} animate={controls} custom={index + 1} d={d} variants={fadeInInTurn} />
      ))}
    </svg>
  ),
})

const undoEase: Transition = { duration: 0.6, ease: [0.25, 0.1, 0.25, 1] }

export const UndoIcon = animatedIcon('UndoIcon', {
  draw: (controls, size) => (
    <svg {...svgProps(size)}>
      <motion.path
        animate={controls}
        d="M3 7v6h6"
        transition={undoEase}
        variants={{
          normal: { translateX: 0, translateY: 0, rotate: 0 },
          animate: { translateX: [0, 2.1, 0], translateY: [0, -1.4, 0], rotate: [0, 12, 0] },
        }}
      />
      <motion.path
        animate={controls}
        d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"
        transition={undoEase}
        variants={{ normal: { pathLength: 1 }, animate: { pathLength: [1, 0.8, 1] } }}
      />
    </svg>
  ),
})

export const UserIcon = animatedIcon('UserIcon', {
  draw: (controls, size) => (
    <svg {...svgProps(size)}>
      <motion.circle
        animate={controls}
        cx="12"
        cy="8"
        r="5"
        variants={{
          normal: { pathLength: 1, pathOffset: 0, scale: 1 },
          animate: { pathLength: [0, 1], pathOffset: [1, 0], scale: [0.5, 1] },
        }}
      />
      <motion.path
        animate={controls}
        d="M20 21a8 8 0 0 0-16 0"
        transition={{ delay: 0.2, duration: 0.4 }}
        variants={{
          normal: { pathLength: 1, opacity: 1, pathOffset: 0 },
          animate: { pathLength: [0, 1], opacity: [0, 1], pathOffset: [1, 0] },
        }}
      />
    </svg>
  ),
})

export const WashingMachineIcon = animatedIcon('WashingMachineIcon', {
  draw: (controls, size) => (
    <svg {...svgProps(size)}>
      <motion.g
        animate={controls}
        variants={{
          normal: { x: 0 },
          animate: {
            x: [0, 0.5, -0.5, 0.3, -0.3, 0],
            transition: { duration: 0.8, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' },
          },
        }}
      >
        <path d="M3 6h3" />
        <path d="M17 6h.01" />
        <rect height="20" rx="2" width="18" x="3" y="2" />
      </motion.g>
      <motion.g
        animate={controls}
        variants={{
          normal: { rotate: 0, y: 0, transition: { duration: 0.5, ease: 'linear' } },
          animate: {
            rotate: 360,
            y: [0, -0.3, 0, 0.3, 0],
            transition: {
              rotate: { duration: 1, repeat: Number.POSITIVE_INFINITY, ease: 'linear' },
              y: { duration: 0.3, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' },
            },
          },
        }}
      >
        <circle cx="12" cy="13" r="5" />
        <path d="M12 18a2.5 2.5 0 0 0 0-5 2.5 2.5 0 0 1 0-5" />
      </motion.g>
    </svg>
  ),
})
