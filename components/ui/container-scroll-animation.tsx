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
  const { scrollYProgress } = useScroll({ target: containerRef })
  const scale = useTransform(scrollYProgress, [0, 1], [1.08, 0.95])
  const translate = useTransform(scrollYProgress, [0, 1], [0, -90])

  return (
    <div className="h-[72rem] flex items-center justify-center relative p-20" ref={containerRef}>
      <div className="py-32 w-full relative">
        <Header translate={translate} titleComponent={titleComponent} />
        <Card scale={scale}>{children}</Card>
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
          <div className="max-w-5xl mx-auto text-center mb-6">{titleComponent}</div>
          <div className="max-w-5xl mx-auto h-[22rem] sm:h-[28rem] w-full border-2 border-[#D4AF37]/25 p-2 bg-black rounded-[26px] shadow-xl overflow-hidden">
            <div className="h-full w-full bg-zinc-900/50 rounded-2xl overflow-hidden">{children}</div>
          </div>
        </div>
      </div>
    )
  }

  return <DesktopContainerScroll titleComponent={titleComponent}>{children}</DesktopContainerScroll>
}

const Header = ({ translate, titleComponent }: { translate: MotionValue<number>; titleComponent: React.ReactNode }) => (
  <motion.div style={{ translateY: translate }} className="max-w-5xl mx-auto text-center mb-10">
    {titleComponent}
  </motion.div>
)

const Card = ({
  scale,
  children,
}: {
  scale: MotionValue<number>
  children: React.ReactNode
}) => (
  <motion.div
    style={{ scale }}
    className="max-w-5xl -mt-12 mx-auto h-[40rem] w-full border-4 border-[#D4AF37]/20 p-6 bg-black rounded-[30px] shadow-2xl overflow-hidden"
  >
    <div className="h-full w-full bg-zinc-900/50 rounded-2xl overflow-hidden">{children}</div>
  </motion.div>
)
