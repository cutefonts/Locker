# Private Bookmark Locker

A modern, secure Chrome extension for managing your bookmarks with encryption and a beautiful UI.

## Features

### 🔒 Security
- **Encryption Support**: Encrypt sensitive bookmarks with AES-GCM encryption
- **Private Storage**: All data stored locally, never sent to external servers
- **Password Protection**: Optional password requirement for accessing bookmarks

### 🎨 Modern UI
- **Glassmorphism Design**: Beautiful glass-like interface with backdrop blur effects
- **Dark Theme**: Eye-friendly dark theme with gradient accents
- **Responsive Layout**: Works perfectly on different screen sizes
- **Smooth Animations**: Fluid transitions and hover effects

### 📚 Bookmark Management
- **Quick Add**: Add bookmarks from current tab with one click
- **Smart Search**: Search through titles, URLs, and descriptions
- **Filter Options**: Filter by favorites, recent bookmarks, or view all
- **Rich Metadata**: Store descriptions, tags, and custom notes
- **Context Menu**: Right-click any page or link to add to locker

### 🚀 Advanced Features
- **Auto-Encryption**: Automatically encrypt all new bookmarks
- **Page Analysis**: Automatically detect page type and extract metadata
- **Bulk Operations**: Manage multiple bookmarks efficiently
- **Export/Import**: Backup and restore your bookmark collection
- **Smart Categorization**: Automatically categorize bookmarks by content type

## Installation

### From Source (Developer Mode)

1. **Download the Extension**
   ```bash
   git clone <repository-url>
   cd private-bookmark-locker
   ```

2. **Open Chrome Extensions Page**
   - Navigate to `chrome://extensions/`
   - Enable "Developer mode" in the top right corner

3. **Load the Extension**
   - Click "Load unpacked"
   - Select the extension folder
   - The extension should now appear in your extensions list

4. **Pin the Extension**
   - Click the puzzle piece icon in Chrome toolbar
   - Find "Private Bookmark Locker" and click the pin icon

## Usage

### Adding Bookmarks

1. **From Current Page**
   - Click the extension icon
   - Click the "+" button
   - Fill in the bookmark details
   - Click "Save Bookmark"

2. **From Context Menu**
   - Right-click on any page or link
   - Select "Add to Private Bookmark Locker"
   - The bookmark will be added automatically

3. **Quick Add from Popup**
   - The extension automatically detects the current page
   - Pre-fills title and URL for quick bookmarking

### Managing Bookmarks

1. **Search and Filter**
   - Use the search bar to find specific bookmarks
   - Switch between "All", "Favorites", and "Recent" tabs
   - Clear search to view all bookmarks

2. **Bookmark Actions**
   - **Click bookmark**: Open in new tab
   - **Star icon**: Toggle favorite status
   - **Edit icon**: Modify bookmark details
   - **Trash icon**: Delete bookmark

3. **Settings**
   - Click the gear icon to access settings
   - Configure auto-encryption, password requirements
   - Adjust display preferences

### Security Features

1. **Encryption**
   - Enable encryption for sensitive bookmarks
   - Set auto-encryption for all new bookmarks
   - Encryption keys stored locally and securely

2. **Privacy**
   - All data stored in Chrome's local storage
   - No external servers or data collection
   - Optional password protection

## File Structure

```
private-bookmark-locker/
├── manifest.json          # Extension manifest
├── popup.html             # Main popup interface
├── popup.css              # Modern styling with glassmorphism
├── popup.js               # Popup functionality and UI logic
├── background.js          # Background service worker
├── content.js             # Content script for page analysis
├── icons/                 # Extension icons
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
└── README.md              # This file
```

## Technical Details

### Architecture
- **Manifest V3**: Uses the latest Chrome extension API
- **Service Worker**: Background script for data management
- **Content Scripts**: Page analysis and interaction
- **Chrome Storage API**: Local data persistence
- **Web Crypto API**: Client-side encryption

### Browser Compatibility
- Chrome 88+
- Edge 88+
- Other Chromium-based browsers

### Permissions
- `storage`: Store bookmarks and settings
- `bookmarks`: Access Chrome bookmarks (optional)
- `activeTab`: Get current tab information
- `tabs`: Create new tabs for bookmarks

## Development

### Prerequisites
- Node.js (for development tools)
- Chrome browser
- Basic knowledge of JavaScript and Chrome Extensions

### Building
```bash
# No build process required - pure JavaScript
# Just load the extension in developer mode
```

### Contributing
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues, feature requests, or questions:
- Create an issue on GitHub
- Check the documentation
- Review the code comments

## Changelog

### v1.0.0
- Initial release
- Modern glassmorphism UI
- Bookmark management with encryption
- Smart page analysis
- Context menu integration
- Search and filtering
- Settings and preferences

---

**Made with ❤️ for privacy-conscious users**
