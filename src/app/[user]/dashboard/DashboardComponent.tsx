'use client'

import GlobalWrapper from "@/src/ui/globalWrapper/GlobalWrapper";
import BasicMenu from "@/src/ui/components/menu/Menu";
import calcBmr from "@/src/formule/calcBmr";
import CustomInput from "@/src/ui/components/CustomInput";
import CloseIcon from '@mui/icons-material/Close';

import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Box, Button, IconButton, Snackbar, Typography } from "@mui/material";
import { blue } from "@mui/material/colors";
import { useEffect, useState } from "react";
import { Path, useForm, useWatch } from "react-hook-form";
import { useCustomDeleteMutation } from "@/src/tanstack/api/useDelete";
import { useRouter } from "next/navigation";
import { bmrSchema, bmrType, userBmrDbType } from "@/src/zod/userBmrSchema";
import { usePostCM } from "@/src/tanstack/api/usePost";
import { ApiResponse } from "@/src/@types/ApiResponse";
import { useGet } from "@/src/tanstack/api/useGet";


export default function DashboardComponent() {
    const NEXT_PUBLIC_API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api";
    console.log("Cosa contiene l'URL delle API: ", NEXT_PUBLIC_API_URL);

    const defaultState = {
        height: "",
        weight: "",
        age: "",
    };
    const [gender, setGender] = useState<"M" | "F">("M");
    const [selectActivity, setSelectActivity] = useState<"Sedentario" | "Leggermente attivo" | "Moderatamente attivo" | "Molto attivo" | "Atleta">("Sedentario");
    const [bmr, setBmr] = useState<string>("0");
    const [msgCalcBmr, setMsgCalcBmr] = useState<string>("");
    const [openSnack, setOpenSnack] = useState(false);
    const [severityAlert, setSeverityAlert] = useState<boolean>(false);


    const { data: responseCookie } = useGet<string>({
        key: ["get-user-cookie"],
        url: `${NEXT_PUBLIC_API_URL}/cookies`
    });

    const { control, setValue, reset } = useForm<bmrType>({
        defaultValues: defaultState,
        resolver: zodResolver(bmrSchema),
    });

    const router = useRouter();

    const escape = useCustomDeleteMutation<string, void>({ mutationKey: ["escape-delete-cookies"] });
    const updateBmr = usePostCM<bmrType, ApiResponse<userBmrDbType>>({
        mutationKey: ["save-user-bmr"]
    });

    const deleteItem = (name: Path<bmrType>) => {
        setValue(name, "");
    };

    const height = useWatch({
        control,
        name: "height"
    });
    const weight = useWatch({
        control,
        name: "weight"
    });
    const age = useWatch({
        control,
        name: "age"
    });

    const handleGender = () => {
        setGender(prev => prev === "M" ? "F" : "M");
    };

    const values = useWatch({
        control,
    });

    const hasInvalidFields = values ? Object.values(values).some(v => {
        const s = String(v).trim();
        // 1. Controlla se è vuoto
        if (s === "") return true;
        // 2. Controlla se NON è un numero valido (solo cifre, una virgola o un punto)
        const isValidNumber = /^[0-9]+([.,][0-9]+)?$/.test(s);
        return !isValidNumber;
    }) : false;

    // variante con every()
    const areAllFieldsValid = values ? Object.values(values).every(v => {
        const s = String(v).trim();
        // Il campo è OK solo se NON è vuoto E se è un numero valido
        return s !== "" && /^[0-9]+([.,][0-9]+)?$/.test(s);
    }) : false;

    const handleCalculated = async () => {
        try {
            const res = calcBmr({ height, weight, age, selectActivity, gender });
            console.log(`Calcolo eseguito su gender ${gender}: `, res);
            if (res === 0) {
                setBmr("0");
            }
            setBmr((res).toFixed(2));
            if (responseCookie !== undefined && responseCookie.data !== null) {
                const updateValueUser = await updateBmr.mutateAsync({
                    url: `${NEXT_PUBLIC_API_URL}/save-bmr`,
                    body: {
                        height,
                        weight,
                        age,
                        activity: selectActivity,
                        gender,
                        bmr: (res).toFixed(2),
                        token: responseCookie.data
                    }
                });
                if (updateValueUser.status === 500 || updateValueUser.status == 409 || updateValueUser.status === 404) {
                    setMsgCalcBmr(updateValueUser.message);
                    setSeverityAlert(updateValueUser.success);
                };
                setMsgCalcBmr(updateValueUser.message);
                setOpenSnack(updateValueUser.success);
                setSeverityAlert(updateValueUser.success);
            }
            return null
            
        } catch (error: Error | unknown) {
            console.log("Errore nella chiamata API: ", error instanceof Error ? error.message : error);
        }
    };

    useEffect(() => {
        console.log("Il messaggio dell'API salvataggio dati BMR dice: ", msgCalcBmr);
    }, [msgCalcBmr]);

    const handleResetBmr = () => {
        setBmr("0");
        reset({
            height: "",
            weight: "",
            age: ""
        });
        setSelectActivity("Sedentario");
    };

    const handleEsc = async () => {
        try {
            const res = await escape.mutateAsync({
                url: `${NEXT_PUBLIC_API_URL}/cookies`,
            });
            if (res.status === 500) return;
            router.push("/login");
        } catch (error) {
            console.log("Errore nella DELETE: ", error);
            return;
        }
    }

    const activities: Array<"Sedentario" | "Leggermente attivo" | "Moderatamente attivo" | "Molto attivo" | "Atleta"> = [
        "Sedentario",
        "Leggermente attivo",
        "Moderatamente attivo",
        "Molto attivo",
        "Atleta",
    ];

    return (
        <GlobalWrapper>
            <div className="dashboard">
                <div className="relative flex flex-row h-max bg-transparent w-full">
                    <Button
                        type="button"
                        variant="contained"
                        onClick={handleEsc}
                        sx={{
                            height: "2.5rem",
                            maxWidth: "12rem",
                            backgroundColor: "#7f22fe",
                        }}
                    >
                        Indietro
                    </Button>
                </div>
                <div className="bmr">
                    {/** Qui andranno due tabelle sulla riga identica */}
                    <div className="cards gradient-border">
                        <div className="subcards">
                            <div className="title_cards">
                                <p>BMR</p>
                            </div>
                            <form className="relative flex flex-row h-auto w-full">
                                <div className="body_cards">
                                    <CustomInput
                                        control={control}
                                        name={"height"}
                                        deleteItem={deleteItem}
                                        placeholder="height in cm"
                                    />
                                    <CustomInput
                                        control={control}
                                        name={"weight"}
                                        deleteItem={deleteItem}
                                        placeholder="weight in kg es 90.5"
                                        inputMode="decimal"
                                    />
                                    <CustomInput
                                        control={control}
                                        name={"age"}
                                        deleteItem={deleteItem}
                                        placeholder="age"
                                    />
                                    <Box sx={{
                                        position: "relative",
                                        display: "flex",
                                        flexDirection: "row",
                                        width: "100%",
                                        height: "auto",
                                        justifyContent: "space-between",
                                    }}>
                                        <BasicMenu items={activities} value={selectActivity} setValue={setSelectActivity} />
                                        <Box sx={{
                                            position: "relative",
                                            display: "flex",
                                            height: "100%",
                                            width: "50%",
                                            justifyContent: "center",
                                            alignItems: "center",
                                        }}>
                                            <Typography variant={'body1'} sx={{
                                                color: "white",
                                                fontWeight: 500,
                                                textAlign: "center",
                                            }}>
                                                {selectActivity}
                                            </Typography>
                                        </Box>
                                    </Box>
                                    <Box sx={{
                                        position: "relative",
                                        display: "flex",
                                        height: "auto",
                                        width: "100%",
                                        justifyContent: "center",
                                        alignItems: "center",
                                    }}>
                                        <Button
                                            type="button"
                                            variant="outlined"
                                            disabled={!areAllFieldsValid}
                                            sx={{
                                                height: "2.5rem",
                                                maxWidth: "80%",
                                                borderRadius: 2,
                                                // Stile normale
                                                border: "1px solid #7f22fe",
                                                boxShadow: "0 0 30px rgba(138, 43, 226, 0.4)",
                                                color: "#b385f7",
                                                // Stile quando è disabilitato (opzionale, per evitare che MUI lo faccia grigio)
                                                "&.Mui-disabled": {
                                                    border: "1px solid #7f22fe",
                                                    opacity: 0.5,
                                                    color: "#b385f7",
                                                    boxShadow: "none",
                                                }
                                            }}
                                            onClick={handleCalculated}
                                        >
                                            Calcola
                                        </Button>
                                    </Box>
                                    <Box sx={{
                                        position: "relative",
                                        display: "flex",
                                        height: "auto",
                                        width: "100%",
                                        justifyContent: "center",
                                        alignItems: "center",
                                    }}>
                                        {bmr}
                                        {(bmr !== "0" || !bmr || !hasInvalidFields) && <IconButton
                                            onClick={handleResetBmr}
                                        >
                                            <CloseIcon color="error" />
                                        </IconButton>}
                                    </Box>
                                </div>
                            </form>
                            <div className="footer_cards">
                                <Button
                                    type="button"
                                    sx={{
                                        height: "2.5rem",
                                        maxWidth: "80%",
                                        backgroundColor: `${gender === "M" ? blue[900] : "#7a25f9"}`
                                    }}
                                    variant="contained"
                                    onClick={handleGender}>
                                    Scegli il genere {gender}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
                <div>
                    <Snackbar
                        open={openSnack}
                        autoHideDuration={3000}
                        onClose={() => setOpenSnack(false)}
                        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
                    >
                        <Alert
                            onClose={() => setOpenSnack(false)}
                            severity={severityAlert ? "success" : "error"}
                            variant="filled"
                            sx={{ width: "100%" }}
                        >
                            {msgCalcBmr}
                        </Alert>
                    </Snackbar>

                </div>
            </div>
        </GlobalWrapper>
    )
};