import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type InsertCallLog } from "@shared/schema";

export function useCallLogs(customerId: number) {
  return useQuery({
    queryKey: [api.callLogs.list.path, customerId],
    queryFn: async () => {
      const url = buildUrl(api.callLogs.list.path, { id: customerId });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch call logs");
      return api.callLogs.list.responses[200].parse(await res.json());
    },
    enabled: !!customerId,
  });
}

export function useCreateCallLog() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertCallLog) => {
      const res = await fetch(api.callLogs.create.path, {
        method: api.callLogs.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create call log");
      return api.callLogs.create.responses[201].parse(await res.json());
    },
    onSuccess: (_, variables) => {
      const url = buildUrl(api.callLogs.list.path, { id: variables.customerId });
      queryClient.invalidateQueries({ queryKey: [url] });
    },
  });
}
