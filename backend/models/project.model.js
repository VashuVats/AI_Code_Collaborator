import mongoose from 'mongoose';


const projectSchema = new mongoose.Schema({
    name: {
        type: String,
        lowercase: true,
        required: true,
        trim: true,
        unique: [ true, 'Project name must be unique' ],
    },

    users: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'user'
        }
    ],
    fileTree: {
        type: Object,
        default: {}
    },
    
    messages: [{
        message: String,
        sender: {
            _id: String,
            email: String
        },
        timestamp: {
            type: Date,
            default: Date.now
        }
    }]

})


const Project = mongoose.model('project', projectSchema)


export default Project;