import { useState } from 'react'
import { useNavigate, Link, Navigate } from 'react-router'
import "../auth.form.scss"
import { useAuth } from '../hooks/useAuth'
import PasswordInput from '../components/PasswordInput'

const Login = () => {
  const { user, handleLogin } = useAuth()
  const navigate = useNavigate()

  const [ email, setEmail ] = useState("")
  const [ password, setPassword ] = useState("")
  const [ error, setError ] = useState("")
  const [ submitting, setSubmitting ] = useState(false)

  // Already signed in: skip the form.
  if (user) return <Navigate to='/' replace />

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setSubmitting(true)
    const message = await handleLogin({ email, password })
    setSubmitting(false)
    if (message) {
      setError(message)
      return
    }
    navigate('/')
  }

  return (
    <main className="auth-page">
      <div className="form-container">
        <Link to="/" className="auth-brand">Interview<span className="highlight">Prep</span></Link>
        <div>
          <h1>Welcome back</h1>
          <p className="auth-subtitle">Log in to see your interview plans.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label htmlFor="email">Email</label>
            <input
              value={email}
              onChange={(e) => { setEmail(e.target.value) }}
              type="email" id="email" name='email' autoComplete="email" required
              placeholder='you@example.com' />
          </div>
          <div className="input-group">
            <label htmlFor="password">Password</label>
            <PasswordInput
              value={password}
              onChange={(e) => { setPassword(e.target.value) }}
              id="password" name='password' autoComplete="current-password" required
              placeholder='Your password' />
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}

          <button disabled={submitting} className='button primary-button'>{submitting ? "Logging in..." : "Log in"}</button>
        </form>

        <p className="auth-switch">Don't have an account? <Link to={"/register"}>Create one</Link></p>
      </div>
    </main>
  )
}

export default Login
