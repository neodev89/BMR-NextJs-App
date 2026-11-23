import jwt from "jsonwebtoken";

import { ApiResponse } from "@/src/@types/ApiResponse";
import { db } from "@/src/db";
import { insertRegisteredAppType, registeredApp } from "@/src/db/schema/registered";
import { registeredApiSchema, registeredApiType } from "@/src/zod/controlLogin";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { sessions, SessionsInsert } from "@/src/db/schema/sessions";
import { v4 as uuid4 } from "uuid";

export async function POST(req: Request) {
    try {
        const cookieStore = await cookies();
        const body = await req.json();
        console.log("QUESTO BODY ARRIVA COME? ", body);
        const bodyParsed = registeredApiSchema.parse(body);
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
            .from(registeredApp)
            .where(eq(registeredApp.user_name, bodyParsed.user.user_name))
            ;
        console.log("CHE UTENTI ABBIAMO TROVATO DALLA TABELLA REGISTER? ", findUser);
        if (!findUser) {
            const response: ApiResponse<null> = {
                success: false,
                message: "l'utente non esiste a DB",
                data: null,
                status: 404
            };
            return Response.json(
                response,
                { status: 404 },
            );
        }

        if (findUser[0]) {
            const response: ApiResponse<null> = {
                success: false,
                message: "l'utente esiste, non deve registrarsi",
                data: null,
                status: 400
            };
            return Response.json(
                response,
                { status: 400 },
            );
        }

        cookieStore.set(
            "login-cookies",
            bodyParsed.tk.hash,
            {
                maxAge: 60 * 60 * 24,
                httpOnly: true,
                path: "/",
                expires: new Date(Date.now() + 1000 * 60 * 6),
                sameSite: "lax",
            }
        );

        const completeUser: insertRegisteredAppType = {
            ...bodyParsed.user,
            name: bodyParsed.user.name,
            id: bodyParsed.tk.hash,
            created_at: new Date(),
            token: bodyParsed.tk.hash,
        }
        const sessionObject: SessionsInsert = {
            id: uuid4(),
            email: bodyParsed.user.user_name,
            token_hash: bodyParsed.tk.hash,
            user_id: bodyParsed.tk.raw,
            expires_at: Date.now() + 1000 * 60 * 5,
        }

        await db
            .insert(registeredApp)
            .values(completeUser);

        await db
            .insert(sessions)
            .values(sessionObject)

        const response: ApiResponse<registeredApiType> = {
            success: true,
            message: "La registrazione è stata effettuata",
            data: {
                user: bodyParsed.user,
                tk: bodyParsed.tk
            },
            status: 200,
        };
        return Response.json(
            response,
            { status: 200 },
        );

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