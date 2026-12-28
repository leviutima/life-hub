import { z } from 'zod';
import { SKILLS, type SkillName } from '../../domain/skills.js';

const day = z.iso.date();
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

const isTimeZone = (value: string) => {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
};

export const skillNameSchema = z.enum(
  SKILLS.map(({ name }) => name) as [SkillName, ...SkillName[]],
);

export const requestIdSchema = z.uuid();

export const skillCallSchema = z.object({
  requestId: requestIdSchema,
  values: z
    .record(z.string().max(60), z.string().max(500))
    .refine(
      ({ dia, horario }) =>
        day.optional().safeParse(dia).success &&
        time.optional().safeParse(horario).success,
      'dia must be a date and horario a time',
    )
    .nullish()
    .transform((values) => values ?? {}),
  confirmed: z.boolean().default(false),
  today: day,
  timeZone: z.string().min(1).max(60).refine(isTimeZone),
});

export type SkillCallBody = z.infer<typeof skillCallSchema>;
