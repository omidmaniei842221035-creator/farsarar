import { useMutation } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { type ChatRequest } from "@shared/schema";

export function useChatInteraction() {
  return useMutation({
    mutationFn: async (data: ChatRequest) => {
      const res = await fetch(api.chat.interact.path, {
        method: api.chat.interact.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      
      if (!res.ok) {
        throw new Error("AI Interaction failed");
      }
      
      return api.chat.interact.responses[200].parse(await res.json());
    },
  });
}
