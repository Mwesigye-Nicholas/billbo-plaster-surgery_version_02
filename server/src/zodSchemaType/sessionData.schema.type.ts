import z from "zod";

export const sessionDataSchema = z.object({
   userId: z.string(),
   sid: z.string(),
   currentRefreshTokenJti : z.string(),
   createdAt: z.number(),
   expiresAt: z.number(),
})

export type sessionDataSchemaType = z.infer<typeof sessionDataSchema>