import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL;

export const SignUp = () => {
    const [name, setName] = useState("")
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [error, setError] = useState("")
    const navigate = useNavigate()

    const collectData = async() => {
        setError("")
        try {
            const response = await fetch(`${API_URL}/api/auth/signup`, {
                method: "POST",
                body: JSON.stringify({name, email, password}),
                headers : { 'Content-Type' : 'application/json' },
            })
            const result = await response.json()
            if (response.ok && result.token) {
                localStorage.setItem("token", result.token)
                localStorage.setItem("user", JSON.stringify(result.user))
                navigate("/")
            } else {
                setError(result.message || "Could not sign up")
            }
        } catch {
            setError("Could not reach the server")
        }
    }

  return (
    <div className='flex flex-col items-center pt-40 bg-[#151515] h-[100vh] text-white'>
        <h3 className='text-2xl text-[#D9B26F] ' >Register/Sign Up</h3>
        <input className='inputBox' type='text' value={name} onChange={(e) => setName(e.target.value)} placeholder='Enter your good name'  />
        <input className='inputBox' type='text' value={email} onChange={(e) => setEmail(e.target.value)} placeholder='Enter Email'  />
        <input className='inputBox' type='password' value={password} onChange={(e) => setPassword(e.target.value)} placeholder='Enter Password'  />
        {error && <p className='text-red-400'>{error}</p>}
        <button className='loginBtn' onClick={collectData}>Register</button>
    </div>
  )
}

export default SignUp