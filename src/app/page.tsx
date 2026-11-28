"use client";

import { LoyoProvider } from "@/components/loyo-store";
import { RuntimeProvider } from "@/components/runtime-provider";
import { Thread } from "@/components/thread";

export default function Page() {
  return (
    <LoyoProvider>
      <RuntimeProvider>
        <Thread />
      </RuntimeProvider>
    </LoyoProvider>
  );
}
