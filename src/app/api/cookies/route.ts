import { ApiResponse } from "@/src/@types/ApiResponse";
import { cookies } from "next/headers";
import { db } from "@/src/db";
import { RegisteredApp } from "@/src/db/schema/registered";
import { eq } from "drizzle-orm";
import { responseObjApi } from "@/src/middleware/responseObjApi";
import { userBmr } from "@/src/db/schema/userBmr";
import { statisticUserApp } from "@/src/db/schema/statisticUser";
import { ResponseApiSessionUser, sessionSchema } from "@/src/zod/sessionsSchema";


export async function GET() {
    try {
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

        return responseObjApi<string>({
            success: true,
            message: "Il cookie è stato verificato",
            data: userCookie,
            status: 200,
        });


    } catch (error: Error | unknown) {
        const msg =
            error instanceof Error
                ? error.message
                : typeof error === "string"
                    ? error
                    : JSON.stringify(error);
        return responseObjApi<null>({
            success: false,
            message: msg,
            data: null,
            status: 500
        });
    }
}

export async function POST(req: Request) {
    try {
        const cookieStore = await cookies();
        const body = await req.json();
        const parsed = sessionSchema.parse(body);

        if (!parsed) {
            return responseObjApi<null>({
                success: false,
                message: "Body non coerente con il tipo atteso",
                data: null,
                status: 500,
            });
        }
        const token = parsed.token_hash;
        cookieStore.set(
            "login-cookies",
            token,
            {
                maxAge: 60 * 1,
                httpOnly: true,
                path: "/",
                sameSite: "lax",
            }
        );

        return responseObjApi({
            success: true,
            message: "Token impostato correttamente",
            data: token,
            status: 200,
        });

    } catch (error: Error | unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        return responseObjApi<null>({
            success: false,
            message: `Errore nella chiamata API cookies: ${msg}`,
            data: null,
            status: 500,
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
            .update(RegisteredApp)
            .set({
                ...RegisteredApp,
                token: newToken,
            })
            .where(eq(RegisteredApp.user_name, parsedBody.data.email));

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