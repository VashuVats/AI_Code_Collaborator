import React, { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UserContext } from '../context/user.context'

const UserAuth = ({ children }) => {

    const { user, loading: contextLoading } = useContext(UserContext)
    const [loading, setLoading] = useState(true)
    const token = localStorage.getItem('token')
    const navigate = useNavigate()




    useEffect(() => {
        // Wait for context to finish loading
        if (contextLoading) {
            return;
        }
        
        if (!token || !user) {
            navigate('/login')
        } else {
            setLoading(false)
        }
    }, [token, user, navigate, contextLoading])


    if (loading) {
        return <div>Loading...</div>
    }


    return (
        <>
            {children}
        </>
    )
}

export default UserAuth