import { useState } from "react"

/** Password field with a show/hide toggle. Extra props go to the <input>. */
const PasswordInput = (props) => {
    const [ visible, setVisible ] = useState(false)

    return (
        <div className="password-field">
            <input {...props} type={visible ? "text" : "password"} />
            <button
                type="button"
                className="password-field__toggle"
                onClick={() => setVisible(v => !v)}
                aria-label={visible ? "Hide password" : "Show password"}>
                {visible ? "Hide" : "Show"}
            </button>
        </div>
    )
}

export default PasswordInput
