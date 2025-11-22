import React, { useContext, useState, useEffect } from 'react'
import { UserContext } from '../context/user.context'
import axios from "../config/axios"
import { useNavigate } from 'react-router-dom'

const Home = () => {

    const { user, setUser } = useContext(UserContext)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [projectName, setProjectName] = useState("")
    const [project, setProject] = useState([])

    const navigate = useNavigate()

    function handleLogout() {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        setUser(null)
        navigate('/login')
    }

    function createProject(e) {
        e.preventDefault();
        if (!projectName) return;

        axios.post('/projects/create', {
            name: projectName,
        })
            .then((res) => {
                console.log('Project created:', res.data);
                // Add new project to the list
                setProject([...project, res.data.project]);
                // Clear the input
                setProjectName("");
                // Close modal
                setIsModalOpen(false);
            })
            .catch((error) => {
                console.error('Error creating project:', error.response?.data || error.message);
                alert('Failed to create project. Please try again.');
            });
    }

    useEffect(() => {
        axios.get('/projects/all').then((res) => {
            setProject(res.data.projects)

        }).catch(err => {
            console.log(err)
        })

    }, [])

    return (
        <main className='p-4 bg-[#050805] text-[#d1f7c4] min-h-screen'>
            <div className="flex justify-between items-center mb-4">
                <h1 className="text-2xl font-bold text-[#7CFFA1]">Welcome back, {user?.email || 'User'}</h1>
                <button 
                    onClick={handleLogout}
                    className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 flex items-center gap-2"
                >
                    <i className="ri-logout-box-line"></i>
                    Logout
                </button>
            </div>
            <div className="projects flex flex-wrap gap-3">
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="project p-4 border border-[#133113] bg-[#0a0f0a] rounded-md hover:bg-[#0d140d]">
                    New Project
                    <i className="ri-link ml-2"></i>
                </button>

                {
                    project.map((project) => (
                        <div key={project._id}
                            onClick={() => {
                                navigate(`/project`, {
                                    state: { project }
                                })
                            }}
                            className="project flex flex-col gap-2 cursor-pointer p-4 border border-[#133113] bg-[#0a0f0a] rounded-md min-w-52 hover:bg-[#0d140d]">
                            <h2
                                className='font-semibold text-[#7CFFA1]'
                            >{project.name}</h2>

                            <div className="flex gap-2">
                                <p> <small> <i className="ri-user-line"></i> Collaborators</small> :</p>
                                {project.users.length}
                            </div>

                        </div>
                    ))
                }


            </div>

            {isModalOpen && (
                <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50">
                    <div className="bg-[#0a0f0a] border border-[#133113] text-[#d1f7c4] p-6 rounded-md shadow-md w-1/3">
                        <h2 className="text-xl mb-4 scanline">Create New Project</h2>
                        <form onSubmit={createProject}>
                            <div className="mb-4">
                                <label className="block text-sm font-medium">Project Name</label>
                                <input
                                    onChange={(e) => setProjectName(e.target.value)}
                                    value={projectName}
                                    type="text" className="mt-1 block w-full p-2 border border-[#133113] rounded-md bg-[#0d140d]" required />
                            </div>
                            <div className="flex justify-end">
                                <button type="button" className="mr-2 px-4 py-2 bg-[#0d140d] border border-[#133113] rounded-md" onClick={() => setIsModalOpen(false)}>Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-[#0f3d0f] text-[#d1f7c4] rounded-md hover:bg-[#145214]">Create</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}


        </main>
    )
}

export default Home