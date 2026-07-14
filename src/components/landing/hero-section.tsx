"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Bot,
  Camera,
  Eye,
  FileText,
  MessageCircle,
  Mic,
  Sparkles,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const capabilities = [
  {
    icon: MessageCircle,
    label: "Natural chat",
  },
  {
    icon: Mic,
    label: "Voice conversation",
  },
  {
    icon: Eye,
    label: "Camera understanding",
  },
  {
    icon: FileText,
    label: "File Q&A",
  },
];

export function HeroSection() {
  return (
    <section className="relative overflow-hidden px-4 pb-24 pt-36 sm:px-6 sm:pt-44 lg:px-8">
      <div className="pointer-events-none absolute left-1/2 top-0 h-[650px] w-[650px] -translate-x-1/2 rounded-full bg-violet-600/20 blur-[130px]" />

      <div className="pointer-events-none absolute -left-40 top-80 size-[420px] rounded-full bg-cyan-500/10 blur-[120px]" />

      <div className="pointer-events-none absolute -right-40 top-60 size-[420px] rounded-full bg-fuchsia-500/10 blur-[120px]" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-16 lg:grid-cols-[1.05fr_0.95fr]">
        <motion.div
          initial={{
            opacity: 0,
            y: 28,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration: 0.65,
          }}
          className="text-center lg:text-left"
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/10 px-4 py-2 text-sm font-medium text-violet-200 backdrop-blur-xl">
            <Sparkles className="size-4" />

            A companion that can see, listen, speak and understand
          </div>

          <h1 className="font-display text-4xl font-bold leading-tight tracking-[-0.04em] text-white sm:text-5xl md:text-6xl lg:text-7xl">
            Meet your personal

            <span className="block bg-gradient-to-r from-violet-300 via-fuchsia-300 to-cyan-300 bg-clip-text text-transparent">
              AI companion
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg lg:mx-0">
            Chat naturally, speak using your voice, show real-world objects
            through your camera, ask questions about files, and interact with
            an immersive 3D AI friend.
          </p>

          <div className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:justify-start">
            <Link
              href="/chat"
              className={cn(
                buttonVariants({
                  variant: "primary",
                  size: "lg",
                }),
                "w-full sm:w-auto",
              )}
            >
              <MessageCircle className="size-5" />
              Start Chat
            </Link>

            <Link
              href="/camera"
              className={cn(
                buttonVariants({
                  variant: "secondary",
                  size: "lg",
                }),
                "w-full sm:w-auto",
              )}
            >
              <Camera className="size-5" />
              Live Camera
            </Link>

            <Link
              href="/companion"
              className={cn(
                buttonVariants({
                  variant: "secondary",
                  size: "lg",
                }),
                "w-full sm:w-auto",
              )}
            >
              <Bot className="size-5" />
              Anime Companion
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {capabilities.map((capability) => {
              const Icon = capability.icon;

              return (
                <div
                  key={capability.label}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-4 text-center backdrop-blur-xl"
                >
                  <Icon className="mx-auto mb-2 size-5 text-violet-300" />

                  <p className="text-xs font-medium text-slate-300">
                    {capability.label}
                  </p>
                </div>
              );
            })}
          </div>
        </motion.div>

        <motion.div
          initial={{
            opacity: 0,
            scale: 0.92,
          }}
          animate={{
            opacity: 1,
            scale: 1,
          }}
          transition={{
            duration: 0.75,
            delay: 0.15,
          }}
          className="relative mx-auto w-full max-w-[570px]"
        >
          <div className="absolute inset-8 rounded-full bg-gradient-to-r from-violet-600/30 via-fuchsia-500/25 to-cyan-500/30 blur-[70px]" />

          <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-slate-950/60 p-5 shadow-[0_30px_100px_rgba(0,0,0,0.5)] backdrop-blur-2xl sm:p-7">
            <div className="mb-7 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-500">
                  <Bot className="size-6 text-white" />

                  <span className="absolute -bottom-1 -right-1 size-4 rounded-full border-2 border-slate-950 bg-emerald-400" />
                </div>

                <div>
                  <p className="font-semibold text-white">Nova</p>

                  <p className="text-xs text-emerald-300">
                    Your companion is online
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-violet-400" />
                <span className="size-2 rounded-full bg-fuchsia-400" />
                <span className="size-2 rounded-full bg-cyan-400" />
              </div>
            </div>

            <div className="space-y-4">
              <div className="max-w-[85%] rounded-3xl rounded-tl-md border border-white/10 bg-white/[0.06] px-5 py-4 text-sm leading-6 text-slate-200">
                Hey! I&apos;m Nova. You can chat with me, show me something
                using your camera, or ask me questions about your files.
              </div>

              <div className="ml-auto max-w-[82%] rounded-3xl rounded-tr-md bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-4 text-sm leading-6 text-white shadow-lg shadow-violet-900/30">
                Can you help me understand what is shown through my camera?
              </div>

              <div className="max-w-[85%] rounded-3xl rounded-tl-md border border-white/10 bg-white/[0.06] px-5 py-4 text-sm leading-6 text-slate-200">
                Of course! Open Live Camera, point it at the object, and ask me
                your question. I&apos;ll analyse the current frame.
              </div>
            </div>

            <div className="mt-7 flex items-center gap-3 rounded-2xl border border-white/10 bg-black/20 p-3">
              <div className="flex-1 px-2 text-sm text-slate-500">
                Message your AI companion...
              </div>

              <div className="flex size-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300">
                <Mic className="size-4" />
              </div>

              <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white">
                <MessageCircle className="size-4" />
              </div>
            </div>
          </div>

          <div className="absolute -left-5 top-24 hidden rounded-2xl border border-white/10 bg-slate-950/75 p-4 shadow-xl backdrop-blur-2xl sm:block">
            <Camera className="size-5 text-cyan-300" />

            <p className="mt-2 text-xs font-medium text-white">
              Vision ready
            </p>
          </div>

          <div className="absolute -right-4 bottom-24 hidden rounded-2xl border border-white/10 bg-slate-950/75 p-4 shadow-xl backdrop-blur-2xl sm:block">
            <Mic className="size-5 text-fuchsia-300" />

            <p className="mt-2 text-xs font-medium text-white">
              Voice enabled
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}