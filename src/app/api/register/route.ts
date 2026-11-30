import { ApiResponse } from "@/src/@types/ApiResponse";
import { db } from "@/src/db";
import { insertRegisteredAppType, RegisteredApp } from "@/src/db/schema/registered";
import { registeredApiSchema, registeredApiType } from "@/src/zod/controlLogin";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { SessionsTable, SessionsInsert } from "@/src/db/schema/sessions";
import { v4 as uuid4 } from "uuid";

export async function POST(req: Request) {
    try {
        const cookieStore = await cookies();
        const body = await req.json();
        console.log("QUESTO BODY ARRIVA COME? ", body);
        const bodyParsed = registeredApiSchema.parse(body);
        console.log("E cosa genera il parsing di Zod? ", bodyParsed);

        if (!cookieStore) {
            return Response.json({
                success: false,
                message: "Cookie store non disponibile",
                data: null,
                status: 500,
            }, { status: 500 });
        }

        if (!bodyParsed) return Response.json({
            success: false,
            message: "I dati non corrispondono al tipo previsto per effettuare il login",
            data: JSON.stringify(bodyParsed),
            status: 404,
        }, { status: 404 });

        const findUser = await db
            .select()
            .from(RegisteredApp)
            .where(eq(RegisteredApp.user_name, bodyParsed.user.user_name))
            ;
        // console.log("CHE UTENTI ABBIAMO TROVATO DALLA TABELLA REGISTER? ", findUser);

        if (!findUser[0]) {

            cookieStore.set(
                "login-cookies",
                bodyParsed.tk.hash,
                {
                    maxAge: 60 * 60 * 5,
                    httpOnly: true,
                    path: "/",
                    sameSite: "lax",
                }
            );

            const completeUser: insertRegisteredAppType = {
                ...bodyParsed.user,
                name: bodyParsed.user.name,
                id: String(bodyParsed.tk.raw),
                created_at: new Date(),
                token: bodyParsed.tk.hash,
            }
            const sessionObject: SessionsInsert = {
                id: String(bodyParsed.tk.raw),
                email: bodyParsed.user.user_name,
                token_hash: bodyParsed.tk.hash,
                user_id: bodyParsed.tk.raw,
                expires_at: Date.now() + 1000 * 60 * 5,
            }

            const registerUser = await db
                .insert(RegisteredApp)
                .values(completeUser);

            if (registerUser.rows) {
                await db
                    .insert(SessionsTable)
                    .values(sessionObject);
            } else {
                const payload: ApiResponse<null> = {
                    success: true,
                    message: "La registrazione in sessione non è stata effettuata",
                    data: null,
                    status: 400,
                };
                return Response.json(
                    payload,
                    { status: 400 },
                );
            }

            const payload: ApiResponse<registeredApiType> = {
                success: true,
                message: "La registrazione è stata effettuata",
                data: {
                    user: bodyParsed.user,
                    tk: bodyParsed.tk
                },
                status: 200,
            };

            return Response.json(
                payload,
                { status: 200 },
            );
        }

        const payload: ApiResponse<null> = {
            success: false,
            message: "L'utente è già registrato!",
            data: null,
            status: 403,
        }
        return Response.json(
            payload,
            { status: 403 }
        )

    } catch (error: Error | unknown) {
        console.error("ERRORE REALE POST /api/register:", error);
        const mxs = error instanceof Error ? error.message : String(error);
        const cause = error instanceof Error ? error.name : "UnknownError";
        const response: ApiResponse<null> = {
            success: false,
            message: `C'è un errore captato ${mxs}, ${cause}`,
            data: null,
            status: 500
        };
        return Response.json(response, { status: 500 });
    }
};