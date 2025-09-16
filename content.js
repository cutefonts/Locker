// Private Bookmark Locker - Content Script
class BookmarkLockerContent {
    constructor() {
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.analyzePage();
    }

    setupEventListeners() {
        // Listen for messages from popup or background
        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
            this.handleMessage(request, sender, sendResponse);
            return true;
        });

        // Detect page changes for dynamic content
        this.observePageChanges();
    }

    handleMessage(request, sender, sendResponse) {
        switch (request.action) {
            case 'getPageInfo':
                const pageInfo = this.getPageInfo();
                sendResponse({ success: true, data: pageInfo });
                break;

            case 'analyzePage':
                const analysis = this.analyzePage();
                sendResponse({ success: true, data: analysis });
                break;

            case 'extractLinks':
                const links = this.extractLinks();
                sendResponse({ success: true, data: links });
                break;

            case 'getPageMetadata':
                const metadata = this.getPageMetadata();
                sendResponse({ success: true, data: metadata });
                break;

            default:
                sendResponse({ success: false, error: 'Unknown action' });
        }
    }

    getPageInfo() {
        return {
            title: document.title,
            url: window.location.href,
            description: this.getMetaDescription(),
            favicon: this.getFaviconUrl(),
            domain: window.location.hostname,
            protocol: window.location.protocol,
            timestamp: new Date().toISOString()
        };
    }

    getMetaDescription() {
        const metaDescription = document.querySelector('meta[name="description"]');
        return metaDescription ? metaDescription.getAttribute('content') : '';
    }

    getFaviconUrl() {
        // Try to get favicon from various sources
        const favicon = document.querySelector('link[rel="icon"]') || 
                       document.querySelector('link[rel="shortcut icon"]') ||
                       document.querySelector('link[rel="apple-touch-icon"]');
        
        if (favicon) {
            return favicon.href;
        }
        
        // Fallback to default favicon location
        return `${window.location.protocol}//${window.location.hostname}/favicon.ico`;
    }

    analyzePage() {
        const analysis = {
            type: this.detectPageType(),
            language: this.detectLanguage(),
            hasVideo: this.hasVideoContent(),
            hasImages: this.hasImageContent(),
            hasForms: this.hasFormContent(),
            wordCount: this.getWordCount(),
            readingTime: this.estimateReadingTime(),
            socialMedia: this.detectSocialMedia(),
            category: this.categorizePage()
        };

        return analysis;
    }

    detectPageType() {
        const url = window.location.href.toLowerCase();
        const title = document.title.toLowerCase();
        
        // Video platforms
        if (url.includes('youtube.com') || url.includes('youtu.be')) return 'video';
        if (url.includes('vimeo.com')) return 'video';
        if (url.includes('netflix.com')) return 'video';
        
        // Social media
        if (url.includes('twitter.com') || url.includes('x.com')) return 'social';
        if (url.includes('facebook.com')) return 'social';
        if (url.includes('instagram.com')) return 'social';
        if (url.includes('linkedin.com')) return 'social';
        
        // News and articles
        if (url.includes('news') || title.includes('news')) return 'news';
        if (this.hasArticleStructure()) return 'article';
        
        // E-commerce
        if (url.includes('shop') || url.includes('store') || url.includes('buy')) return 'ecommerce';
        
        // Documentation
        if (url.includes('docs') || url.includes('documentation')) return 'documentation';
        
        // Blog
        if (url.includes('blog') || this.hasBlogStructure()) return 'blog';
        
        return 'website';
    }

    hasArticleStructure() {
        const article = document.querySelector('article');
        const main = document.querySelector('main');
        const content = document.querySelector('.content, .post, .entry');
        
        return !!(article || main || content);
    }

    hasBlogStructure() {
        const blog = document.querySelector('.blog, .posts, .entries');
        const posts = document.querySelectorAll('.post, .entry, .article');
        
        return !!(blog || posts.length > 0);
    }

    detectLanguage() {
        const html = document.documentElement;
        return html.lang || html.getAttribute('xml:lang') || 'en';
    }

    hasVideoContent() {
        const videos = document.querySelectorAll('video, iframe[src*="youtube"], iframe[src*="vimeo"]');
        return videos.length > 0;
    }

    hasImageContent() {
        const images = document.querySelectorAll('img');
        return images.length > 0;
    }

    hasFormContent() {
        const forms = document.querySelectorAll('form');
        return forms.length > 0;
    }

    getWordCount() {
        const text = document.body.innerText || document.body.textContent || '';
        return text.trim().split(/\s+/).length;
    }

    estimateReadingTime() {
        const wordCount = this.getWordCount();
        const wordsPerMinute = 200; // Average reading speed
        return Math.ceil(wordCount / wordsPerMinute);
    }

    detectSocialMedia() {
        const url = window.location.href.toLowerCase();
        const socialPlatforms = {
            twitter: url.includes('twitter.com') || url.includes('x.com'),
            facebook: url.includes('facebook.com'),
            instagram: url.includes('instagram.com'),
            linkedin: url.includes('linkedin.com'),
            youtube: url.includes('youtube.com') || url.includes('youtu.be'),
            reddit: url.includes('reddit.com'),
            pinterest: url.includes('pinterest.com'),
            tiktok: url.includes('tiktok.com')
        };
        
        return Object.keys(socialPlatforms).filter(platform => socialPlatforms[platform]);
    }

    categorizePage() {
        const url = window.location.href.toLowerCase();
        const title = document.title.toLowerCase();
        
        const categories = {
            'Technology': ['tech', 'programming', 'software', 'coding', 'developer', 'api', 'github'],
            'News': ['news', 'breaking', 'update', 'report'],
            'Entertainment': ['movie', 'music', 'game', 'entertainment', 'fun'],
            'Education': ['learn', 'tutorial', 'course', 'education', 'study', 'academy'],
            'Business': ['business', 'finance', 'money', 'investment', 'startup'],
            'Health': ['health', 'medical', 'fitness', 'wellness', 'medicine'],
            'Travel': ['travel', 'trip', 'vacation', 'hotel', 'flight'],
            'Food': ['food', 'recipe', 'cooking', 'restaurant', 'dining'],
            'Sports': ['sport', 'football', 'basketball', 'soccer', 'game'],
            'Science': ['science', 'research', 'study', 'discovery', 'experiment']
        };
        
        for (const [category, keywords] of Object.entries(categories)) {
            if (keywords.some(keyword => url.includes(keyword) || title.includes(keyword))) {
                return category;
            }
        }
        
        return 'General';
    }

    extractLinks() {
        const links = Array.from(document.querySelectorAll('a[href]'));
        
        return links.map(link => ({
            text: link.textContent.trim(),
            url: link.href,
            title: link.title || '',
            isExternal: this.isExternalLink(link.href),
            isDownload: this.isDownloadLink(link.href),
            isEmail: this.isEmailLink(link.href),
            isPhone: this.isPhoneLink(link.href)
        })).filter(link => link.text && link.url);
    }

    isExternalLink(url) {
        try {
            const linkUrl = new URL(url);
            return linkUrl.hostname !== window.location.hostname;
        } catch {
            return false;
        }
    }

    isDownloadLink(url) {
        const downloadExtensions = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.zip', '.rar', '.exe', '.dmg'];
        return downloadExtensions.some(ext => url.toLowerCase().includes(ext));
    }

    isEmailLink(url) {
        return url.startsWith('mailto:');
    }

    isPhoneLink(url) {
        return url.startsWith('tel:');
    }

    getPageMetadata() {
        const metadata = {
            title: document.title,
            description: this.getMetaDescription(),
            keywords: this.getMetaKeywords(),
            author: this.getMetaAuthor(),
            publishedDate: this.getPublishedDate(),
            modifiedDate: this.getModifiedDate(),
            ogTitle: this.getOpenGraphData('og:title'),
            ogDescription: this.getOpenGraphData('og:description'),
            ogImage: this.getOpenGraphData('og:image'),
            twitterCard: this.getTwitterCardData(),
            canonical: this.getCanonicalUrl(),
            robots: this.getRobotsMeta()
        };

        return metadata;
    }

    getMetaKeywords() {
        const metaKeywords = document.querySelector('meta[name="keywords"]');
        return metaKeywords ? metaKeywords.getAttribute('content') : '';
    }

    getMetaAuthor() {
        const metaAuthor = document.querySelector('meta[name="author"]');
        return metaAuthor ? metaAuthor.getAttribute('content') : '';
    }

    getPublishedDate() {
        const metaPublished = document.querySelector('meta[name="article:published_time"]') ||
                            document.querySelector('meta[property="article:published_time"]');
        return metaPublished ? metaPublished.getAttribute('content') : '';
    }

    getModifiedDate() {
        const metaModified = document.querySelector('meta[name="article:modified_time"]') ||
                            document.querySelector('meta[property="article:modified_time"]');
        return metaModified ? metaModified.getAttribute('content') : '';
    }

    getOpenGraphData(property) {
        const meta = document.querySelector(`meta[property="${property}"]`);
        return meta ? meta.getAttribute('content') : '';
    }

    getTwitterCardData() {
        const twitterCard = document.querySelector('meta[name="twitter:card"]');
        return twitterCard ? twitterCard.getAttribute('content') : '';
    }

    getCanonicalUrl() {
        const canonical = document.querySelector('link[rel="canonical"]');
        return canonical ? canonical.href : '';
    }

    getRobotsMeta() {
        const robots = document.querySelector('meta[name="robots"]');
        return robots ? robots.getAttribute('content') : '';
    }

    observePageChanges() {
        // Observe DOM changes for single-page applications
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                    // Page content has changed, could trigger re-analysis
                    this.handlePageChange();
                }
            });
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    handlePageChange() {
        // Handle page changes in SPAs
        // This could trigger re-analysis or update bookmark suggestions
        console.log('Page content changed, re-analyzing...');
    }

    // Utility method to highlight bookmarkable content
    highlightBookmarkableContent() {
        const bookmarkableElements = document.querySelectorAll('h1, h2, h3, .title, .heading, article, .content');
        
        bookmarkableElements.forEach(element => {
            element.style.outline = '2px dashed rgba(99, 102, 241, 0.3)';
            element.style.outlineOffset = '2px';
        });
    }

    // Remove highlights
    removeHighlights() {
        const highlightedElements = document.querySelectorAll('[style*="outline"]');
        highlightedElements.forEach(element => {
            element.style.outline = '';
            element.style.outlineOffset = '';
        });
    }
}

// Initialize the content script
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        new BookmarkLockerContent();
    });
} else {
    new BookmarkLockerContent();
}
