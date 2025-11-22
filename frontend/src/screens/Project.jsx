import React, { useState, useEffect, useContext, useRef } from 'react'
import { UserContext } from '../context/user.context'
import { useLocation } from 'react-router-dom'
import axios from '../config/axios'
import { initializeSocket, receiveMessage, sendMessage } from '../config/socket'
import Markdown from 'markdown-to-jsx'
import { getWebContainer } from '../config/webContainers'
import LoadingSpinner from '../components/LoadingSpinner'
import { getDefaultFileTree, getFileTemplate } from '../config/defaultTemplates'


function SyntaxHighlightedCode(props) {
    const ref = useRef(null)

    React.useEffect(() => {
        if (ref.current && props.className?.includes('lang-') && window.hljs) {
            window.hljs.highlightElement(ref.current)

            // hljs won't reprocess the element unless this attribute is removed
            ref.current.removeAttribute('data-highlighted')
        }
    }, [ props.className, props.children ])

    return <code {...props} ref={ref} />
}


const Project = () => {

    const location = useLocation()

    const [ isSidePanelOpen, setIsSidePanelOpen ] = useState(false)
    const [ isModalOpen, setIsModalOpen ] = useState(false)
    const [ selectedUserId, setSelectedUserId ] = useState(new Set()) // Initialized as Set
    const [ project, setProject ] = useState(location.state.project)
    const [ message, setMessage ] = useState('')
    const { user } = useContext(UserContext)
    const messageBox = React.createRef()

    const [ users, setUsers ] = useState([])
    const [ messages, setMessages ] = useState([]) // New state variable for messages
    const [ fileTree, setFileTree ] = useState({})

    const [ currentFile, setCurrentFile ] = useState(null)
    const [ openFiles, setOpenFiles ] = useState([])

    const [ webContainer, setWebContainer ] = useState(null)
    const [ iframeUrl, setIframeUrl ] = useState(null)

    const [ runProcess, setRunProcess ] = useState(null)
    const [ isCreatingFile, setIsCreatingFile ] = useState(false)
    const [ newFileName, setNewFileName ] = useState('')
    const [ isRunning, setIsRunning ] = useState(false)
    const [ isSaving, setIsSaving ] = useState(false)
    const [ isLoadingProject, setIsLoadingProject ] = useState(true)
    const [ saveStatus, setSaveStatus ] = useState('') // 'saving', 'saved', 'error'

    function createNewFile() {
        if (!newFileName) return;
        
        const newFileTree = {
            ...fileTree,
            [newFileName]: {
                file: {
                    contents: getFileTemplate(newFileName)
                }
            }
        }
        
        setFileTree(newFileTree)
        setCurrentFile(newFileName)
        setOpenFiles([...new Set([...openFiles, newFileName])])
        setNewFileName('')
        setIsCreatingFile(false)
        saveFileTree(newFileTree)
    }

    function deleteFile(fileName) {
        const newFileTree = { ...fileTree }
        delete newFileTree[fileName]
        
        setFileTree(newFileTree)
        
        // Remove from open files
        const newOpenFiles = openFiles.filter(f => f !== fileName)
        setOpenFiles(newOpenFiles)
        
        // Set current file to the first available file or null
        if (currentFile === fileName) {
            setCurrentFile(newOpenFiles[0] || null)
        }
        
        saveFileTree(newFileTree)
    }

    const handleUserClick = (id) => {
        setSelectedUserId(prevSelectedUserId => {
            const newSelectedUserId = new Set(prevSelectedUserId);
            if (newSelectedUserId.has(id)) {
                newSelectedUserId.delete(id);
            } else {
                newSelectedUserId.add(id);
            }

            return newSelectedUserId;
        });


    }


    function addCollaborators() {

        axios.put("/projects/add-user", {
            projectId: location.state.project._id,
            users: Array.from(selectedUserId)
        }).then(res => {
            console.log(res.data)
            setIsModalOpen(false)

        }).catch(err => {
            console.log(err)
        })

    }

    const send = () => {

        const newMessage = { sender: user, message }
        
        // Send via socket - backend will save to DB
        sendMessage('project-message', {
            message,
            sender: user
        })
        
        // Optimistically update UI
        setMessages(prevMessages => [ ...prevMessages, newMessage ])
        setMessage("")

    }

    function WriteAiMessage(message) {

        const messageObject = JSON.parse(message)

        return (
            <div
                className='overflow-auto bg-[#0a0f0a] text-[#d1f7c4] rounded-sm p-2 border border-[#133113] shadow-[0_0_10px_#0f3d0f]'
            >
                <Markdown
                    children={messageObject.text || ''}
                    options={{
                        overrides: {
                            code: SyntaxHighlightedCode,
                        },
                    }}
                />
                {messageObject.findings && (
                    <div className='mt-2 text-xs'>
                        {messageObject.findings.map(f => (
                            <div key={f.id} className='mb-1 p-2 bg-[#0d140d] border border-[#163816] rounded'>
                                <div className='flex items-center gap-2'>
                                    <span className={`px-2 py-0.5 rounded text-black ${f.severity==='critical'?'bg-red-400':f.severity==='high'?'bg-orange-400':f.severity==='medium'?'bg-yellow-300':'bg-green-300'}`}>{f.severity}</span>
                                    <span className='font-semibold'>{f.title}</span>
                                </div>
                                <div className='opacity-80'>{f.description}</div>
                                {f.recommendation && <div className='mt-1 opacity-90'><span className='text-[#7CFFA1]'>recommendation:</span> {f.recommendation}</div>}
                            </div>
                        ))}
                    </div>
                )}
            </div>)
    }

    useEffect(() => {

        const socket = initializeSocket(project._id)

        if (!webContainer) {
            console.log("🔧 Initializing WebContainer...");
            getWebContainer()
                .then(container => {
                    setWebContainer(container)
                    console.log("✓ WebContainer initialized in Project component")
                })
                .catch(err => {
                    console.error("✗ Failed to start WebContainer:", err)
                    alert('WebContainer failed to initialize. Please check your browser console for details.')
                })
        } else {
            console.log("ℹ️ WebContainer already exists")
        }


        receiveMessage('project-message', data => {

            console.log('📨 Received message:', data)
            
            if (data.sender._id == 'ai') {
                const message = JSON.parse(data.message)

                console.log('🤖 AI Response:', message)

                // If AI provided fileTree updates, merge them with existing files
                if (message.fileTree && Object.keys(message.fileTree).length > 0) {
                    const fixedFiles = Object.keys(message.fileTree)
                    console.log('✓ AI provided fixes for files:', fixedFiles)
                    
                    // Show notification
                    alert(`✅ AI applied automatic fixes to:\n${fixedFiles.join('\n')}\n\nCheck the files to see the changes!`)
                    
                    setFileTree(prevFileTree => {
                        const mergedTree = {
                            ...prevFileTree,
                            ...message.fileTree
                        }
                        
                        // Mount the merged tree to WebContainer
                        webContainer?.mount(mergedTree)
                        
                        return mergedTree
                    })
                } else {
                    console.log('ℹ️ AI response contains no file fixes')
                }
                
                setMessages(prevMessages => [ ...prevMessages, data ])
            } else {
                // Only add message if it's not from current user (avoid duplicate)
                if (data.sender._id !== user._id.toString()) {
                    setMessages(prevMessages => [ ...prevMessages, data ])
                }
            }
        })


        axios.get(`/projects/get-project/${location.state.project._id}`).then(res => {

            console.log(res.data.project)

            setProject(res.data.project)
            let projectFileTree = res.data.project.fileTree || {}
            
            // If fileTree is empty, create default files
            if (Object.keys(projectFileTree).length === 0) {
                projectFileTree = getDefaultFileTree(res.data.project.name || "my-project");
                console.log('📝 Created default files for empty project');
            }
            
            setFileTree(projectFileTree)
            
            // Save initial file tree if it was empty
            if (Object.keys(res.data.project.fileTree || {}).length === 0) {
                axios.put('/projects/update-file-tree', {
                    projectId: res.data.project._id,
                    fileTree: projectFileTree
                }).catch(err => console.error('Failed to save initial file tree:', err));
            }
            
            // Load messages from database
            if (res.data.project.messages && res.data.project.messages.length > 0) {
                setMessages(res.data.project.messages)
            }
            
            setIsLoadingProject(false)
        }).catch(err => {
            console.error('Failed to load project:', err)
            setIsLoadingProject(false)
            alert('Failed to load project. Please try again.')
        })

        axios.get('/users/all').then(res => {

            setUsers(res.data.users)

        }).catch(err => {

            console.log(err)

        })

        // Cleanup on unmount
        return () => {
            console.log("🧹 Cleaning up Project component...");
            
            // Kill running process
            if (runProcess) {
                console.log("Killing running process...");
                runProcess.kill();
            }
            
            // Disconnect socket
            if (socket) {
                console.log("Disconnecting socket...");
                socket.disconnect();
            }
        }

    }, [])

    function saveFileTree(ft) {
        setSaveStatus('saving')
        axios.put('/projects/update-file-tree', {
            projectId: project._id,
            fileTree: ft
        }).then(res => {
            console.log(res.data)
            setSaveStatus('saved')
            setTimeout(() => setSaveStatus(''), 2000)
        }).catch(err => {
            console.log(err)
            setSaveStatus('error')
            setTimeout(() => setSaveStatus(''), 3000)
        })
    }



    // function scrollToBottom() {
    //     messageBox.current.scrollTop = messageBox.current.scrollHeight
    // }

    return (
        <main className='h-screen w-screen flex bg-[#050805] text-[#d1f7c4]'>
            <section className="left relative flex flex-col h-screen min-w-96 bg-[#0a0f0a] border-r border-[#133113]">
                <header className='flex justify-between items-center p-2 px-4 w-full bg-[#0d140d] absolute z-10 top-0 border-b border-[#133113]'>
                    <button className='flex gap-2' onClick={() => setIsModalOpen(true)}>
                        <i className="ri-add-fill mr-1"></i>
                        <p>Add collaborator</p>
                    </button>
                    <button onClick={() => setIsSidePanelOpen(!isSidePanelOpen)} className='p-2'>
                        <i className="ri-group-fill"></i>
                    </button>
                </header>
                <div className="conversation-area pt-14 pb-10 flex-grow flex flex-col h-full relative">

                    <div
                        ref={messageBox}
                        className="message-box p-1 flex-grow flex flex-col gap-1 overflow-auto max-h-full scrollbar-hide">
                        {messages.map((msg, index) => (
                            <div key={index} className={`${msg.sender._id === 'ai' ? 'max-w-80' : 'max-w-52'} ${msg.sender._id == user._id.toString() && 'ml-auto'}  message flex flex-col p-2 bg-[#0d140d] border border-[#133113] w-fit rounded-md shadow-[0_0_6px_#0f3d0f]`}>
                                <small className='opacity-65 text-xs text-[#7CFFA1]'>{msg.sender.email}</small>
                                <div className='text-sm'>
                                    {msg.sender._id === 'ai' ?
                                        WriteAiMessage(msg.message)
                                        : <p>{msg.message}</p>}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="inputField w-full flex absolute bottom-0">
                        <input
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            className='p-2 px-4 border-[#133113] bg-[#0d140d] text-[#d1f7c4] outline-none flex-grow focus:ring-1 focus:ring-[#1f5c1f]' type="text" placeholder='Type @ai to request a security review...' />
                        <button
                            onClick={send}
                            className='px-5 bg-[#0f3d0f] text-[#d1f7c4] hover:bg-[#145214] transition-colors'><i className="ri-send-plane-fill"></i></button>
                    </div>
                </div>
                <div className={`sidePanel w-full h-full flex flex-col gap-2 bg-[#0a0f0a] absolute transition-all ${isSidePanelOpen ? 'translate-x-0' : '-translate-x-full'} top-0`}>
                    <header className='flex justify-between items-center px-4 p-2 bg-[#0d140d] border-b border-[#133113]'>

                        <h1
                            className='font-semibold text-lg'
                        >Collaborators</h1>

                        <button onClick={() => setIsSidePanelOpen(!isSidePanelOpen)} className='p-2'>
                            <i className="ri-close-fill"></i>
                        </button>
                    </header>
                    <div className="users flex flex-col gap-2">

                        {project.users && project.users.map(user => {


                            return (
                                <div className="user cursor-pointer hover:bg-[#0d140d] p-2 flex gap-2 items-center border-b border-[#0f3d0f]">
                                    <div className='aspect-square rounded-full w-fit h-fit flex items-center justify-center p-5 text-white bg-[#0f3d0f]'>
                                        <i className="ri-user-fill absolute"></i>
                                    </div>
                                    <h1 className='font-semibold text-lg'>{user.email}</h1>
                                </div>
                            )


                        })}
                    </div>
                </div>
            </section>

            <section className="right flex-grow h-full flex bg-[#050805]">

                <div className="explorer h-full max-w-64 min-w-52 bg-[#0a0f0a] border-r border-[#133113] flex flex-col">
                    <div className="file-tree-header p-2 border-b border-[#133113] flex items-center justify-between">
                        <h3 className="font-semibold text-[#7CFFA1]">Files</h3>
                        <button
                            onClick={() => setIsCreatingFile(true)}
                            className="p-1 bg-[#0f3d0f] hover:bg-[#145214] rounded text-sm"
                            title="Create new file"
                        >
                            <i className="ri-add-line"></i>
                        </button>
                    </div>
                    <div className="file-tree w-full flex-1 overflow-auto">
                        {
                            Object.keys(fileTree).map((file, index) => (
                                <div
                                    key={index}
                                    className="tree-element flex items-center group hover:bg-[#0d140d] w-full border-b border-[#133113]"
                                >
                                    <button
                                        onClick={() => {
                                            setCurrentFile(file)
                                            setOpenFiles([ ...new Set([ ...openFiles, file ]) ])
                                        }}
                                        className="cursor-pointer p-2 px-4 flex items-center gap-2 flex-1"
                                    >
                                        <i className="ri-file-line text-[#7CFFA1]"></i>
                                        <p className='font-semibold text-lg'>{file}</p>
                                    </button>
                                    <button
                                        onClick={() => deleteFile(file)}
                                        className="p-2 opacity-0 group-hover:opacity-100 hover:bg-red-600 rounded"
                                        title="Delete file"
                                    >
                                        <i className="ri-delete-bin-line text-red-400"></i>
                                    </button>
                                </div>))

                        }
                    </div>
                    
                    {isCreatingFile && (
                        <div className="p-2 border-t border-[#133113] bg-[#0d140d]">
                            <input
                                type="text"
                                value={newFileName}
                                onChange={(e) => setNewFileName(e.target.value)}
                                placeholder="file.js"
                                className="w-full p-2 bg-[#050805] border border-[#133113] text-[#d1f7c4] rounded text-sm"
                                autoFocus
                                onBlur={() => {
                                    setIsCreatingFile(false)
                                    setNewFileName('')
                                }}
                                onKeyPress={(e) => {
                                    if (e.key === 'Enter') {
                                        createNewFile()
                                    }
                                    if (e.key === 'Escape') {
                                        setIsCreatingFile(false)
                                        setNewFileName('')
                                    }
                                }}
                            />
                        </div>
                    )}
                </div>


                <div className="code-editor flex flex-col flex-grow h-full shrink">

                    <div className="top flex justify-between w-full">

                        <div className="files flex">
                            {
                                openFiles.map((file, index) => (
                                    <div 
                                        key={index}
                                        className={`open-file flex items-center gap-1 ${currentFile === file ? 'bg-[#0f3d0f]' : 'bg-[#0d140d]'} border-r border-[#133113]`}
                                    >
                                        <button
                                            onClick={() => setCurrentFile(file)}
                                            className="cursor-pointer p-2 flex items-center gap-2"
                                        >
                                            <p className='font-semibold text-sm'>{file}</p>
                                        </button>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                const newOpenFiles = openFiles.filter(f => f !== file)
                                                setOpenFiles(newOpenFiles)
                                                if (currentFile === file) {
                                                    setCurrentFile(newOpenFiles[0] || null)
                                                }
                                            }}
                                            className="p-1 hover:bg-red-600 rounded mr-1"
                                            title="Close file"
                                        >
                                            <i className="ri-close-line text-xs"></i>
                                        </button>
                                    </div>
                                ))
                            }
                        </div>

                        <div className="actions flex gap-2 items-center">
                            {saveStatus === 'saving' && (
                                <div className="text-xs text-yellow-400 flex items-center gap-2 px-2">
                                    <i className="ri-loader-4-line animate-spin"></i>
                                    Saving...
                                </div>
                            )}
                            {saveStatus === 'saved' && (
                                <div className="text-xs text-green-400 flex items-center gap-2 px-2">
                                    <i className="ri-check-line"></i>
                                    Saved
                                </div>
                            )}
                            {saveStatus === 'error' && (
                                <div className="text-xs text-red-400 flex items-center gap-2 px-2">
                                    <i className="ri-error-warning-line"></i>
                                    Save failed
                                </div>
                            )}
                            {!webContainer && (
                                <div className="text-xs text-yellow-400 flex items-center gap-2 px-2">
                                    <i className="ri-loader-4-line animate-spin"></i>
                                    Initializing runtime...
                                </div>
                            )}
                            <button
                                onClick={async () => {
                                    console.log('=== RUN BUTTON CLICKED ===');
                                    console.log('WebContainer state:', webContainer);
                                    console.log('File tree:', fileTree);
                                    console.log('File tree keys:', Object.keys(fileTree));
                                    
                                    if (!webContainer) {
                                        console.error('❌ WebContainer is null!');
                                        alert('WebContainer is not initialized. Check console for details.');
                                        return;
                                    }
                                    
                                    // Validate package.json exists
                                    if (!fileTree['package.json']) {
                                        alert('⚠️ package.json not found! Please create a package.json file with a "start" script.');
                                        return;
                                    }
                                    
                                    // Validate package.json has start script
                                    try {
                                        const pkgJson = JSON.parse(fileTree['package.json'].file.contents);
                                        if (!pkgJson.scripts || !pkgJson.scripts.start) {
                                            alert('⚠️ No "start" script found in package.json!\n\nAdd this to your package.json:\n"scripts": {\n  "start": "node your-file.js"\n}');
                                            return;
                                        }
                                    } catch (e) {
                                        alert('⚠️ Invalid package.json format! Please check your JSON syntax.');
                                        return;
                                    }
                                    
                                    if (isRunning) {
                                        alert('Application is already running!');
                                        return;
                                    }
                                    
                                    setIsRunning(true);
                                    
                                    try {
                                        console.log('📦 Mounting file tree...');
                                        await webContainer.mount(fileTree);

                                        console.log('Running npm install...');
                                        const installProcess = await webContainer.spawn("npm", [ "install" ]);

                                        installProcess.output.pipeTo(new WritableStream({
                                            write(chunk) {
                                                console.log('Install:', chunk);
                                            }
                                        }))

                                        // Wait for install to complete
                                        const installExitCode = await installProcess.exit;
                                        console.log('Install complete with exit code:', installExitCode);
                                        
                                        if (installExitCode !== 0) {
                                            throw new Error('npm install failed. Check console for details.');
                                        }

                                        if (runProcess) {
                                            console.log('Killing previous process...');
                                            runProcess.kill();
                                        }

                                        console.log('Starting npm start...');
                                        let tempRunProcess = await webContainer.spawn("npm", [ "start" ]);

                                        tempRunProcess.output.pipeTo(new WritableStream({
                                            write(chunk) {
                                                console.log('Start:', chunk);
                                            }
                                        }))

                                        setRunProcess(tempRunProcess)

                                        webContainer.on('server-ready', (port, url) => {
                                            console.log('✓ Server ready on port:', port, 'URL:', url);
                                            setIframeUrl(url)
                                            setIsRunning(false);
                                        })

                                        // Timeout after 30 seconds
                                        setTimeout(() => {
                                            if (isRunning) {
                                                setIsRunning(false);
                                                alert('⏱️ Server is taking too long to start. Check console for details.');
                                            }
                                        }, 30000);
                                        
                                    } catch (error) {
                                        console.error('Error running application:', error);
                                        alert(`❌ Failed to run: ${error.message}\n\nCheck the browser console for more details.`);
                                        setIsRunning(false);
                                    }
                                }}
                                disabled={isRunning}
                                className={`p-2 px-4 text-[#d1f7c4] transition-colors ${
                                    isRunning 
                                        ? 'bg-[#0a0f0a] cursor-not-allowed opacity-50' 
                                        : 'bg-[#0f3d0f] hover:bg-[#145214]'
                                }`}
                            >
                                {isRunning ? 'Starting...' : 'Run'}
                            </button>


                        </div>
                    </div>
                    <div className="bottom flex flex-grow max-w-full shrink overflow-auto">
                        {
                            fileTree[ currentFile ] && (
                                <div className="code-editor-area h-full overflow-auto flex-grow bg-[#0a0f0a] border-t border-[#133113]">
                                    <textarea
                                        value={fileTree[currentFile]?.file?.contents || ''}
                                        onChange={(e) => {
                                            const updatedContent = e.target.value;
                                            const ft = {
                                                ...fileTree,
                                                [currentFile]: {
                                                    file: {
                                                        contents: updatedContent
                                                    }
                                                }
                                            }
                                            setFileTree(ft)
                                        }}
                                        onBlur={() => {
                                            saveFileTree(fileTree)
                                        }}
                                        className="w-full h-full bg-[#0a0f0a] text-[#d1f7c4] font-mono text-sm p-4 outline-none resize-none border-0"
                                        style={{
                                            whiteSpace: 'pre',
                                            tabSize: 4,
                                            fontFamily: 'monospace',
                                        }}
                                        spellCheck={false}
                                        placeholder="Start typing your code here..."
                                    />
                                </div>
                            )
                        }
                    </div>

                </div>

                {iframeUrl && webContainer &&
                    (<div className="flex min-w-96 flex-col h-full">
                        <div className="address-bar">
                            <input type="text"
                                onChange={(e) => setIframeUrl(e.target.value)}
                                value={iframeUrl} className="w-full p-2 px-4 bg-[#0d140d] border border-[#133113] text-[#d1f7c4]" />
                        </div>
                        <iframe src={iframeUrl} className="w-full h-full bg-black"></iframe>
                    </div>)
                }


            </section>

            {isModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                    <div className="bg-[#0a0f0a] border border-[#133113] text-[#d1f7c4] p-4 rounded-md w-96 max-w-full relative">
                        <header className='flex justify-between items-center mb-4'>
                            <h2 className='text-xl font-semibold'>Select User</h2>
                            <button onClick={() => setIsModalOpen(false)} className='p-2'>
                                <i className="ri-close-fill"></i>
                            </button>
                        </header>
                        <div className="users-list flex flex-col gap-2 mb-16 max-h-96 overflow-auto">
                            {users.map(user => (
                                <div key={user.id} className={`user cursor-pointer hover:bg-[#0d140d] ${Array.from(selectedUserId).indexOf(user._id) != -1 ? 'bg-[#0d140d]' : ""} p-2 flex gap-2 items-center border border-[#133113]`} onClick={() => handleUserClick(user._id)}>
                                    <div className='aspect-square relative rounded-full w-fit h-fit flex items-center justify-center p-5 text-white bg-[#0f3d0f]'>
                                        <i className="ri-user-fill absolute"></i>
                                    </div>
                                    <h1 className='font-semibold text-lg'>{user.email}</h1>
                                </div>
                            ))}
                        </div>
                        <button
                            onClick={addCollaborators}
                            className='absolute bottom-4 left-1/2 transform -translate-x-1/2 px-4 py-2 bg-[#0f3d0f] text-[#d1f7c4] rounded-md hover:bg-[#145214] transition-colors'>
                            Add Collaborators
                        </button>
                    </div>
                </div>
            )}
        </main>
    )
}

export default Project