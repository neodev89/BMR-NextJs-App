import { NetworkMode } from "@tanstack/react-query";
import { Method } from "axios";

interface MutationProps<T> {
    url: string;
    body?: T | null;
    retry?: number;
    method?: Method;
    invalidateKeys?: string[];
    pathSuccess?: string;
    pathErrorCredential?: string;
    pathError?: string;
}

interface hookProps {
    mutationKey: string[];
    retry?: number;
    networkMode?: NetworkMode | undefined;
    gcTime?: number;
    description?: string;
}

export type {
    MutationProps,
    hookProps
}