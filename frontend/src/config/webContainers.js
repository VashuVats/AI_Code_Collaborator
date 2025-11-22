import { WebContainer } from '@webcontainer/api';

let webContainerInstance = null;
let isBooting = false;

export const getWebContainer = async () => {
    if (webContainerInstance) {
        console.log("✓ Returning existing WebContainer instance");
        return webContainerInstance;
    }
    
    if (isBooting) {
        console.log("⏳ WebContainer is already booting...");
        // Wait for boot to complete
        while (webContainerInstance === null && isBooting) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        return webContainerInstance;
    }
    
    try {
        isBooting = true;
        console.log("🚀 Starting WebContainer...");
        webContainerInstance = await WebContainer.boot();
        console.log("✓ WebContainer booted successfully!");
        isBooting = false;
        return webContainerInstance;
    } catch (error) {
        isBooting = false;
        console.error("✗ WebContainer boot failed:", error);
        throw error;
    }
}
