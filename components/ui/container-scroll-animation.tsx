"use client"

import type React from "react"
import { useRef, useState, useEffect } from "react"
import { useScroll, useTransform, motion, type MotionValue } from "framer-motion"

function DesktopContainerScroll({
  titleComponent,
  children,
}: {
  titleComponent: string | React.ReactNode
  children: React.ReactNode
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  })

  const rotate = useTransform(scrollYProgress, [0, 0.72, 1], [18, 0, 0])
  const scale = useTransform(scrollYProgress, [0, 0.72, 1], [0.92, 1, 0.98])
  const translate = useTransform(scrollYProgress, [0, 0.72, 1], [14, 0, -10])

  return (
    <div
      ref={containerRef}
      className="relative h-[145vh] min-h-[60rem] w-full px-6 lg:px-16"
    >
      <div
        className="sticky top-[132px] h-[calc(100vh-146px)] min-h-[34rem] max-h-[54rem] flex flex-col items-center justify-center"
        style={{ perspective: "1100px" }}
      >
        <Header translate={translate} titleComponent={titleComponent} />
        <Card rotate={rotate} scale={scale}>
          {children}
        </Card>
      </div>
    </div>
  )
}

export const ContainerScroll = ({
  titleComponent,
  children,
}: {
  titleComponent: string | React.ReactNode
  children: React.ReactNode
}) => {
  const [isDesktop, setIsDesktop] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 769px)")
    setIsDesktop(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  // On mobile & low-end devices: bypass scroll-linked Framer listeners cleanly
  if (!isDesktop) {
    return (
      <div className="flex flex-col items-center justify-center relative px-3 py-10">
        <div className="w-full relative">
          <div className="max-w-5xl mx-auto text-center mb-5">{titleComponent}</div>
          <div className="max-w-5xl mx-auto h-[22rem] sm:h-[28rem] w-full border-2 border-[#D4AF37]/25 p-2 bg-black rounded-[26px] shadow-xl overflow-hidden">
            <div className="h-full w-full bg-zinc-900/50 rounded-2xl overflow-hidden">{children}</div>
          </div>
        </div>
      </div>
    )
  }

  return <DesktopContainerScroll titleComponent={titleComponent}>{children}</DesktopContainerScroll>
}

const Header = ({
  translate,
  titleComponent,
}: {
  translate: MotionValue<number>
  titleComponent: React.ReactNode
}) => (
  <motion.div
    style={{ translateY: translate }}
    className="max-w-5xl mx-auto text-center mb-4 md:mb-6 shrink-0"
  >
    {titleComponent}
  </motion.div>
)

const Card = ({
  rotate,
  scale,
  children,
}: {
  rotate: MotionValue<number>
  scale: MotionValue<number>
  children: React.ReactNode
}) => (
  <motion.div
    style={{ rotateX: rotate, scale }}
    className="max-w-5xl mx-auto w-full flex-1 min-h-0 max-h-[38rem] border-4 border-[#D4AF37]/25 p-3 md:p-5 bg-black rounded-[30px] shadow-2xl overflow-hidden will-change-transform"
  >
    <div className="h-full w-full bg-zinc-900/50 rounded-2xl overflow-hidden">{children}</div>
  </motion.div>
)
