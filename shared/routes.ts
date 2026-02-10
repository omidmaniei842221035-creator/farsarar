
import { z } from 'zod';
import { insertCustomerSchema, insertCallLogSchema, insertTrainingPresetSchema, insertPaymentPromiseSchema, insertPodcastLearningSchema, customers, callLogs, trainingPresets, paymentPromises, conversationAnalyses, podcastLearnings, chatRequestSchema } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  customers: {
    list: {
      method: 'GET' as const,
      path: '/api/customers',
      responses: {
        200: z.array(z.custom<typeof customers.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/customers/:id',
      responses: {
        200: z.custom<typeof customers.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/customers',
      input: insertCustomerSchema,
      responses: {
        201: z.custom<typeof customers.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    updateTone: {
      method: 'PATCH' as const,
      path: '/api/customers/:id/tone',
      input: z.object({ tone: z.enum(["friendly", "formal", "firm", "legal_warning"]) }),
      responses: {
        200: z.custom<typeof customers.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
  },
  callLogs: {
    list: {
      method: 'GET' as const,
      path: '/api/customers/:id/logs',
      responses: {
        200: z.array(z.custom<typeof callLogs.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/logs',
      input: insertCallLogSchema,
      responses: {
        201: z.custom<typeof callLogs.$inferSelect>(),
      },
    },
  },
  chat: {
    interact: {
      method: 'POST' as const,
      path: '/api/chat',
      input: chatRequestSchema,
      responses: {
        200: z.object({
          response: z.string(),
          action: z.enum(["end_call", "schedule_payment", "escalate"]).nullable().optional(),
          callEndType: z.enum(["goodbye", "hangup"]).nullable().optional(),
        }),
      },
    },
  },
  trainingPresets: {
    list: {
      method: 'GET' as const,
      path: '/api/training-presets',
      responses: {
        200: z.array(z.custom<typeof trainingPresets.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/training-presets',
      input: insertTrainingPresetSchema,
      responses: {
        201: z.custom<typeof trainingPresets.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/training-presets/:id',
      responses: {
        200: z.object({ success: z.boolean() }),
        404: errorSchemas.notFound,
      },
    },
  },
  paymentPromises: {
    list: {
      method: 'GET' as const,
      path: '/api/customers/:id/promises',
      responses: {
        200: z.array(z.custom<typeof paymentPromises.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/promises',
      input: insertPaymentPromiseSchema,
      responses: {
        201: z.custom<typeof paymentPromises.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    updateStatus: {
      method: 'PATCH' as const,
      path: '/api/promises/:id/status',
      input: z.object({
        status: z.enum(["pending", "fulfilled", "broken", "partial"]),
        actualAmount: z.string().optional(),
        actualPaymentDate: z.string().optional(),
      }),
      responses: {
        200: z.custom<typeof paymentPromises.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
  },
  conversationAnalyses: {
    list: {
      method: 'GET' as const,
      path: '/api/customers/:id/analyses',
      responses: {
        200: z.array(z.custom<typeof conversationAnalyses.$inferSelect>()),
      },
    },
  },
  customerProfile: {
    update: {
      method: 'PATCH' as const,
      path: '/api/customers/:id/profile',
      input: z.object({
        nationalId: z.string().optional(),
        totalLoanAmount: z.string().optional(),
        installmentAmount: z.string().optional(),
        totalInstallments: z.number().optional(),
        paidInstallments: z.number().optional(),
        overdueInstallments: z.number().optional(),
        loanDueDate: z.string().optional(),
        nextInstallmentDate: z.string().optional(),
        personalityType: z.string().optional(),
        cooperationLevel: z.number().optional(),
        paymentIntentScore: z.number().optional(),
        emotionalState: z.string().optional(),
        communicationStyle: z.string().optional(),
        lastAnalysisSummary: z.string().optional(),
        suggestedStrategy: z.string().optional(),
      }),
      responses: {
        200: z.custom<typeof customers.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
  },
  aiAnalysis: {
    analyzeConversation: {
      method: 'POST' as const,
      path: '/api/customers/:id/analyze',
      input: z.object({
        callLogId: z.number(),
      }),
      responses: {
        200: z.object({
          analysis: z.custom<typeof conversationAnalyses.$inferSelect>(),
          updatedCustomer: z.custom<typeof customers.$inferSelect>(),
        }),
      },
    },
  },
  podcastLearnings: {
    list: {
      method: 'GET' as const,
      path: '/api/podcast-learnings',
      responses: {
        200: z.array(z.custom<typeof podcastLearnings.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/podcast-learnings/:id',
      responses: {
        200: z.custom<typeof podcastLearnings.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    analyze: {
      method: 'POST' as const,
      path: '/api/podcast-learnings/analyze',
      input: z.object({
        url: z.string().url(),
        title: z.string(),
        description: z.string().optional(),
      }),
      responses: {
        201: z.custom<typeof podcastLearnings.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    analyzeUpload: {
      method: 'POST' as const,
      path: '/api/podcast-learnings/analyze-upload',
      input: z.object({
        audioBase64: z.string(),
        mimeType: z.string(),
        title: z.string(),
        description: z.string().optional(),
      }),
      responses: {
        201: z.custom<typeof podcastLearnings.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/podcast-learnings/:id',
      responses: {
        200: z.object({ success: z.boolean() }),
        404: errorSchemas.notFound,
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
