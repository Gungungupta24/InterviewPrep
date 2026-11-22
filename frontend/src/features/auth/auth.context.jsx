import {createContext, useState} from "react";

export const AuthContext = createContext()

export const AuthProvider = ({children}) =>{
    const [user, setuser] = useState(null)
    const [loading, setloading] = useState(false)

    return(
        <AuthContext.Provider value = {{user,setUser,loading,setLoading}}
        >
            {children}
        </AuthContext.Provider>
    )
} 