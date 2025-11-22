// Default file templates for new projects

export const getDefaultFileTree = (projectName = 'my-project') => {
    return {
        'package.json': {
            file: {
                contents: JSON.stringify({
                    "name": projectName,
                    "version": "1.0.0",
                    "type": "module",
                    "scripts": {
                        "start": "node server.js",
                        "dev": "node --watch server.js"
                    },
                    "dependencies": {
                        "express": "^4.18.0"
                    }
                }, null, 2)
            }
        },
        'server.js': {
            file: {
                contents: `import express from 'express';

const app = express();
const port = 3000;

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Routes
app.get('/', (req, res) => {
  res.send('<h1>Hello from WebContainer!</h1><p>Your app is running!</p>');
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
app.listen(port, () => {
  console.log(\`Server running at http://localhost:\${port}\`);
});
`
            }
        },
        'index.html': {
            file: {
                contents: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${projectName}</title>
  <style>
    body {
      font-family: system-ui, -apple-system, sans-serif;
      max-width: 800px;
      margin: 0 auto;
      padding: 2rem;
      background: #0a0f0a;
      color: #d1f7c4;
    }
    h1 { color: #7CFFA1; }
    code {
      background: #0d140d;
      padding: 0.2rem 0.5rem;
      border-radius: 4px;
      border: 1px solid #133113;
    }
  </style>
</head>
<body>
  <h1>Welcome to ${projectName}!</h1>
  <p>Your project is ready. Start editing files to build your application.</p>
  <p>Server is running on <code>http://localhost:3000</code></p>
</body>
</html>
`
            }
        },
        'README.md': {
            file: {
                contents: `# ${projectName}

## Getting Started

This project is running in a WebContainer environment.

### Available Scripts

- \`npm start\` - Start the server
- \`npm run dev\` - Start with auto-reload

### Project Structure

- \`server.js\` - Express server
- \`index.html\` - Static HTML page
- \`package.json\` - Project configuration

### Next Steps

1. Edit \`server.js\` to add your API routes
2. Modify \`index.html\` for your frontend
3. Add more files as needed
4. Use \`@ai\` in chat for security analysis

Happy coding! 🚀
`
            }
        }
    };
};

export const getFileTemplate = (fileName) => {
    const extension = fileName.split('.').pop();
    
    const templates = {
        'js': `// ${fileName}

export default function() {
  console.log('Hello from ${fileName}');
}
`,
        'json': `{
  "name": "config",
  "version": "1.0.0"
}
`,
        'html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Document</title>
</head>
<body>
  <h1>Hello World</h1>
</body>
</html>
`,
        'css': `/* ${fileName} */

body {
  margin: 0;
  padding: 0;
  font-family: system-ui, -apple-system, sans-serif;
}
`,
        'md': `# ${fileName.replace('.md', '')}

## Overview

Add your content here.
`,
        'txt': ``,
    };
    
    return templates[extension] || `// ${fileName}\n\n`;
};
