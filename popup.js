// Private Bookmark Locker - Popup JavaScript with Email Password Recovery
class BookmarkLocker {
    constructor() {
        this.bookmarks = [];
        this.filteredBookmarks = [];
        this.currentFilter = 'all';
        this.settings = {
            autoEncrypt: false,
            requirePassword: false,
            autoLock: false,
            bookmarksPerPage: 20
        };
        this.isUnlocked = false;
        this.lockTimer = null;
        this.resetEmail = '';
        this.verificationCode = '';
        this.resetAttempts = 0;
        this.maxResetAttempts = 3;
        
        this.init();
    }

    async init() {

        await this.loadSettings();
        await this.loadBookmarks();
        this.setupEventListeners();
        
        try {
            const { bookmarkLockerFirstRun } = await chrome.storage.sync.get(['bookmarkLockerFirstRun']);
            if (bookmarkLockerFirstRun) {
                // On first run, force password setup and gate access until set
                this.settings.requirePassword = true;
                await chrome.storage.sync.set({ bookmarkLockerSettings: this.settings });
                this.showSetPasswordModal();
                return;
            }
        } catch (e) {
            console.warn('First-run check failed, continuing with normal flow');
        }
        
        // Only gate with password if it's enabled AND a password actually exists
        const hasPassword = await this.hasStoredPassword();
        if (this.settings.requirePassword && hasPassword) {
            await this.checkPasswordProtection();
        } else {
            // If no password exists, ensure the toggle is effectively off
            if (!hasPassword && this.settings.requirePassword) {
                this.settings.requirePassword = false;
                try { await chrome.storage.sync.set({ bookmarkLockerSettings: this.settings }); } catch {}
            }
            this.showMainApp();
        }
    }

    async checkPasswordProtection() {
        const hasPassword = await this.hasStoredPassword();
        if (hasPassword) {
            this.showPasswordModal();
        } else {
            this.showSetPasswordModal();
        }
    }

    async hasStoredPassword() {
        try {
            const result = await chrome.storage.local.get(['bookmarkPassword']);
            return !!result.bookmarkPassword;
        } catch (error) {
            console.error('Error checking password:', error);
            return false;
        }
    }

    async storePassword(password) {
        try {
            const hashedPassword = await this.hashPassword(password);
            await chrome.storage.local.set({ bookmarkPassword: hashedPassword });
            return true;
        } catch (error) {
            console.error('Error storing password:', error);
            return false;
        }
    }

    async verifyPassword(password) {
        try {
            const result = await chrome.storage.local.get(['bookmarkPassword']);
            const storedHash = result.bookmarkPassword;
            if (!storedHash) return false;
            
            const hashedPassword = await this.hashPassword(password);
            return hashedPassword === storedHash;
        } catch (error) {
            console.error('Error verifying password:', error);
            return false;
        }
    }

    async hashPassword(password) {
        const encoder = new TextEncoder();
        const data = encoder.encode(password);
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    }

    // Email verification methods
    async sendVerificationEmail(email) {
        // In a real implementation, this would send an actual email
        // For demo purposes, we'll simulate the email sending
        console.log('Sending verification email to:', email);
        
        // Generate a 6-digit verification code
        this.verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
        
        // Store the verification code temporarily
        await chrome.storage.local.set({ 
            verificationCode: this.verificationCode,
            verificationEmail: email,
            verificationTime: Date.now()
        });
        
        // Simulate email sending delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // In a real app, you would send an actual email here
        // For demo, we'll show the code in console
        console.log('Verification code:', this.verificationCode);
        
        return true;
    }

    async verifyEmailCode(code) {
        try {
            const result = await chrome.storage.local.get(['verificationCode', 'verificationTime']);
            const storedCode = result.verificationCode;
            const verificationTime = result.verificationTime;
            
            if (!storedCode || !verificationTime) {
                return { success: false, message: 'No verification code found' };
            }
            
            // Check if code is expired (10 minutes)
            const now = Date.now();
            const codeAge = now - verificationTime;
            const tenMinutes = 10 * 60 * 1000;
            
            if (codeAge > tenMinutes) {
                return { success: false, message: 'Verification code has expired' };
            }
            
            if (code === storedCode) {
                // Clear the verification code
                await chrome.storage.local.remove(['verificationCode', 'verificationTime']);
                return { success: true, message: 'Code verified successfully' };
            } else {
                return { success: false, message: 'Invalid verification code' };
            }
        } catch (error) {
            console.error('Error verifying email code:', error);
            return { success: false, message: 'Error verifying code' };
        }
    }

    async storeUserInfo(email, securityQuestion, securityAnswer) {
        try {
            const hashedAnswer = await this.hashPassword(securityAnswer.toLowerCase().trim());
            await chrome.storage.local.set({
                userEmail: email,
                securityQuestion: securityQuestion,
                securityAnswer: hashedAnswer
            });
            return true;
        } catch (error) {
            console.error('Error storing user info:', error);
            return false;
        }
    }

    async verifySecurityAnswer(question, answer) {
        try {
            const result = await chrome.storage.local.get(['securityQuestion', 'securityAnswer']);
            const storedQuestion = result.securityQuestion;
            const storedAnswer = result.securityAnswer;
            
            if (!storedQuestion || !storedAnswer) {
                return false;
            }
            
            if (question !== storedQuestion) {
                return false;
            }
            
            const hashedAnswer = await this.hashPassword(answer.toLowerCase().trim());
            return hashedAnswer === storedAnswer;
        } catch (error) {
            console.error('Error verifying security answer:', error);
            return false;
        }
    }

