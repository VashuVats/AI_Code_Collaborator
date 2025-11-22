import DOMPurify from 'isomorphic-dompurify';

// Sanitize HTML/XSS
export const sanitizeInput = (input) => {
    if (typeof input === 'string') {
        return DOMPurify.sanitize(input, { ALLOWED_TAGS: [] });
    }
    return input;
};

// Validate file tree size
export const validateFileTreeSize = (fileTree) => {
    const MAX_FILE_SIZE = 1024 * 1024; // 1MB per file
    const MAX_TOTAL_SIZE = 10 * 1024 * 1024; // 10MB total
    let totalSize = 0;

    for (const [fileName, fileData] of Object.entries(fileTree)) {
        if (fileData.file?.contents) {
            const fileSize = Buffer.byteLength(fileData.file.contents, 'utf8');
            
            if (fileSize > MAX_FILE_SIZE) {
                throw new Error(`File "${fileName}" exceeds maximum size of 1MB`);
            }
            
            totalSize += fileSize;
        }
    }

    if (totalSize > MAX_TOTAL_SIZE) {
        throw new Error(`Total file tree size exceeds maximum of 10MB`);
    }

    return true;
};

// Validate file name
export const validateFileName = (fileName) => {
    // Prevent path traversal
    if (fileName.includes('..') || fileName.includes('/') || fileName.includes('\\')) {
        throw new Error('Invalid file name: path traversal detected');
    }

    // Check for valid characters
    const validFileNameRegex = /^[a-zA-Z0-9._-]+$/;
    if (!validFileNameRegex.test(fileName)) {
        throw new Error('Invalid file name: only alphanumeric characters, dots, hyphens, and underscores are allowed');
    }

    // Check length
    if (fileName.length > 255) {
        throw new Error('File name too long (max 255 characters)');
    }

    return true;
};

// Sanitize file tree
export const sanitizeFileTree = (fileTree) => {
    const sanitized = {};
    
    for (const [fileName, fileData] of Object.entries(fileTree)) {
        try {
            validateFileName(fileName);
            
            if (fileData.file?.contents) {
                sanitized[fileName] = {
                    file: {
                        contents: fileData.file.contents // Keep code as-is, but validate size
                    }
                };
            }
        } catch (error) {
            console.warn(`Skipping invalid file "${fileName}":`, error.message);
        }
    }
    
    return sanitized;
};

// Middleware to validate and sanitize file tree in request
export const validateFileTreeMiddleware = (req, res, next) => {
    try {
        if (req.body.fileTree) {
            const sanitized = sanitizeFileTree(req.body.fileTree);
            validateFileTreeSize(sanitized);
            req.body.fileTree = sanitized;
        }
        next();
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};
