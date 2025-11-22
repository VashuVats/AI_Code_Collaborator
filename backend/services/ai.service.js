import { GoogleGenerativeAI } from "@google/generative-ai"


const apiKey = process.env.GOOGLE_AI_KEY || process.env.AI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

// Try different model names based on availability
let model = null;
if (genAI) {
    try {
        // Try gemini-1.0-pro first (most stable)
        model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash",
            generationConfig: {
                responseMimeType: "application/json",
                temperature: 0.1,
            },
            systemInstruction: `You are SECURE-AI, a senior security code auditor for MERN apps.
Output STRICT JSON only. Analyze provided code snippets or file trees for security issues.
Return an object with keys: text, findings, autofixes, fileTree.
- text: short terminal-style summary of scan
- findings: array of {id, severity: 'low'|'medium'|'high'|'critical', title, description, file?, line?, recommendation}
- autofixes: array of {file, description, diffSnippet}
- fileTree: REQUIRED - an object with ONLY the files you modified/fixed. Include the complete fixed file contents. Format: {"filename.js": {"file": {"contents": "complete fixed code here"}}}

IMPORTANT RULES:
1. ALWAYS provide a fileTree object with fixed files when you find vulnerabilities
2. Apply automatic fixes for: hardcoded secrets, SQL injection, missing input validation, weak crypto, XSS vulnerabilities
3. For each vulnerability found, provide the COMPLETE FIXED FILE in fileTree
4. Flag vulnerabilities like JWT handling issues, missing auth checks, Mongo injection, XSS, CSRF, unsafe eval, weak crypto, missing validation, insecure cookies, secret leakage
5. Keep code style clean and modular; preserve existing functionality
6. Only include files you actually modified in fileTree (not all files)

Return ONLY valid JSON, no markdown or extra text.
`
        });
        console.log("✓ Using model: gemini-1.0-pro");
    } catch (e) {
        console.log("Error initializing gemini-1.0-pro:", e.message);
    }
}

export const generateResult = async (prompt) => {
    if (!model || !apiKey) {
        // Fallback stub for missing API key or model
        console.log("AI service not available, using simulation mode");
        return JSON.stringify({
            text: "[SECURE-AI] Running simulated security analysis...",
            findings: [
                { 
                    id: "sim-1", 
                    severity: "medium", 
                    title: "Code Analysis Complete", 
                    description: "This is a simulated analysis. Configure a valid Gemini API key to enable real AI security auditing.", 
                    recommendation: "Add your Google AI API key to .env file to enable real-time security analysis." 
                },
                { 
                    id: "info-1", 
                    severity: "low", 
                    title: "Get Started", 
                    description: "Use @ai in the chat to request security reviews. Real AI features require a valid API key.", 
                    recommendation: "Configure AI_API_KEY in backend/.env" 
                }
            ],
            autofixes: [],
            fileTree: {}
        });
    }
    
    try {
        const result = await model.generateContent(prompt);
        return result.response.text();
    } catch (error) {
        console.error("AI service error:", error);
        // Return a fallback response instead of crashing
        return JSON.stringify({
            text: "[SECURE-AI] Failed to analyze code. API key may be invalid or model not available.",
            findings: [
                { 
                    id: "error-1", 
                    severity: "low", 
                    title: "AI Service Unavailable", 
                    description: "Could not connect to AI service. Check your API key in backend/.env file.", 
                    recommendation: "Verify your GOOGLE_AI_KEY or AI_API_KEY in the .env file is correct." 
                }
            ],
            autofixes: [],
            fileTree: {}
        });
    }
}