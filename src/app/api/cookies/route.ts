import jwt from "jsonwebtoken";

import { ApiResponse } from "@/src/@types/ApiResponse";
import { cookies } from "next/headers";
import { db } from "@/src/db";
import { registeredApp } from "@/src/db/schema/registered";
import { eq } from "drizzle-orm";
import { responseObjApi } from "@/src/middleware/responseObjApi";
import { userBmr } from "@/src/db/schema/userBmr";
import { statisticUserApp } from "@/src/db/schema/statisticUser";
import { loginSchema } from "@/src/zod/controlLogin";
import { ResponseApiSessionUser } from "@/src/zod/sessionsSchema";

export async function GET() {
    try {
        const firmToken = process.env.FIRM_TOKEN!;
        const cookieStore = await cookies();
        const userCookie = cookieStore.get("login-cookies")?.value;

        if (!userCookie) {
            return responseObjApi<null>({
                success: false,
                message: "Il cookie non esiste!",
                data: null,
                status: 404,
            });
        }

        try {
            const verified = jwt.verify(userCookie, firmToken) as jwt.JwtPayload;
            console.log("token validato: ", verified);
            return responseObjApi<jwt.JwtPayload>({
                success: true,
                message: "Il cookie è stato verificato",
                data: verified,
                status: 200,
            });

        } catch (err: Error | unknown) {
            return responseObjApi<Error | unknown>({
                success: false,
                message: "Token non valido o scaduto",
                data: err instanceof Error ? err.message : err,
                status: 401,
            });
        }
    } catch (error: Error | unknown) {
        const mxs = error instanceof Error ? error.message : error;

        return responseObjApi<null>({
            success: false,
            message: JSON.stringify(mxs, null, 2),
            data: null,
            status: 500
        });
    }
}

export async function PUT(req: Request) {
    try {
        const cookieStore = await cookies();
        const body = await req.json();
        if (!body) {
            return responseObjApi<null>({
                success: false,
                message: "Nessun corpo della richiesta è stato trovato",
                data: null,
                status: 400,
            })
        }
        const parsedBody = ResponseApiSessionUser.parse(body);
        if (!parsedBody || !parsedBody.success) {
            return responseObjApi<null>({
                success: false,
                message: "Il corpo della richiesta non rispetta i parametri di validazione ZOD",
                data: null,
                status: 422,
            })
        }
        
        const newToken = parsedBody.data.token_hash;

        cookieStore.set(
            "login-cookies",
            newToken,
            {
                maxAge: 60 * 60 * 24,
                httpOnly: true,
                path: "/",
                expires: new Date(Date.now() + 1000 * 60 * 60),
                sameSite: "lax",
            }
        );

        await db
            .update(registeredApp)
            .set({
                ...registeredApp,
                token: newToken,
            })
            .where(eq(registeredApp.user_name, parsedBody.data.email));

        await db
            .update(userBmr)
            .set({
                ...userBmr,
                token_user: newToken,
            })
            .where(eq(userBmr.user_name, parsedBody.data.email));

        await db
            .update(statisticUserApp)
            .set({
                ...statisticUserApp,
                token: newToken,
            })
            .where(eq(statisticUserApp.email, parsedBody.data.email));

        return responseObjApi<string>({
            success: true,
            message: "Token nuovo validato e aggiornato in entrambe le tabelle!",
            data: newToken,
            status: 200,
        });

    } catch (error: Error | unknown) {
        const mxs = error instanceof Error ? error.message : error;

        return responseObjApi<null>({
            success: false,
            message: JSON.stringify(mxs),
            data: null,
            status: 500
        });
    }
};

export async function DELETE() {
    try {
        const cookieStore = await cookies();
        const userCookie = cookieStore.get("login-cookies")?.value;

        if (!userCookie) {
            return responseObjApi<undefined>({
                success: false,
                message: "Token non presente",
                data: undefined,
                status: 404,
            });
        }

        cookieStore.delete("login-cookies");
        const response: ApiResponse<undefined> = {
            success: true,
            message: "Token eliminato",
            data: undefined,
            status: 200,
        };
        return Response.json(
            response,
            { status: 200 },
        );
    } catch (error: Error | unknown) {
        const response: ApiResponse<unknown> = {
            success: false,
            message: "errore nella chiamata",
            data: error instanceof Error ? error.message : error,
            status: 500,
        };
        return Response.json(
            response,
            { status: 500 },
        );
    }
};