    showPasswordModal() {
        const modal = document.getElementById('passwordModal');
        if (modal) {
            modal.classList.add('active');
            const passwordInput = document.getElementById('passwordInput');
            if (passwordInput) {
                passwordInput.focus();
            }
        }
    }

    showForgotPasswordModal() {
        const modal = document.getElementById('forgotPasswordModal');
        if (modal) {
            modal.classList.add('active');
        }
    }

    showEmailVerificationModal(email) {
        const modal = document.getElementById('emailVerificationModal');
        const emailAddress = document.getElementById('sentEmailAddress');
        
        if (modal && emailAddress) {
            emailAddress.textContent = email;
            modal.classList.add('active');
        }
    }

    showResetPasswordModal() {
        const modal = document.getElementById('resetPasswordModal');
        if (modal) {
            modal.classList.add('active');
        }
    }

    showSetPasswordModal() {
        const modal = document.getElementById('setPasswordModal');
        if (modal) {
            modal.classList.add('active');
        }
    }

    showMainApp() {
        const mainApp = document.getElementById('mainApp');
        const passwordModal = document.getElementById('passwordModal');
        const setPasswordModal = document.getElementById('setPasswordModal');
        const forgotPasswordModal = document.getElementById('forgotPasswordModal');
        const emailVerificationModal = document.getElementById('emailVerificationModal');
        const resetPasswordModal = document.getElementById('resetPasswordModal');
        
        if (mainApp) mainApp.classList.remove('hidden');
        if (passwordModal) passwordModal.classList.remove('active');
        if (setPasswordModal) setPasswordModal.classList.remove('active');
        if (forgotPasswordModal) forgotPasswordModal.classList.remove('active');
        if (emailVerificationModal) emailVerificationModal.classList.remove('active');
        if (resetPasswordModal) resetPasswordModal.classList.remove('active');
        
        this.isUnlocked = true;
        this.renderBookmarks();
        this.updateUI();
        
        // Start auto-lock timer if enabled
        if (this.settings.autoLock) {
            this.startAutoLockTimer();
        }
    }

    startAutoLockTimer() {
        if (this.lockTimer) {
            clearTimeout(this.lockTimer);
        }
        
        this.lockTimer = setTimeout(() => {
            this.lockApp();
        }, 5 * 60 * 1000); // 5 minutes
    }

    lockApp() {
        this.isUnlocked = false;
        const mainApp = document.getElementById('mainApp');
        if (mainApp) mainApp.classList.add('hidden');
        this.showPasswordModal();
    }

    setupEventListeners() {

        // Password protection events
        this.setupPasswordEvents();
        
        // Main app events
        this.setupMainAppEvents();
        
        // Modal events
        this.setupModalEvents();
        
        // Get current tab URL for quick bookmarking
        this.getCurrentTabUrl();
    }

