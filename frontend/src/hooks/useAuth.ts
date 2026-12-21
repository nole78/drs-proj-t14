import { useMutation } from "@tanstack/react-query";
import { useSession } from "./useSession";
import { login, register } from "../api/auth";

export function useLogin() {
    const session = useSession()
    return useMutation({
        mutationFn: login,
        onSuccess: (data) => {
            session.login(data.access_token)
        }
    })
}

export function useRegister() {
    const session = useSession()
    return useMutation({
        mutationFn: register,
        onSuccess: (data) => {
            session.login(data.access_token)
        }
    })
}
