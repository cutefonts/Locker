// Private Bookmark Locker - Background Script
class BookmarkLockerBackground {
    constructor() {
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.initializeStorage();
    }

    setupEventListeners() {
        // Extension installation/update
        chrome.runtime.onInstalled.addListener((details) => {
            this.handleInstallation(details);
        });

        // Extension startup
        chrome.runtime.onStartup.addListener(() => {
            this.handleStartup();
        });

        // Message handling from popup and content scripts
        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
            this.handleMessage(request, sender, sendResponse);
            return true; // Keep message channel open for async responses
        });

        // Tab updates for context menu integration
        chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
            this.handleTabUpdate(tabId, changeInfo, tab);
        });

        // Context menu setup
        this.setupContextMenu();
    }

    async handleInstallation(details) {
        console.log('Bookmark Locker installed/updated:', details.reason);
        
        if (details.reason === 'install') {
            // Set default settings
            await this.setDefaultSettings();
            // Clear any residual sensitive data just in case
            try {
                await chrome.storage.local.clear();
                await chrome.storage.sync.clear();
            } catch (e) {
                console.error('Error performing first-run cleanup:', e);
            }
            console.log('Default settings initialized and first-run cleanup done');
        }
    }

    async handleStartup() {
        console.log('Bookmark Locker started');
        // Any startup logic can go here
    }

    async setDefaultSettings() {
        const defaultSettings = {
            autoEncrypt: false,
            requirePassword: false,
            bookmarksPerPage: 20,
            theme: 'light',
            notifications: true
        };

        try {
            await chrome.storage.sync.set({ bookmarkLockerSettings: defaultSettings });
        } catch (error) {
            console.error('Error setting default settings:', error);
        }
    }

    async initializeStorage() {
        try {
            // Initialize storage if it doesn't exist
            const result = await chrome.storage.local.get(['bookmarkLockerData']);
            if (!result.bookmarkLockerData) {
                await chrome.storage.local.set({ bookmarkLockerData: [] });
            }

            // Initialize settings if they don't exist
            const settingsResult = await chrome.storage.sync.get(['bookmarkLockerSettings']);
            if (!settingsResult.bookmarkLockerSettings) {
                await this.setDefaultSettings();
            }
        } catch (error) {
            console.error('Error initializing storage:', error);
        }
    }

    async handleMessage(request, sender, sendResponse) {
        try {
            switch (request.action) {
                case 'getBookmarks':
                    const bookmarks = await this.getBookmarks();
                    sendResponse({ success: true, data: bookmarks });
                    break;

                case 'saveBookmark':
                    const saveResult = await this.saveBookmark(request.data);
                    sendResponse({ success: true, data: saveResult });
                    break;

                case 'deleteBookmark':
                    const deleteResult = await this.deleteBookmark(request.bookmarkId);
                    sendResponse({ success: true, data: deleteResult });
                    break;

                case 'updateBookmark':
                    const updateResult = await this.updateBookmark(request.bookmarkId, request.data);
                    sendResponse({ success: true, data: updateResult });
                    break;

                case 'getSettings':
                    const settings = await this.getSettings();
                    sendResponse({ success: true, data: settings });
                    break;

                case 'saveSettings':
                    const saveSettingsResult = await this.saveSettings(request.data);
                    sendResponse({ success: true, data: saveSettingsResult });
                    break;

                case 'getCurrentTab':
                    const tab = await this.getCurrentTab();
                    sendResponse({ success: true, data: tab });
                    break;

                case 'encryptBookmark':
                    const encryptedData = await this.encryptBookmark(request.data);
                    sendResponse({ success: true, data: encryptedData });
                    break;

                case 'decryptBookmark':
                    const decryptedData = await this.decryptBookmark(request.data);
                    sendResponse({ success: true, data: decryptedData });
                    break;

                default:
                    sendResponse({ success: false, error: 'Unknown action' });
            }
        } catch (error) {
            console.error('Error handling message:', error);
            sendResponse({ success: false, error: error.message });
        }
    }

    async getBookmarks() {
        try {
            const result = await chrome.storage.local.get(['bookmarkLockerData']);
            return result.bookmarkLockerData || [];
        } catch (error) {
            console.error('Error getting bookmarks:', error);
            return [];
        }
    }

    async saveBookmark(bookmarkData) {
        try {
            const result = await chrome.storage.local.get(['bookmarkLockerData']);
            const bookmarks = result.bookmarkLockerData || [];
            
            // Generate ID if not provided
            if (!bookmarkData.id) {
                bookmarkData.id = this.generateId();
            }
            
            // Add timestamp if not provided
            if (!bookmarkData.dateAdded) {
                bookmarkData.dateAdded = new Date().toISOString();
            }

            bookmarks.push(bookmarkData);
            await chrome.storage.local.set({ bookmarkLockerData: bookmarks });
            
            return bookmarkData;
        } catch (error) {
            console.error('Error saving bookmark:', error);
            throw error;
        }
    }

    async deleteBookmark(bookmarkId) {
        try {
            const result = await chrome.storage.local.get(['bookmarkLockerData']);
            const bookmarks = result.bookmarkLockerData || [];
            const filteredBookmarks = bookmarks.filter(bookmark => bookmark.id !== bookmarkId);
            
            await chrome.storage.local.set({ bookmarkLockerData: filteredBookmarks });
            return true;
        } catch (error) {
            console.error('Error deleting bookmark:', error);
            throw error;
        }
    }

    async updateBookmark(bookmarkId, updateData) {
        try {
            const result = await chrome.storage.local.get(['bookmarkLockerData']);
            const bookmarks = result.bookmarkLockerData || [];
            const bookmarkIndex = bookmarks.findIndex(bookmark => bookmark.id === bookmarkId);
            
            if (bookmarkIndex === -1) {
                throw new Error('Bookmark not found');
            }
            
            bookmarks[bookmarkIndex] = { ...bookmarks[bookmarkIndex], ...updateData };
            await chrome.storage.local.set({ bookmarkLockerData: bookmarks });
            
            return bookmarks[bookmarkIndex];
        } catch (error) {
            console.error('Error updating bookmark:', error);
            throw error;
        }
    }

    async getSettings() {
        try {
            const result = await chrome.storage.sync.get(['bookmarkLockerSettings']);
            return result.bookmarkLockerSettings || {};
        } catch (error) {
            console.error('Error getting settings:', error);
            return {};
        }
    }

    async saveSettings(settings) {
        try {
            await chrome.storage.sync.set({ bookmarkLockerSettings: settings });
            return true;
        } catch (error) {
            console.error('Error saving settings:', error);
            throw error;
        }
    }

    async getCurrentTab() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            return tab;
        } catch (error) {
            console.error('Error getting current tab:', error);
            return null;
        }
    }

    async encryptBookmark(data) {
        try {
            // Simple encryption using Web Crypto API
            const key = await this.getOrCreateEncryptionKey();
            const encoder = new TextEncoder();
            const dataBuffer = encoder.encode(JSON.stringify(data));
            
            const iv = crypto.getRandomValues(new Uint8Array(12));
            const encryptedData = await crypto.subtle.encrypt(
                { name: 'AES-GCM', iv: iv },
                key,
                dataBuffer
            );
            
            return {
                encrypted: Array.from(new Uint8Array(encryptedData)),
                iv: Array.from(iv)
            };
        } catch (error) {
            console.error('Error encrypting bookmark:', error);
            throw error;
        }
    }

    async decryptBookmark(encryptedData) {
        try {
            const key = await this.getOrCreateEncryptionKey();
            const encryptedBuffer = new Uint8Array(encryptedData.encrypted);
            const iv = new Uint8Array(encryptedData.iv);
            
            const decryptedData = await crypto.subtle.decrypt(
                { name: 'AES-GCM', iv: iv },
                key,
                encryptedBuffer
            );
            
            const decoder = new TextDecoder();
            return JSON.parse(decoder.decode(decryptedData));
        } catch (error) {
            console.error('Error decrypting bookmark:', error);
            throw error;
        }
    }

    async getOrCreateEncryptionKey() {
        try {
            // Try to get existing key
            const result = await chrome.storage.local.get(['encryptionKey']);
            if (result.encryptionKey) {
                const keyData = new Uint8Array(result.encryptionKey);
                return await crypto.subtle.importKey(
                    'raw',
                    keyData,
                    { name: 'AES-GCM' },
                    false,
                    ['encrypt', 'decrypt']
                );
            }
            
            // Create new key
            const key = await crypto.subtle.generateKey(
                { name: 'AES-GCM', length: 256 },
                true,
                ['encrypt', 'decrypt']
            );
            
            const keyData = await crypto.subtle.exportKey('raw', key);
            await chrome.storage.local.set({ encryptionKey: Array.from(new Uint8Array(keyData)) });
            
            return key;
        } catch (error) {
            console.error('Error with encryption key:', error);
            throw error;
        }
    }

    setupContextMenu() {
        // Create context menu for adding bookmarks
        chrome.contextMenus.create({
            id: 'addToBookmarkLocker',
            title: 'Add to Private Bookmark Locker',
            contexts: ['page', 'link']
        });

        // Handle context menu clicks
        chrome.contextMenus.onClicked.addListener((info, tab) => {
            if (info.menuItemId === 'addToBookmarkLocker') {
                this.handleContextMenuClick(info, tab);
            }
        });
    }

    async handleContextMenuClick(info, tab) {
        try {
            const url = info.linkUrl || info.pageUrl;
            const title = info.linkText || tab.title || new URL(url).hostname;
            
            const bookmarkData = {
                title: title,
                url: url,
                description: '',
                favorite: false,
                encrypted: false,
                dateAdded: new Date().toISOString(),
                tags: []
            };

            await this.saveBookmark(bookmarkData);
            
            // Show notification
            chrome.notifications.create({
                type: 'basic',
                iconUrl: 'icons/icon48.png',
                title: 'Bookmark Added',
                message: `"${title}" has been added to your private bookmark locker.`
            });
        } catch (error) {
            console.error('Error handling context menu click:', error);
        }
    }

    async handleTabUpdate(tabId, changeInfo, tab) {
        // Handle tab updates if needed
        // This could be used for features like auto-save or page analysis
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    // Utility methods for data validation
    validateBookmark(bookmark) {
        const required = ['title', 'url'];
        for (const field of required) {
            if (!bookmark[field] || bookmark[field].trim() === '') {
                throw new Error(`Missing required field: ${field}`);
            }
        }

        // Validate URL
        try {
            new URL(bookmark.url);
        } catch {
            throw new Error('Invalid URL format');
        }

        return true;
    }

    // Clean up old data (can be called periodically)
    async cleanupOldData() {
        try {
            const result = await chrome.storage.local.get(['bookmarkLockerData']);
            const bookmarks = result.bookmarkLockerData || [];
            
            // Remove bookmarks older than 1 year (optional cleanup)
            const oneYearAgo = new Date();
            oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
            
            const recentBookmarks = bookmarks.filter(bookmark => {
                return new Date(bookmark.dateAdded) > oneYearAgo;
            });
            
            if (recentBookmarks.length !== bookmarks.length) {
                await chrome.storage.local.set({ bookmarkLockerData: recentBookmarks });
                console.log(`Cleaned up ${bookmarks.length - recentBookmarks.length} old bookmarks`);
            }
        } catch (error) {
            console.error('Error cleaning up old data:', error);
        }
    }
}

// Initialize the background script
new BookmarkLockerBackground();
