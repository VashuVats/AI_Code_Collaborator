import "dotenv/config";
import http from "http";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import projectModel from "./models/project.model.js";
import { generateResult } from "./services/ai.service.js";
import * as projectService from "./services/project.service.js";
import connect from "./db/db.js";

const port = process.env.PORT || 3000;

// Wait for MongoDB connection before importing app
await connect();

// Import app after DB connection
const { default: app } = await import("./app.js");

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
    methods: ['GET', 'POST']
  },
});

io.use(async (socket, next) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers.authorization?.split(" ")[1];
    const projectId = socket.handshake.query.projectId;

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return next(new Error("Invalid projectId"));
    }

    socket.project = await projectModel.findById(projectId);

    if (!token) {
      return next(new Error("Authentication error"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded) {
      return next(new Error("Authentication error"));
    }

    socket.user = decoded;

    next();
  } catch (error) {
    next(error);
  }
});

io.on("connection", (socket) => {
  socket.roomId = socket.project._id.toString();

  console.log("a user connected");

  socket.join(socket.roomId);

  socket.on("project-message", async (data) => {
    const message = data.message;

    const aiIsPresentInMessage = message.includes("@ai");
    
    // Save user message to database
    try {
      await projectService.addMessage({
        projectId: socket.project._id,
        message: data.message,
        sender: data.sender
      });
    } catch (e) {
      console.error("Failed to save message:", e);
    }
    
    // Broadcast to other users in the room
    socket.broadcast.to(socket.roomId).emit("project-message", data);

    if (aiIsPresentInMessage) {
      const prompt = message.replace("@ai", "");
      
      // Get the latest fileTree from database
      const latestProject = await projectService.getProjectById({ 
        projectId: socket.project._id 
      });
      
      const currentFileTree = latestProject.fileTree || {};
      
      const payload = {
        command: prompt.trim(),
        context: {
          projectId: latestProject._id,
          fileTree: currentFileTree,
        },
      };

      console.log('🤖 AI analyzing files:', Object.keys(currentFileTree));

      const result = await generateResult(JSON.stringify(payload));

      // Try to parse and apply autofixes to DB fileTree
      let aiResponse;
      try {
        aiResponse = JSON.parse(result);
      } catch (e) {
        aiResponse = { text: result };
      }

      // Only update files if AI provided fixes, merge with existing files
      if (aiResponse?.fileTree && Object.keys(aiResponse.fileTree).length > 0) {
        try {
          // Merge AI fixes with existing files (don't replace all)
          const mergedFileTree = {
            ...currentFileTree,
            ...aiResponse.fileTree
          };
          
          await projectService.updateFileTree({
            projectId: latestProject._id.toString(),
            fileTree: mergedFileTree,
          });
          socket.project.fileTree = mergedFileTree;
          
          console.log('✓ AI applied fixes to:', Object.keys(aiResponse.fileTree));
        } catch (e) {
          console.log("Failed to persist AI fileTree", e?.message || e);
        }
      }

      const aiMessageData = {
        message: JSON.stringify(aiResponse || { text: result }),
        sender: {
          _id: "ai",
          email: "AI",
        },
      };
      
      // Save AI message to database
      try {
        await projectService.addMessage({
          projectId: socket.project._id,
          message: aiMessageData.message,
          sender: aiMessageData.sender
        });
      } catch (e) {
        console.error("Failed to save AI message:", e);
      }

      io.to(socket.roomId).emit("project-message", aiMessageData);

      return;
    }
  });

  socket.on("disconnect", () => {
    console.log("user disconnected");
    socket.leave(socket.roomId);
  });
});

server.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
