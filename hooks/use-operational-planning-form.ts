import { useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type {
  Location,
  OperationalPlanningWithRelations,
  OperationalFunction,
} from '@/types/operational-planning';

// Regex para validar números decimais com sinal opcional
// Ex.: "40.7128", "-23.5505", "0", "-0.123456"
const coordinateRegex = /^[-+]?(\d{1,3}(\.\d{1,15})?)$/;

// Reusable Zod schema for a location
const locationSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'O nome do local é obrigatório.'),
  address: z.string().optional().nullable(),
  latitude: z.coerce
    .string({ required_error: 'Latitude é obrigatória' }) // Converte número para string
    .regex(coordinateRegex, 'Formato inválido para latitude (ex.: -23.5505)')
    .transform((val) => parseFloat(val)) // Converte string para número
    .refine((val) => !isNaN(val) && val >= -90 && val <= 90, {
      message: 'Latitude deve estar entre -90 e 90 graus',
    })
    .optional()
    .nullable(),
  longitude: z.coerce
    .string({ required_error: 'Longitude é obrigatória' }) // Converte número para string
    .regex(coordinateRegex, 'Formato inválido para longitude (ex.: -46.6333)')
    .transform((val) => parseFloat(val)) // Converte string para número
    .refine((val) => !isNaN(val) && val >= -180 && val <= 180, {
      message: 'Longitude deve estar entre -180 e 180 graus',
    })
    .optional()
    .nullable(),
});

// Zod Schema for validation
const planningSchema = z.object({
  id: z.string().optional(),
  status: z.string(),
  priority: z.string(),
  peculiarities: z.string().optional(),
  introduction: z
    .object({
      serviceOrderNumber: z.string(),
      operationType: z.string(),
      description: z.string(),
      supportUnit: z.string(),
      mandateType: z.string(),
      operationDate: z.string(),
      operationTime: z.string(),
    })
    .optional(),
  targets: z
    .array(
      z.object({
        id: z.string().optional(),
        targetName: z.string(),
        description: z.string().optional(),
        location: locationSchema,
        images: z
          .array(z.object({ url: z.string(), publicId: z.string().optional() }))
          .optional(),
      }),
    )
    .optional(),
  assignments: z
    .array(
      z.object({
        id: z.string().optional(),
        userId: z.string().min(1, 'O operador é obrigatório.'),
        vehicleId: z.string().nullable(),
        functionIds: z
          .array(z.string())
          .min(1, 'Atribua pelo menos uma função.'),
      }),
    )
    .optional(),
  scheduleItems: z
    .array(
      z.object({
        id: z.string().optional(),
        time: z.date(),
        activity: z.string(),
      }),
    )
    .optional(),
  medicalPlan: z
    .object({
      id: z.string().optional(),
      procedures: z.string().optional(),
      hospitalLocation: locationSchema,
      ambulanceVehicleId: z.string().nullable().optional(),
    })
    .optional(),
  communicationsPlan: z
    .object({
      id: z.string().optional(),
      operatorChannel: z
        .string()
        .min(1, 'O canal de operadores é obrigatório.'),
      vehicleChannel: z.string().optional(),
    })
    .optional(),
  responsibleId: z.string(),
});

// Type of our form data, inferred from the Zod schema
export type PlanningFormData = z.infer<typeof planningSchema>;

// Blank location for reuse
export const blankLocation = (): z.infer<typeof locationSchema> => ({
  name: '',
  address: '',
  latitude: null,
  longitude: null,
});

// Default values for a new, blank form
const defaultValues: PlanningFormData = {
  status: 'Draft',
  priority: 'Medium',
  peculiarities: '',
  introduction: {
    serviceOrderNumber: '',
    operationType: '',
    description: '',
    supportUnit: '',
    mandateType: '',
    operationDate: '',
    operationTime: '',
  },
  targets: [],
  assignments: [],
  scheduleItems: [],
  medicalPlan: {
    procedures: '',
    hospitalLocation: blankLocation(),
    ambulanceVehicleId: null,
  },
  communicationsPlan: {
    operatorChannel: '',
    vehicleChannel: '',
  },
  responsibleId: '',
};

const mapPlanningToFormData = (
  planning: OperationalPlanningWithRelations,
): PlanningFormData => ({
  id: planning.id,
  status: planning.status,
  priority: planning.priority,
  peculiarities: planning.peculiarities || '',
  introduction: planning.introduction
    ? { ...planning.introduction }
    : undefined,
  targets: planning.targets.map((t) => ({
    id: t.id,
    targetName: t.targetName,
    description: t.description || '',
    location: {
      ...t.location,
      latitude:
        t.location.latitude !== null && t.location.latitude !== undefined
          ? t.location.latitude
          : null,
      longitude:
        t.location.longitude !== null && t.location.longitude !== undefined
          ? t.location.longitude
          : null,
    },
    images:
      t.images?.map((img) => ({
        id: img.id,
        url: img.url,
        publicId: img.publicId,
      })) || [],
  })),
  assignments: planning.assignments.map((a) => ({
    id: a.id,
    userId: a.userId,
    vehicleId: a.vehicleId,
    functionIds: (a.functions as OperationalFunction[]).map(
      (f: OperationalFunction) => f.id,
    ),
  })),
  scheduleItems: planning.scheduleItems.map((s) => ({
    id: s.id,
    time: new Date(s.time),
    activity: s.activity,
  })),
  medicalPlan: planning.medicalPlan
    ? {
        id: planning.medicalPlan.id,
        procedures: planning.medicalPlan.procedures,
        hospitalLocation: {
          ...planning.medicalPlan.hospitalLocation,
          latitude:
            planning.medicalPlan.hospitalLocation.latitude !== null &&
            planning.medicalPlan.hospitalLocation.latitude !== undefined
              ? planning.medicalPlan.hospitalLocation.latitude
              : null,
          longitude:
            planning.medicalPlan.hospitalLocation.longitude !== null &&
            planning.medicalPlan.hospitalLocation.longitude !== undefined
              ? planning.medicalPlan.hospitalLocation.longitude
              : null,
        },
        ambulanceVehicleId: planning.medicalPlan.ambulanceVehicleId || null,
      }
    : undefined,
  communicationsPlan: planning.communicationsPlan
    ? {
        id: planning.communicationsPlan.id,
        operatorChannel: planning.communicationsPlan.operatorChannel || '',
        vehicleChannel: planning.communicationsPlan.vehicleChannel || '',
      }
    : {
        // Default object if communicationsPlan is null/undefined
        id: undefined,
        operatorChannel: '',
        vehicleChannel: '',
      },
  responsibleId: planning.responsibleId,
});

interface UseOperationalPlanningFormProps {
  planning?: OperationalPlanningWithRelations | null;
}

export function useOperationalPlanningForm({
  planning,
}: UseOperationalPlanningFormProps) {
  const form = useForm<PlanningFormData>({
    resolver: zodResolver(planningSchema),
    defaultValues,
  });

  const stableMapPlanningToFormData = useCallback(mapPlanningToFormData, []);

  useEffect(() => {
    if (planning) {
      form.reset(stableMapPlanningToFormData(planning));
    } else {
      form.reset(defaultValues);
    }
  }, [planning, form, stableMapPlanningToFormData]);

  return { form };
}
