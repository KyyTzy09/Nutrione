"use client";

import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import {
  aiInsightService,
} from "@/services/AiInsightService";
import { useRealtimeEvent } from "@/providers/RealtimeProvider";

export default function AiInsightCard() {
  const queryClient = useQueryClient();
  const { data: insight, isLoading, isError } = useQuery({
    queryKey: ["ai-insight-latest"],
    queryFn: () => aiInsightService.getAiInsight(),
  });

  const handleInsightUpdated = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["ai-insight-latest"] });
  }, [queryClient]);

  useRealtimeEvent("insight:updated", handleInsightUpdated);

  if (isLoading) {
    return (
      <div className="rounded-2xl bg-white border border-gray-200 p-6 shadow-sm">
        <p className="text-sm text-gray-400">AI sedang menganalisis...</p>
      </div>
    );
  }

  if (isError || !insight?.data) {
    return (
      <div className="rounded-2xl bg-white border border-gray-200 p-6 shadow-sm">
        <p className="text-sm text-gray-400">
          Insight AI belum tersedia
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white border border-gray-200 p-6 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold">Insight AI Personal</h3>

        <div className="w-8 h-8 bg-yellow-50 rounded-lg flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-yellow-500" />
        </div>
      </div>

      {/* AI Insight */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-3">
        <p className="text-sm text-gray-700 leading-relaxed">
          {insight?.data?.personal_ai_insight}
        </p>
      </div>

      {/* Confidence */}
      <div className="mt-3 text-xs text-gray-400">
        Confidence AI: {Math.round(insight?.data?.confidence * 100)}%
      </div>
    </div>
  );
}
