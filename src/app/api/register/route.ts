import jwt from "jsonwebtoken";

import { ApiResponse } from "@/src/@types/ApiResponse";
import { db } from "@/src/db";
import { insertRegisteredAppType, registeredApp } from "@/src/db/schema/registered";
import { registeredApiSchema, registeredApiType } from "@/src/zod/controlLogin";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { sessions, SessionsInsert } from "@/src/db/schema/sessions";
import { cookiesKeys } from "@/src/utils/cookieskeys";

export async function POST(req: Request) {
    try {
        const firmToken = process.env.FIRM_TOKEN!;
        const cookieStore = await cookies();
        const body = await req.json();
        console.log("QUESTO BODY ARRIVA COME? ", body);
        const bodyParsed = registeredApiSchema.parse(body);

        if (!bodyParsed) return Response.json({
            success: false,
            message: "I dati non corrispondono al tipo previsto per effettuare il login",
            data: JSON.stringify(bodyParsed),
            status: 404,
        }, { status: 404 });

        const findUser = await db
            .select()
            .from(registeredApp)
            // .where(eq(registeredApp.user_name, bodyParsed.user.user_name))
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

        // const token = jwt.sign(
        //     { email: bodyParsed.user.user_name },
        //     firmToken,
        //     {
        //         expiresIn: 60 * 60 * 24,
        //     }
        // );

        // cookieStore.set(
        //     cookiesKeys.loginKey,
        //     bodyParsed.tk.hash,
        //     {
        //         maxAge: 60 * 60 * 24,
        //         httpOnly: true,
        //         path: "/",
        //         expires: new Date(Date.now() + 60 * 60 * 24 * 1000),
        //         sameSite: "lax",
        //     }
        // );

        // const completeUser: insertRegisteredAppType = {
        //     ...bodyParsed.user,
        //     name: bodyParsed.user.nome,
        //     id: token,
        //     created_at: new Date(),
        //     token: bodyParsed.tk.hash,
        // }
        // const sessionObject: SessionsInsert = {
        //     id: token,
        //     email: bodyParsed.user.user_name,
        //     token_hash: bodyParsed.tk.hash,
        //     user_id: bodyParsed.tk.raw,
        //     expires_at: 1000 * 60 * 5,
        // }

        // await db
        //     .insert(registeredApp)
        //     .values(completeUser);

        // await db
        //     .insert(sessions)
        //     .values(sessionObject)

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
        const mxs = error instanceof Error ? error.message : error;
        const cause = error instanceof Error ? error.name : error;
        const response: ApiResponse<null> = {
            success: false,
            message: JSON.stringify(`C'è un errore captato ${mxs}, ${cause}`),
            data: null,
            status: 500
        };

        return Response.json(
            response,
            { status: 500 }
        );
    }
};