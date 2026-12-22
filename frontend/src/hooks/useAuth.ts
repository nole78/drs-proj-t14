import { useMutation } from "@tanstack/react-query";
import { useSession } from "./useSession";
import { login, refreshToken, register } from "../api/auth";

export function useLogin() {
    const session = useSession()
    return useMutation({
        mutationFn: login,
        onSuccess: (data) => {
            session.login(data.access_token)
        }
    })
}

// After a role change: the backend already checks the new role, the old token still carries the old one
export function useRefreshToken() {
    const session = useSession()
    return useMutation({
        mutationFn: refreshToken,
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
