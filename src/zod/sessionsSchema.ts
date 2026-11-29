import {uuid, z} from "zod";
import { loginSchema } from "./controlLogin";

export const sessionSchema = z.object({
    id: uuid().nonoptional(),
    email: z.string().nonoptional(),
    token_hash: z.string().nonoptional(),
    user_id: z.string().nonoptional(),
    expires_at: z.number(),
});

export const apiPySchema = z.object({
    raw: z.string(),
    hash: z.string(),
});

export const ResponseApiSessionToken = z.object({
    success: z.boolean().nonoptional(),
    message: z.string().default(""),
    data: apiPySchema,
    status: z.number().nonnegative(),
});

export const ResponseApiSessionUser = z.object({
    success: z.boolean().nonoptional(),
    message: z.string().default(""),
    data: sessionSchema,
    status: z.number().nonnegative(),
});

export type sessionsSchemaType = z.infer<typeof sessionSchema>;
export type apiPyType = z.infer<typeof apiPySchema>;
export type ResponseApiSessionTokenType = z.infer<typeof ResponseApiSessionToken>;
export type ResponseApiSessionUserType = z.infer<typeof ResponseApiSessionUser>;