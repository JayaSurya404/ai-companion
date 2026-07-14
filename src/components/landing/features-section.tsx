"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
  Bot,
  Camera,
  FileSearch,
  HeartHandshake,
  ImageIcon,
  Mic2,
} from "lucide-react";

interface Feature {
  title: string;
  description: string;
  icon: LucideIcon;
  gradient: string;
}

const features: Feature[] = [
  {
    title: "Human-like conversation",
    description:
      "Chat with a friendly companion that responds naturally and remembers the flow of your conversation.",
    icon: HeartHandshake,
    gradient: "from-violet-500 to-fuchsia-500",
  },
  {
    title: "Voice conversations",
    description:
      "Speak naturally using your microphone and listen to expressive AI-generated voice replies.",
    icon: Mic2,
    gradient: "from-fuchsia-500 to-pink-500",
  },
  {
    title: "Live Camera AI",
    description:
      "Point your camera at real-world objects and ask questions without manually taking a photograph.",
    icon: Camera,
    gradient: "from-cyan-500 to-blue-500",
  },
  {
    title: "Image understanding",
    description:
      "Upload photos and ask questions about objects, colours, text, scenes, diagrams, and visual details.",
    icon: ImageIcon,
    gradient: "from-blue-500 to-violet-500",
  },
  {
    title: "File question answering",
    description:
      "Upload supported documents and ask the companion to explain, summarize, or answer questions.",
    icon: FileSearch,
    gradient: "from-emerald-500 to-cyan-500",
  },
  {
    title: "3D anime companion",
    description:
      "Talk with an animated 3D character while seeing subtitles and responsive speaking states.",
    icon: Bot,
    gradient: "from-orange-500 to-fuchsia-500",
  },
];

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="relative scroll-mt-28 px-4 py-24 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-violet-300">
            One companion, many abilities
          </p>

          <h2 className="font-display mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl md:text-5xl">
            More than a normal chatbot
          </h2>

          <p className="mt-5 text-base leading-8 text-slate-400 sm:text-lg">
            AI Companion combines messaging, vision, voice, files, camera
            understanding, and an immersive character experience in one
            responsive application.
          </p>
        </div>

        <div className="mt-14 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {features.map((feature, index) => {
            const Icon = feature.icon;

            return (
              <motion.article
                key={feature.title}
                initial={{
                  opacity: 0,
                  y: 24,
                }}
                whileInView={{
                  opacity: 1,
                  y: 0,
                }}
                viewport={{
                  once: true,
                  amount: 0.25,
                }}
                transition={{
                  duration: 0.5,
                  delay: index * 0.06,
                }}
                className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.035] p-7 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.055]"
              >
                <div
                  className={`absolute -right-16 -top-16 size-40 rounded-full bg-gradient-to-br ${feature.gradient} opacity-10 blur-3xl transition duration-300 group-hover:opacity-20`}
                />

                <div
                  className={`relative flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br ${feature.gradient} shadow-lg`}
                >
                  <Icon className="size-6 text-white" />
                </div>

                <h3 className="relative mt-6 text-xl font-semibold text-white">
                  {feature.title}
                </h3>

                <p className="relative mt-3 leading-7 text-slate-400">
                  {feature.description}
                </p>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}