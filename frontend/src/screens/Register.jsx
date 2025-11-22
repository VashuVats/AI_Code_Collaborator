import React, { useState, useContext } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { UserContext } from '../context/user.context'
import axios from '../config/axios'

const Register = () => {

    const [ email, setEmail ] = useState('')
    const [ password, setPassword ] = useState('')

    const { setUser } = useContext(UserContext)

    const navigate = useNavigate()


    function submitHandler(e) {

        e.preventDefault()

        axios.post('/users/register', {
            email,
            password
        }).then((res) => {
            console.log(res.data)
            localStorage.setItem('token', res.data.token)
            localStorage.setItem('user', JSON.stringify(res.data.user))
            setUser(res.data.user)
            navigate('/')
        }).catch((err) => {
            console.error('Registration error:', err);
            const errorMessage = err.response?.data?.errors || err.response?.data?.error || err.message || 'Registration failed';
            alert(errorMessage);
        })
    }


    return (
        <div className="min-h-screen flex items-center justify-center bg-[#050805]">
            <div className="bg-[#0a0f0a] border border-[#133113] p-8 rounded-lg shadow-lg w-full max-w-md text-[#d1f7c4]">
                <h2 className="text-2xl font-bold mb-6 scanline">Register</h2>
                <form
                    onSubmit={submitHandler}
                >
                    <div className="mb-4">
                        <label className="block mb-2" htmlFor="email">Email</label>
                        <input
                            onChange={(e) => setEmail(e.target.value)}
                            type="email"
                            id="email"
                            className="w-full p-3 rounded bg-[#0d140d] border border-[#133113] focus:outline-none focus:ring-1 focus:ring-[#1f5c1f]"
                            placeholder="Enter your email"
                        />
                    </div>
                    <div className="mb-6">
                        <label className="block mb-2" htmlFor="password">Password</label>
                        <input
                            onChange={(e) => setPassword(e.target.value)}
                            type="password"
                            id="password"
                            className="w-full p-3 rounded bg-[#0d140d] border border-[#133113] focus:outline-none focus:ring-1 focus:ring-[#1f5c1f]"
                            placeholder="Enter your password"
                        />
                    </div>
                    <button
                        type="submit"
                        className="w-full p-3 rounded bg-[#0f3d0f] text-[#d1f7c4] hover:bg-[#145214] focus:outline-none"
                    >
                        Register
                    </button>
                </form>
                <p className="mt-4">
                    Already have an account? <Link to="/login" className="text-[#7CFFA1] hover:underline">Login</Link>
                </p>
            </div>
        </div>
    )
}

export default Register