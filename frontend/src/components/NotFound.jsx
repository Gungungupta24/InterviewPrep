import { Link } from "react-router"

const NotFound = () => (
    <main className="loading-screen">
        <p className="not-found__code">404</p>
        <h1>This page doesn't exist.</h1>
        <Link to="/" className="button primary-button">Back to home</Link>
    </main>
)

export default NotFound
