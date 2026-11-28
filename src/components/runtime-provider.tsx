"use client";

import { AssistantChatTransport, useChatRuntime } from "@assistant-ui/ai-sdk";
import { AssistantRuntimeProvider, AuiConfig, Tools } from "@assistant-ui/react";
import { useMemo, useState, type ReactNode } from "react";
import { toolkit } from "./toolkit";

export function RuntimeProvider({ children }: { children: ReactNode }) {
  const [transport] = useState(() => new AssistantChatTransport({ api: "/api/chat" }));
  const runtime = useChatRuntime({ transport });
  const config = useMemo(() => AuiConfig({ tools: Tools({ toolkit }) }), []);
  return (
    <AssistantRuntimeProvider runtime={runtime} config={config}>
      {children}
    </AssistantRuntimeProvider>
  );
}