    setupPasswordEvents() {
        // Password form submission
        const passwordForm = document.getElementById('passwordForm');
        if (passwordForm) {
            passwordForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handlePasswordSubmit();
            });
        }

        // Forgot password form submission
        const forgotPasswordForm = document.getElementById('forgotPasswordForm');
        if (forgotPasswordForm) {
            forgotPasswordForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleForgotPasswordSubmit();
            });
        }

        // Email verification form submission
        const emailVerificationForm = document.getElementById('emailVerificationForm');
        if (emailVerificationForm) {
            emailVerificationForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleEmailVerification();
            });
        }

        // Reset password form submission
        const resetPasswordForm = document.getElementById('resetPasswordForm');
        if (resetPasswordForm) {
            resetPasswordForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleResetPassword();
            });
        }

        // Set password form submission
        const setPasswordForm = document.getElementById('setPasswordForm');
        if (setPasswordForm) {
            setPasswordForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleSetPassword();
            });
        }

        // Center toggle for set password (toggles both new and confirm fields)
        const togglePasswordCenter = document.getElementById('togglePasswordCenter');
        if (togglePasswordCenter) {
            togglePasswordCenter.addEventListener('click', () => {
                const newPassword = document.getElementById('newPassword');
                const confirmPassword = document.getElementById('confirmPassword');
                if (!newPassword || !confirmPassword) return;
                const nextType = newPassword.type === 'password' ? 'text' : 'password';
                newPassword.type = nextType;
                confirmPassword.type = nextType;
                const icon = togglePasswordCenter.querySelector('i');
                if (icon) icon.className = nextType === 'password' ? 'fas fa-eye' : 'fas fa-eye-slash';
            });
        }

        // Change password form submission
        const changePasswordForm = document.getElementById('changePasswordForm');
        if (changePasswordForm) {
            changePasswordForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleChangePassword();
            });
        }

        // Password toggle buttons
        this.setupPasswordToggleButtons();

        // Password strength checking
        const newPasswordInput = document.getElementById('newPassword');
        const newPasswordResetInput = document.getElementById('newPasswordReset');
        
        if (newPasswordInput) {
            newPasswordInput.addEventListener('input', () => {
                this.checkPasswordStrength('newPassword', 'strengthFill', 'strengthText');
            });
        }
        
        if (newPasswordResetInput) {
            newPasswordResetInput.addEventListener('input', () => {
                this.checkPasswordStrength('newPasswordReset', 'strengthFillReset', 'strengthTextReset');
            });
        }

        // Forgot password button
        const forgotPasswordBtn = document.getElementById('forgotPassword');
        if (forgotPasswordBtn) {
            forgotPasswordBtn.addEventListener('click', () => {
                this.showForgotPasswordModal();
            });
        }

        // Resend code button
        const resendCodeBtn = document.getElementById('resendCode');
        if (resendCodeBtn) {
            resendCodeBtn.addEventListener('click', () => {
                this.handleResendCode();
            });
        }

        // Change email button
        const changeEmailBtn = document.getElementById('changeEmail');
        if (changeEmailBtn) {
            changeEmailBtn.addEventListener('click', () => {
                this.showForgotPasswordModal();
            });
        }
    }

    setupPasswordToggleButtons() {
        const toggleButtons = [
            { button: 'togglePassword', input: 'passwordInput' },
            { button: 'toggleNewPassword', input: 'newPassword' },
            { button: 'toggleConfirmPassword', input: 'confirmPassword' },
            { button: 'toggleNewPasswordReset', input: 'newPasswordReset' },
            { button: 'toggleConfirmPasswordReset', input: 'confirmPasswordReset' },
            { button: 'toggleCurrentPassword', input: 'currentPassword' },
            { button: 'toggleNewPasswordChange', input: 'newPasswordChange' },
            { button: 'toggleConfirmPasswordChange', input: 'confirmPasswordChange' }
        ];

        toggleButtons.forEach(({ button, input }) => {
            const toggleBtn = document.getElementById(button);
            const inputField = document.getElementById(input);
            
            if (toggleBtn && inputField) {
                toggleBtn.addEventListener('click', () => {
                    const type = inputField.type === 'password' ? 'text' : 'password';
                    inputField.type = type;
                    const icon = toggleBtn.querySelector('i');
                    if (icon) {
                        icon.className = type === 'password' ? 'fas fa-eye' : 'fas fa-eye-slash';
                    }
                });
            }
        });
    }

    async handlePasswordSubmit() {
        const passwordInput = document.getElementById('passwordInput');
        if (!passwordInput) return;

        const password = passwordInput.value;
        if (!password) {
            this.showNotification('Please enter a password', 'error');
            return;
        }

        const isValid = await this.verifyPassword(password);
        if (isValid) {
            passwordInput.value = '';
            this.showMainApp();
            this.showNotification('Welcome back!', 'success');
        } else {
            this.showNotification('Incorrect password', 'error');
            passwordInput.value = '';
        }
    }

    async handleForgotPasswordSubmit() {
        const emailInput = document.getElementById('resetEmail');
        const securityQuestionSelect = document.getElementById('securityQuestion');
        const securityAnswerInput = document.getElementById('securityAnswer');
        
        if (!emailInput || !securityQuestionSelect || !securityAnswerInput) return;

        const email = emailInput.value.trim();
        const securityQuestion = securityQuestionSelect.value;
        const securityAnswer = securityAnswerInput.value.trim();

        if (!email || !securityQuestion || !securityAnswer) {
            this.showNotification('Please fill in all fields', 'error');
            return;
        }

        if (!this.isValidEmail(email)) {
            this.showNotification('Please enter a valid email address', 'error');
            return;
        }

        // Check if this is a valid user
        const isValidUser = await this.verifySecurityAnswer(securityQuestion, securityAnswer);
        if (!isValidUser) {
            this.resetAttempts++;
            if (this.resetAttempts >= this.maxResetAttempts) {
                this.showNotification('Too many failed attempts. Please try again later.', 'error');
                return;
            }
            this.showNotification('Invalid security answer. Please try again.', 'error');
            return;
        }

        // Reset attempts on successful verification
        this.resetAttempts = 0;
        this.resetEmail = email;

        // Direct reset flow using security question only
        this.closeModal('forgotPasswordModal');
        this.showResetPasswordModal();
        this.showNotification('Security answer verified. Set a new password.', 'success');
    }

    async handleEmailVerification() {
        const codeInput = document.getElementById('verificationCode');
        if (!codeInput) return;

        const code = codeInput.value.trim();
        if (!code) {
            this.showNotification('Please enter the verification code', 'error');
            return;
        }

        if (code.length !== 6) {
            this.showNotification('Please enter a 6-digit verification code', 'error');
            return;
        }

        try {
            const result = await this.verifyEmailCode(code);
            if (result.success) {
                this.closeModal('emailVerificationModal');
                this.showResetPasswordModal();
                this.showNotification('Email verified successfully!', 'success');
            } else {
                this.showNotification(result.message, 'error');
            }
        } catch (error) {
            console.error('Error verifying email code:', error);
            this.showNotification('Error verifying code', 'error');
        }
    }

    async handleResetPassword() {
        const newPasswordInput = document.getElementById('newPasswordReset');
        const confirmPasswordInput = document.getElementById('confirmPasswordReset');
        
        if (!newPasswordInput || !confirmPasswordInput) return;

        const newPassword = newPasswordInput.value;
        const confirmPassword = confirmPasswordInput.value;

        if (!newPassword || !confirmPassword) {
            this.showNotification('Please fill in all fields', 'error');
            return;
        }

        if (newPassword !== confirmPassword) {
            this.showNotification('Passwords do not match', 'error');
            return;
        }

        if (newPassword.length < 6) {
            this.showNotification('Password must be at least 6 characters', 'error');
            return;
        }

        const success = await this.storePassword(newPassword);
        if (success) {
            newPasswordInput.value = '';
            confirmPasswordInput.value = '';
            this.closeModal('resetPasswordModal');
            this.showMainApp();
            this.showNotification('Password reset successfully!', 'success');
        } else {
            this.showNotification('Error resetting password', 'error');
        }
    }

    async handleResendCode() {
        if (!this.resetEmail) {
            this.showNotification('No email address found', 'error');
            return;
        }

        try {
            const success = await this.sendVerificationEmail(this.resetEmail);
            if (success) {
                this.showNotification('Verification code resent', 'success');
            } else {
                this.showNotification('Failed to resend verification code', 'error');
            }
        } catch (error) {
            console.error('Error resending verification code:', error);
            this.showNotification('Error resending code', 'error');
        }
    }

    async handleSetPassword() {
        const newPasswordInput = document.getElementById('newPassword');
        const confirmPasswordInput = document.getElementById('confirmPassword');
        const userEmailInput = document.getElementById('userEmail');
        const securityQuestionSelect = document.getElementById('securityQuestionSetup');
        const securityAnswerInput = document.getElementById('securityAnswerSetup');
        
        if (!newPasswordInput || !confirmPasswordInput || !userEmailInput || !securityQuestionSelect || !securityAnswerInput) return;

        const newPassword = newPasswordInput.value;
        const confirmPassword = confirmPasswordInput.value;
        const userEmail = userEmailInput.value.trim();
        const securityQuestion = securityQuestionSelect.value;
        const securityAnswer = securityAnswerInput.value.trim();

        if (!newPassword || !confirmPassword || !userEmail || !securityQuestion || !securityAnswer) {
            this.showNotification('Please fill in all fields', 'error');
            return;
        }

        if (newPassword !== confirmPassword) {
            this.showNotification('Passwords do not match', 'error');
            return;
        }

        if (newPassword.length < 6) {
            this.showNotification('Password must be at least 6 characters', 'error');
            return;
        }

        if (!this.isValidEmail(userEmail)) {
            this.showNotification('Please enter a valid email address', 'error');
            return;
        }

        const passwordSuccess = await this.storePassword(newPassword);
        const userInfoSuccess = await this.storeUserInfo(userEmail, securityQuestion, securityAnswer);
        
        if (passwordSuccess && userInfoSuccess) {
            newPasswordInput.value = '';
            confirmPasswordInput.value = '';
            userEmailInput.value = '';
            securityQuestionSelect.value = '';
            securityAnswerInput.value = '';
            try { await chrome.storage.sync.set({ bookmarkLockerFirstRun: false }); } catch {}
            this.showMainApp();
            this.showNotification('Password set successfully!', 'success');
        } else {
            this.showNotification('Error setting password or recovery info', 'error');
        }
    }

    async handleChangePassword() {
        const currentPasswordInput = document.getElementById('currentPassword');
        const newPasswordInput = document.getElementById('newPasswordChange');
        const confirmPasswordInput = document.getElementById('confirmPasswordChange');
        
        if (!currentPasswordInput || !newPasswordInput || !confirmPasswordInput) return;

        const currentPassword = currentPasswordInput.value;
        const newPassword = newPasswordInput.value;
        const confirmPassword = confirmPasswordInput.value;

        if (!currentPassword || !newPassword || !confirmPassword) {
            this.showNotification('Please fill in all fields', 'error');
            return;
        }

        const isCurrentValid = await this.verifyPassword(currentPassword);
        if (!isCurrentValid) {
            this.showNotification('Current password is incorrect', 'error');
            return;
        }

        if (newPassword !== confirmPassword) {
            this.showNotification('New passwords do not match', 'error');
            return;
        }

        if (newPassword.length < 6) {
            this.showNotification('New password must be at least 6 characters', 'error');
            return;
        }

        const success = await this.storePassword(newPassword);
        if (success) {
            currentPasswordInput.value = '';
            newPasswordInput.value = '';
            confirmPasswordInput.value = '';
            this.closeModal('changePasswordModal');
            this.showNotification('Password changed successfully!', 'success');
        } else {
            this.showNotification('Error changing password', 'error');
        }
    }

    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    checkPasswordStrength(passwordInputId, strengthFillId, strengthTextId) {
        const passwordInput = document.getElementById(passwordInputId);
        const strengthFill = document.getElementById(strengthFillId);
        const strengthText = document.getElementById(strengthTextId);
        
        if (!passwordInput || !strengthFill || !strengthText) return;

        const password = passwordInput.value;
        let strength = 0;
        let strengthLabel = '';

        if (password.length >= 6) strength++;
        if (password.length >= 8) strength++;
        if (/[A-Z]/.test(password)) strength++;
        if (/[a-z]/.test(password)) strength++;
        if (/[0-9]/.test(password)) strength++;
        if (/[^A-Za-z0-9]/.test(password)) strength++;

        strengthFill.className = 'strength-fill';
        
        if (strength <= 2) {
            strengthFill.classList.add('weak');
            strengthLabel = 'Weak';
        } else if (strength <= 4) {
            strengthFill.classList.add('fair');
            strengthLabel = 'Fair';
        } else if (strength <= 5) {
            strengthFill.classList.add('good');
            strengthLabel = 'Good';
        } else {
            strengthFill.classList.add('strong');
            strengthLabel = 'Strong';
        }

        strengthText.textContent = strengthLabel;
    }

    setupMainAppEvents() {
        // Search functionality
        const searchInput = document.getElementById('searchInput');
        const clearSearch = document.getElementById('clearSearch');
        
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.filterBookmarks(e.target.value);
                this.updateClearButton(e.target.value);
            });
        }
        
        if (clearSearch) {
            clearSearch.addEventListener('click', () => {
                if (searchInput) {
                    searchInput.value = '';
                    this.filterBookmarks('');
                    this.updateClearButton('');
                }
            });
        }

        // Filter tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setActiveFilter(e.currentTarget.dataset.filter);
            });
        });

        // Add bookmark buttons
        const addBookmarkBtn = document.getElementById('addBookmarkBtn');
        const addFirstBookmark = document.getElementById('addFirstBookmark');
        
        if (addBookmarkBtn) {
            addBookmarkBtn.addEventListener('click', () => {
                this.openAddBookmarkModal();
            });
        }
        
        if (addFirstBookmark) {
            addFirstBookmark.addEventListener('click', () => {
                this.openAddBookmarkModal();
            });
        }

        // Settings button
        const settingsBtn = document.getElementById('settingsBtn');
        if (settingsBtn) {
            settingsBtn.addEventListener('click', () => {
                this.openSettingsModal();
            });
        }

        // Change password button
        const changePasswordBtn = document.getElementById('changePasswordBtn');
        if (changePasswordBtn) {
            changePasswordBtn.addEventListener('click', () => {
                this.openChangePasswordModal();
            });
        }

        // Lock button
        const lockBtn = document.getElementById('lockBtn');
        if (lockBtn) {
            lockBtn.addEventListener('click', () => {
                this.lockApp();
            });
        }

        // Form submission - both form submit and button click
        const bookmarkForm = document.getElementById('bookmarkForm');
        if (bookmarkForm) {
            bookmarkForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveBookmark();
            });
        }

        // Save bookmark button - direct click handler
        const saveBookmarkBtn = document.getElementById('saveBookmark');
        if (saveBookmarkBtn) {
            saveBookmarkBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.saveBookmark();
            });
        }

        // Settings form
        const saveSettings = document.getElementById('saveSettings');
        if (saveSettings) {
            saveSettings.addEventListener('click', () => {
                this.saveSettings();
            });
        }

        // Reset all data button
        const resetAllDataBtn = document.getElementById('resetAllDataBtn');
        if (resetAllDataBtn) {
            resetAllDataBtn.addEventListener('click', () => {
                this.resetAllData();
            });
        }
    }

    setupModalEvents() {
        // Add bookmark modal
        const closeModal = document.getElementById('closeModal');
        const cancelBookmark = document.getElementById('cancelBookmark');
        
        if (closeModal) {
            closeModal.addEventListener('click', () => {
                this.closeModal('addBookmarkModal');
            });
        }
        
        if (cancelBookmark) {
            cancelBookmark.addEventListener('click', () => {
                this.closeModal('addBookmarkModal');
            });
        }

        // Settings modal
        const closeSettingsModal = document.getElementById('closeSettingsModal');
        const cancelSettings = document.getElementById('cancelSettings');
        
        if (closeSettingsModal) {
            closeSettingsModal.addEventListener('click', () => {
                this.closeModal('settingsModal');
            });
        }
        
        if (cancelSettings) {
            cancelSettings.addEventListener('click', () => {
                this.closeModal('settingsModal');
            });
        }

        // Forgot password modal
        const cancelForgotPassword = document.getElementById('cancelForgotPassword');
        const sendResetEmail = document.getElementById('sendResetEmail');
        
        if (cancelForgotPassword) {
            cancelForgotPassword.addEventListener('click', () => {
                this.closeModal('forgotPasswordModal');
            });
        }
        
        if (sendResetEmail) {
            sendResetEmail.addEventListener('click', () => {
                this.handleForgotPasswordSubmit();
            });
        }

        // Email verification modal
        const cancelVerification = document.getElementById('cancelVerification');
        const verifyCode = document.getElementById('verifyCode');
        
        if (cancelVerification) {
            cancelVerification.addEventListener('click', () => {
                this.closeModal('emailVerificationModal');
            });
        }
        
        if (verifyCode) {
            verifyCode.addEventListener('click', () => {
                this.handleEmailVerification();
            });
        }

        // Reset password modal
        const cancelResetPassword = document.getElementById('cancelResetPassword');
        const saveNewPassword = document.getElementById('saveNewPassword');
        
        if (cancelResetPassword) {
            cancelResetPassword.addEventListener('click', () => {
                this.closeModal('resetPasswordModal');
            });
        }
        
        if (saveNewPassword) {
            saveNewPassword.addEventListener('click', () => {
                this.handleResetPassword();
            });
        }

        // Set password modal
        const cancelSetPassword = document.getElementById('cancelSetPassword');
        const savePassword = document.getElementById('savePassword');
        
        if (cancelSetPassword) {
            cancelSetPassword.addEventListener('click', () => {
                this.closeModal('setPasswordModal');
            });
        }
        
        if (savePassword) {
            savePassword.addEventListener('click', () => {
                this.handleSetPassword();
            });
        }

        // Change password modal
        const cancelChangePassword = document.getElementById('cancelChangePassword');
        const saveChangePassword = document.getElementById('saveChangePassword');
        
        if (cancelChangePassword) {
            cancelChangePassword.addEventListener('click', () => {
                this.closeModal('changePasswordModal');
            });
        }
        
        if (saveChangePassword) {
            saveChangePassword.addEventListener('click', () => {
                this.handleChangePassword();
            });
        }

        // Close modals on backdrop click
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeModal(modal.id);
                }
            });
        });
    }

    async getCurrentTabUrl() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tab && tab.url) {
                const urlInput = document.getElementById('bookmarkUrl');
                const titleInput = document.getElementById('bookmarkTitle');
                
                if (urlInput) {
                    urlInput.value = tab.url;
                }
                
                if (titleInput && !titleInput.value) {
                    titleInput.value = tab.title || new URL(tab.url).hostname;
                }
            }
        } catch (error) {
            console.log('Could not get current tab URL:', error);
        }
    }

    async loadSettings() {
        try {
            const result = await chrome.storage.sync.get(['bookmarkLockerSettings']);
            if (result.bookmarkLockerSettings) {
                this.settings = { ...this.settings, ...result.bookmarkLockerSettings };
            }
        } catch (error) {
            console.error('Error loading settings:', error);
        }
    }

    async saveSettings() {
        try {
            const autoEncrypt = document.getElementById('autoEncrypt');
            const requirePassword = document.getElementById('requirePassword');
            const autoLock = document.getElementById('autoLock');
            const bookmarksPerPage = document.getElementById('bookmarksPerPage');
            
            if (autoEncrypt) this.settings.autoEncrypt = autoEncrypt.checked;
            if (requirePassword) this.settings.requirePassword = requirePassword.checked;
            if (autoLock) this.settings.autoLock = autoLock.checked;
            if (bookmarksPerPage) this.settings.bookmarksPerPage = parseInt(bookmarksPerPage.value);
            
            await chrome.storage.sync.set({ bookmarkLockerSettings: this.settings });
            this.closeModal('settingsModal');
            this.showNotification('Settings saved successfully!', 'success');
        } catch (error) {
            console.error('Error saving settings:', error);
            this.showNotification('Error saving settings', 'error');
        }
    }

    async loadBookmarks() {
        try {
            const result = await chrome.storage.local.get(['bookmarkLockerData']);
            this.bookmarks = result.bookmarkLockerData || [];
            this.filteredBookmarks = [...this.bookmarks];
        } catch (error) {
            console.error('Error loading bookmarks:', error);
            this.bookmarks = [];
            this.filteredBookmarks = [];
        }
    }

    async saveBookmarks() {
        try {
            await chrome.storage.local.set({ bookmarkLockerData: this.bookmarks });
        } catch (error) {
            console.error('Error saving bookmarks:', error);
            this.showNotification('Error saving bookmarks', 'error');
        }
    }

    filterBookmarks(searchTerm) {
        const term = searchTerm.toLowerCase();
        
        this.filteredBookmarks = this.bookmarks.filter(bookmark => {
            const matchesSearch = !term || 
                bookmark.title.toLowerCase().includes(term) ||
                bookmark.url.toLowerCase().includes(term) ||
                (bookmark.description && bookmark.description.toLowerCase().includes(term));
            
            const matchesFilter = this.currentFilter === 'all' ||
                (this.currentFilter === 'favorites' && bookmark.favorite) ||
                (this.currentFilter === 'recent' && this.isRecent(bookmark));
            
            return matchesSearch && matchesFilter;
        });
        
        this.renderBookmarks();
    }

    isRecent(bookmark) {
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        return new Date(bookmark.dateAdded) > oneWeekAgo;
    }

    setActiveFilter(filter) {
        this.currentFilter = filter;
        
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        const activeBtn = document.querySelector(`[data-filter="${filter}"]`);
        if (activeBtn) {
            activeBtn.classList.add('active');
        }
        
        // Re-filter bookmarks
        const searchInput = document.getElementById('searchInput');
        const searchTerm = searchInput ? searchInput.value : '';
        this.filterBookmarks(searchTerm);
    }

    renderBookmarks() {
        if (!this.isUnlocked) return;
        
        const bookmarksList = document.getElementById('bookmarksList');
        const emptyState = document.getElementById('emptyState');
        
        if (!bookmarksList || !emptyState) {
            console.error('Required DOM elements not found');
            return;
        }
        
        if (this.filteredBookmarks.length === 0) {
            bookmarksList.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }
        
        bookmarksList.style.display = 'block';
        emptyState.style.display = 'none';
        
        bookmarksList.innerHTML = this.filteredBookmarks.map(bookmark => this.createBookmarkHTML(bookmark)).join('');
        
        // Add event listeners to bookmark items
        this.attachBookmarkEventListeners();
    }

    createBookmarkHTML(bookmark) {
        const date = new Date(bookmark.dateAdded).toLocaleDateString();
        const description = bookmark.description ? `<div class="bookmark-description">${this.escapeHtml(bookmark.description)}</div>` : '';
        const favoriteClass = bookmark.favorite ? 'active' : '';
        const encryptedIcon = bookmark.encrypted ? '<i class="fas fa-lock" style="color: var(--success-color); font-size: 0.75rem;"></i>' : '';
        
        return `
            <div class="bookmark-item" data-id="${bookmark.id}">
                <div class="bookmark-header">
                    <div>
                        <div class="bookmark-title">${this.escapeHtml(bookmark.title)} ${encryptedIcon}</div>
                        <a href="${this.escapeHtml(bookmark.url)}" class="bookmark-url" target="_blank">${this.escapeHtml(bookmark.url)}</a>
                    </div>
                    <div class="bookmark-actions">
                        <button class="bookmark-action favorite ${favoriteClass}" data-action="toggle-favorite" title="Toggle favorite">
                            <i class="fas fa-star"></i>
                        </button>
                        <button class="bookmark-action" data-action="edit" title="Edit bookmark">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="bookmark-action" data-action="delete" title="Delete bookmark">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                ${description}
                <div class="bookmark-meta">
                    <span class="bookmark-date">Added ${date}</span>
                    <div class="bookmark-tags">
                        ${bookmark.tags ? bookmark.tags.map(tag => `<span class="bookmark-tag">${this.escapeHtml(tag)}</span>`).join('') : ''}
                    </div>
                </div>
            </div>
        `;
    }

    attachBookmarkEventListeners() {
        document.querySelectorAll('.bookmark-item').forEach(item => {
            // Click to open bookmark
            item.addEventListener('click', (e) => {
                if (!e.target.closest('.bookmark-actions')) {
                    const bookmarkId = item.dataset.id;
                    const bookmark = this.bookmarks.find(b => b.id === bookmarkId);
                    if (bookmark) {
                        chrome.tabs.create({ url: bookmark.url });
                    }
                }
            });

            // Action buttons
            item.querySelectorAll('.bookmark-action').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const action = btn.dataset.action;
                    const bookmarkId = item.dataset.id;
                    
                    switch (action) {
                        case 'toggle-favorite':
                            this.toggleFavorite(bookmarkId);
                            break;
                        case 'edit':
                            this.editBookmark(bookmarkId);
                            break;
                        case 'delete':
                            this.deleteBookmark(bookmarkId);
                            break;
                    }
                });
            });
        });
    }

    async toggleFavorite(bookmarkId) {
        const bookmark = this.bookmarks.find(b => b.id === bookmarkId);
        if (bookmark) {
            bookmark.favorite = !bookmark.favorite;
            await this.saveBookmarks();
            this.renderBookmarks();
        }
    }

    async deleteBookmark(bookmarkId) {
        if (confirm('Are you sure you want to delete this bookmark?')) {
            this.bookmarks = this.bookmarks.filter(b => b.id !== bookmarkId);
            await this.saveBookmarks();
            const searchInput = document.getElementById('searchInput');
            const searchTerm = searchInput ? searchInput.value : '';
            this.filterBookmarks(searchTerm);
        }
    }

    editBookmark(bookmarkId) {
        const bookmark = this.bookmarks.find(b => b.id === bookmarkId);
        if (bookmark) {
            const titleInput = document.getElementById('bookmarkTitle');
            const urlInput = document.getElementById('bookmarkUrl');
            const descriptionInput = document.getElementById('bookmarkDescription');
            const favoriteInput = document.getElementById('bookmarkFavorite');
            const encryptInput = document.getElementById('bookmarkEncrypt');
            const form = document.getElementById('bookmarkForm');
            
            if (titleInput) titleInput.value = bookmark.title;
            if (urlInput) urlInput.value = bookmark.url;
            if (descriptionInput) descriptionInput.value = bookmark.description || '';
            if (favoriteInput) favoriteInput.checked = bookmark.favorite || false;
            if (encryptInput) encryptInput.checked = bookmark.encrypted || false;
            
            // Store the bookmark ID for updating
            if (form) {
                form.dataset.editingId = bookmarkId;
            }
            
            this.openAddBookmarkModal();
        }
    }

    openAddBookmarkModal() {
        const form = document.getElementById('bookmarkForm');
        const modal = document.getElementById('addBookmarkModal');
        
        if (!form || !modal) {
            console.error('Required modal elements not found');
            return;
        }
        
        // Clear form if not editing
        if (!form.dataset.editingId) {
            form.reset();
            this.getCurrentTabUrl();
        }
        
        modal.classList.add('active');
    }

    openSettingsModal() {
        const modal = document.getElementById('settingsModal');
        const autoEncrypt = document.getElementById('autoEncrypt');
        const requirePassword = document.getElementById('requirePassword');
        const autoLock = document.getElementById('autoLock');
        const bookmarksPerPage = document.getElementById('bookmarksPerPage');
        
        if (!modal) {
            console.error('Settings modal not found');
            return;
        }
        
        // Load current settings into form
        if (autoEncrypt) autoEncrypt.checked = this.settings.autoEncrypt;
        if (requirePassword) requirePassword.checked = this.settings.requirePassword;
        if (autoLock) autoLock.checked = this.settings.autoLock;
        if (bookmarksPerPage) bookmarksPerPage.value = this.settings.bookmarksPerPage;
        
        modal.classList.add('active');
    }

    openChangePasswordModal() {
        const modal = document.getElementById('changePasswordModal');
        if (modal) {
            modal.classList.add('active');
        }
    }

    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (!modal) {
            console.error(`Modal ${modalId} not found`);
            return;
        }
        
        modal.classList.remove('active');
        
        // Clear form if closing add bookmark modal
        if (modalId === 'addBookmarkModal') {
            const form = document.getElementById('bookmarkForm');
            if (form) {
                form.reset();
                delete form.dataset.editingId;
            }
        }
    }

    async saveBookmark() {
        if (!this.isUnlocked) {
            this.showNotification('Please unlock the app first', 'error');
            return;
        }
        
        console.log('Save bookmark function called');
        
        const form = document.getElementById('bookmarkForm');
        if (!form) {
            console.error('Bookmark form not found');
            this.showNotification('Error: Form not found', 'error');
            return;
        }
        
        const isEditing = form.dataset.editingId;
        console.log('Is editing:', isEditing);
        
        const titleInput = document.getElementById('bookmarkTitle');
        const urlInput = document.getElementById('bookmarkUrl');
        const descriptionInput = document.getElementById('bookmarkDescription');
        const favoriteInput = document.getElementById('bookmarkFavorite');
        const encryptInput = document.getElementById('bookmarkEncrypt');
        
        if (!titleInput || !urlInput) {
            console.error('Required form inputs not found');
            this.showNotification('Error: Required inputs not found', 'error');
            return;
        }
        
        const bookmarkData = {
            title: titleInput.value.trim(),
            url: urlInput.value.trim(),
            description: descriptionInput ? descriptionInput.value.trim() : '',
            favorite: favoriteInput ? favoriteInput.checked : false,
            encrypted: encryptInput ? (encryptInput.checked || this.settings.autoEncrypt) : false,
            dateAdded: new Date().toISOString(),
            tags: []
        };

        console.log('Bookmark data:', bookmarkData);

        // Validate required fields
        if (!bookmarkData.title || !bookmarkData.url) {
            this.showNotification('Please fill in all required fields', 'error');
            return;
        }

        // Validate URL
        try {
            new URL(bookmarkData.url);
        } catch {
            this.showNotification('Please enter a valid URL', 'error');
            return;
        }

        try {
            if (isEditing) {
                // Update existing bookmark
                const bookmarkIndex = this.bookmarks.findIndex(b => b.id === isEditing);
                if (bookmarkIndex !== -1) {
                    this.bookmarks[bookmarkIndex] = { ...this.bookmarks[bookmarkIndex], ...bookmarkData };
                    console.log('Updated bookmark at index:', bookmarkIndex);
                }
            } else {
                // Add new bookmark
                bookmarkData.id = this.generateId();
                this.bookmarks.unshift(bookmarkData);
                console.log('Added new bookmark with ID:', bookmarkData.id);
            }

            await this.saveBookmarks();
            console.log('Bookmarks saved to storage');
            
            this.closeModal('addBookmarkModal');
            
            const searchInput = document.getElementById('searchInput');
            const searchTerm = searchInput ? searchInput.value : '';
            this.filterBookmarks(searchTerm);
            
            this.showNotification(isEditing ? 'Bookmark updated!' : 'Bookmark added!', 'success');
        } catch (error) {
            console.error('Error saving bookmark:', error);
            this.showNotification('Error saving bookmark: ' + error.message, 'error');
        }
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    updateClearButton(value) {
        const clearBtn = document.getElementById('clearSearch');
        if (clearBtn) {
            if (value) {
                clearBtn.classList.add('visible');
            } else {
                clearBtn.classList.remove('visible');
            }
        }
    }

    async resetAllData() {
        if (!confirm('This will clear all bookmarks and settings, and require setting a new password. Continue?')) return;
        try {
            await chrome.storage.local.clear();
            await chrome.storage.sync.clear();
            await chrome.storage.sync.set({ bookmarkLockerFirstRun: true });
            this.showNotification('All data cleared. Please set a new password.', 'success');
            setTimeout(() => {
                location.reload();
            }, 400);
        } catch (e) {
            console.error('Error clearing data:', e);
            this.showNotification('Error clearing data', 'error');
        }
    }

    updateUI() {
        // Update bookmark count in header or other UI elements
        const bookmarkCount = this.bookmarks.length;
        // You can add UI updates here
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        // Style the notification
        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            background: type === 'success' ? 'var(--success-color)' : 
                       type === 'error' ? 'var(--error-color)' : 'var(--primary-color)',
            color: 'white',
            padding: '1rem 1.5rem',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-lg)',
            zIndex: '10000',
            fontSize: '0.875rem',
            fontWeight: '500',
            transform: 'translateX(100%)',
            transition: 'transform 0.3s ease-out'
        });
        
        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (document.body.contains(notification)) {
                    document.body.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Bust CSS cache to reflect latest styles
    const cssLink = document.querySelector('link[href^="popup.css"]');
    if (cssLink) {
        const base = 'popup.css';
        const v = Date.now().toString();
        cssLink.setAttribute('href', `${base}?v=${v}`);
    }
    console.log('BookmarkLocker initializing...');
    new BookmarkLocker();
});
