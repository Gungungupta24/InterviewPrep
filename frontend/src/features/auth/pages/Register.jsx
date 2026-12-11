import { useState } from 'react'
import { useNavigate, Link, Navigate } from 'react-router'
import { useAuth } from '../hooks/useAuth'
import "../auth.form.scss"
import PasswordInput from '../components/PasswordInput'

const MIN_PASSWORD = 6

const Register = () => {
  const navigate = useNavigate()
  const { user, handleRegister } = useAuth()

  const [ username, setUsername ] = useState("")
  const [ email, setEmail ] = useState("")
  const [ password, setPassword ] = useState("")
  const [ error, setError ] = useState("")
  const [ submitting, setSubmitting ] = useState(false)

  if (user) return <Navigate to='/' replace />

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    if (password.length < MIN_PASSWORD) {
      setError(`Password must be at least ${MIN_PASSWORD} characters.`)
      return
    }
    setSubmitting(true)
    const message = await handleRegister({ username, email, password })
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
          <h1>Create your account</h1>
          <p className="auth-subtitle">Get AI interview plans tailored to each job.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label htmlFor="username">Username</label>
            <input
              value={username}
              onChange={(e) => { setUsername(e.target.value) }}
              type="text" id="username" name='username' autoComplete="username" required
              placeholder='Choose a username' />
          </div>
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
              id="password" name='password' autoComplete="new-password" required
              placeholder={`At least ${MIN_PASSWORD} characters`} />
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}

          <button disabled={submitting} className='button primary-button'>{submitting ? "Creating account..." : "Create account"}</button>
        </form>

        <p className="auth-switch">Already have an account? <Link to={"/login"}>Log in</Link></p>
      </div>
    </main>
  )
}

export default Register
