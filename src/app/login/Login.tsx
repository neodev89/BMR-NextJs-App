'use client'

import "@/src/app/globals.css";
import CustomInput from "@/src/ui/components/CustomInput";
import dynamic from "next/dynamic";

import { Path, SubmitHandler, useForm, useWatch } from "react-hook-form";
import { loginSchema, loginSchemaType, registeredApiType } from "@/src/zod/controlLogin";
import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Button, CircularProgress, Typography } from "@mui/material";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { selectRegisteredAppType } from "@/src/db/schema/registered";
import { useTotalCustomMutation } from "@/src/tanstack/api/useTotalMutation";
import { ResponseApiSessionToken } from "@/src/zod/sessionsSchema";
import { ApiResponse } from "@/src/@types/ApiResponse";

const LazyGlobalWrapper = dynamic(() => import("@/src/ui/globalWrapper/GlobalWrapper"), {
    ssr: false,
});

export default function LoginComponent() {
    const { control, reset, setValue, handleSubmit } = useForm<loginSchemaType>({
        defaultValues: {
            user_name: "",
            password: "",
            nome: "",
        },
        resolver: zodResolver(loginSchema),
    });

    const user_name = useWatch({
        control,
        name: "user_name",
    });
    const router = useRouter();
    const [isRegister, setIsRegister] = useState<boolean>(false);
    const [isAlert, setIsAlert] = useState<boolean>(false);
    const [apiMxg, setApiMxg] = useState<string>("");
    const [loadingApi, setLoadingApi] = useState<boolean>(false);

    const login = useTotalCustomMutation<loginSchemaType, { user: registeredApiType["user"], tkn: registeredApiType["tk"] } | null | undefined>({
        mutationKey: ["login-key-mutation"],
    });
    const registering = useTotalCustomMutation<registeredApiType, { user: registeredApiType["user"], tkn: registeredApiType["tk"] } | null | undefined>({
        mutationKey: ["registering-session-user"],
    });
    const rigeneraToken = useTotalCustomMutation<string, string>({
        mutationKey: ["rigenera-token-login"],
    });

    const handleResetField = useCallback(() => {
        reset({
            user_name: "",
            password: "",
            nome: "",
        });
    }, [reset]);

    const handleResetFieldAndBack = useCallback(() => {
        reset({
            user_name: "",
            password: "",
            nome: "",
        });
        setIsRegister(false);
    }, [reset]);

    const name = useWatch({
        control,
        name: "nome",
    });
    console.log("IL WATCH DI RHF STA VISUALIZZANDO: ", name);

    const deleteItem = (name: Path<loginSchemaType>) => {
        setValue(name, "");
    };

    const handleSubmitFormApi: SubmitHandler<loginSchemaType> = async (data) => {
        try {

            const result = await login.mutateAsync({
                url: "login",
                method: "POST",
                body: data,
            });
            console.log(result.status);
            if (result.status === 200 && result.res.data) {
                console.log("Ci sono sia i dati che il name", result.res);
                router.push(`/${data.nome}/dashboard`);
            }
            if (result.status === 401 || result.status === 404) {
                console.log(result.res.message);
                setApiMxg(result.res.message);
                console.log(result.res.message);
                setIsAlert(true);
                router.push("/login");
            }
            if (result.status === 400) {
                setIsAlert(false);
                setApiMxg(result.res.message);
                console.log(result.res.message);
                setIsRegister(true);
            }

        } catch (error: unknown) {
            const mxg = error instanceof Error ? error.message : error;
            console.log("Errore nella chiamata API ", mxg);
        }
    }

    const handleSubmitRegister: SubmitHandler<loginSchemaType> = async (data) => {
        try {
            // const apiPy = process.env.NEXT_PUBLIC_URL_API_PY || "http://127.0.0.1:8002";
            // const resToken = await fetch(`${apiPy}/api/login-session-user`, {
            //     headers: {
            //         "Content-Type": "application/json"
            //     },
            //     method: 'POST',
            // });
            // if (!resToken) return;
            // const token = await resToken.json();
            // // console.log("I DATI DI FASTAPI SONO: ", token);
            // const parsedToken = ResponseApiSessionToken.parse(token);
            // if (!parsedToken) {
            //     router.push("/");
            //     return;
            // };
            // console.log("DATI RESTITUITI DA FASTAPI: ", parsedToken);
            const result = await registering.mutateAsync({
                url: "register",
                body: {
                    user: data,
                    tk: {
                        raw: "",
                        hash: "",
                    }
                },
            });
            if (!result.res.data) {
                setApiMxg("Nessun dato è stato ottenuto dall'API!");
            }
            // console.log("I DATI DELLA API SONO: ", result.res.data);
            // if (result.res.status === 200 && data.name !== "") {
            //     router.push(`/${data.name}/dashboard`);
            //     setIsRegister(false);
            // }
            // if (result.status === 401) {
            //     setIsAlert(true);
            //     setApiMxg(result.res.message);
            // }

            setApiMxg(result.res.message);
        } catch (error: Error | unknown) {
            const mxg = error instanceof Error ? error.message : error;
            console.log("Errore nella chiamata API ", mxg);
        }
    }

    const handleToken = async () => {
        setLoadingApi(true);
        try {
            const result = await rigeneraToken.mutateAsync({
                url: "cookies",
                method: "PUT",
                body: user_name,
            });

            if (result.status === 404 || result.status === 500) {
                setLoadingApi(false);
            };
            router.push(`${name}/dashboard`);
        } catch (error) {
            console.log("Errore nella PUT: ", error);
            setLoadingApi(false);
            return;
        }
    }

    return (
        <LazyGlobalWrapper>
            {
                loadingApi ? (
                    <CircularProgress />
                ) : (
                    <>
                        {
                            (login.isPending) ? (
                                <div className="relative flex flex-row flex-1 min-h-full w-full justify-center items-center">
                                    <CircularProgress size={50} />
                                </div>
                            ) : (
                                <div className="relative flex flex-1 min-h-full w-full">
                                    {
                                        login.isError ? (
                                            <Typography variant="h3" color="error">
                                                {apiMxg}
                                            </Typography>
                                        ) : (
                                            <div className="container_form">
                                                <form className="form">
                                                    <div className="inner_form">
                                                        {/** Qui andrà il modulo */}
                                                        <CustomInput
                                                            control={control}
                                                            name="user_name"
                                                            deleteItem={deleteItem}
                                                            label="email"
                                                            type="email"
                                                            placeholder="email"
                                                        />
                                                        <CustomInput
                                                            control={control}
                                                            name="password"
                                                            deleteItem={deleteItem}
                                                            label="password"
                                                            type="password"
                                                            placeholder="password"
                                                        />
                                                        <CustomInput
                                                            control={control}
                                                            name="nome"
                                                            deleteItem={deleteItem}
                                                            label="name"
                                                            type="text"
                                                            placeholder="name"
                                                        />
                                                        {
                                                            isAlert &&
                                                            (
                                                                <>
                                                                    <Alert severity="error">{apiMxg}</Alert>
                                                                    <Button
                                                                        type="button"
                                                                        color="error"
                                                                        variant="contained"
                                                                        sx={{
                                                                            height: "2.5rem",
                                                                            maxWidth: "80%",
                                                                        }}
                                                                        onClick={handleToken}
                                                                    >
                                                                        Rigenera token
                                                                    </Button>
                                                                </>
                                                            )
                                                        }
                                                    </div>
                                                    <div className="relative flex flex-row justify-between h-24 w-full">
                                                        {/** qui il submit */}
                                                        {isRegister ? (
                                                            <div className="relative flex flex-row justify-between items-center min-h-20 h-auto gap-2 flex-wrap w-full">
                                                                <Button
                                                                    type="button"
                                                                    onClick={handleResetFieldAndBack}
                                                                    sx={{ height: "3.5rem", width: "11rem", border: "1px solid #7f22fe", color: "a260ff" }}
                                                                >
                                                                    Cancella campi
                                                                </Button>
                                                                <Button
                                                                    type="submit"
                                                                    variant="outlined"
                                                                    onClick={handleSubmit(handleSubmitRegister)}
                                                                    sx={{
                                                                        height: "3.5rem", width: "10rem",
                                                                        color: "#7f22fe"
                                                                    }}
                                                                >
                                                                    Registrati
                                                                </Button>
                                                                <Alert severity="error">{apiMxg}</Alert>
                                                            </div>
                                                        ) : (
                                                            <>
                                                                <Button
                                                                    type="button"
                                                                    onClick={handleResetField}
                                                                    sx={{ height: "3.5rem", width: "11rem", border: "1px solid #7f22fe", color: "#7f22fe" }}
                                                                >
                                                                    <span className="text-base font-bold">Cancella campi</span>
                                                                </Button>
                                                                <Button
                                                                    type="submit"
                                                                    variant="contained"
                                                                    onClick={handleSubmit(handleSubmitFormApi)}
                                                                    sx={{ height: "3.5rem", width: "8rem", backgroundColor: "#7f22fe", color: "white" }}
                                                                >
                                                                    Invia
                                                                </Button>
                                                            </>
                                                        )}
                                                    </div>
                                                </form>
                                            </div>
                                        )
                                    }
                                </div>
                            )
                        }
                    </>
                )
            }
        </LazyGlobalWrapper>
    )
}