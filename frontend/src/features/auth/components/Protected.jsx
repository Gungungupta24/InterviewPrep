import { useAuth } from "../hooks/useAuth";
import { Navigate } from "react-router";

const Protected = ({ children }) => {
  const { loading, user } = useAuth()

  if (loading) {
    return (
      <main className="loading-screen">
        <span className="spinner" aria-hidden="true" />
        <h1>Checking your session...</h1>
      </main>
    )
  }

  if (!user) {
    return <Navigate to={'/login'} replace />
  }

  return children
}

export default Protected
