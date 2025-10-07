// ============================================
// RESUME BUILDER - MAIN JAVASCRIPT
// ============================================

// Wait for Firebase to be available
function waitForFirebase(callback) {
    if (window.firebase) {
        callback();
    } else {
        setTimeout(() => waitForFirebase(callback), 100);
    }
}

// ============================================
// FIREBASE CONFIGURATION & INITIALIZATION
// ============================================
let firebaseApp, auth, db;

waitForFirebase(() => {
    // Firebase configuration
    const firebaseConfig = {
        apiKey: "YOUR_API_KEY",
        authDomain: "YOUR_AUTH_DOMAIN",
        projectId: "YOUR_PROJECT_ID",
        storageBucket: "YOUR_STORAGE_BUCKET",
        messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
        appId: "YOUR_APP_ID"
    };

    // Initialize Firebase
    try {
        firebaseApp = window.firebase.initializeApp(firebaseConfig);
        auth = window.firebase.getAuth(firebaseApp);
        db = window.firebase.getFirestore(firebaseApp);
        console.log("Firebase initialized successfully");
        initializeAuth();
    } catch (error) {
        console.error("Firebase initialization error:", error);
    }
});

// ============================================
// GLOBAL VARIABLES
// ============================================
let currentStep = 0;
let resumeData = {
    personal: {},
    education: [],
    experience: [],
    skills: '',
    summary: ''
};
let currentUser = null;

// ============================================
// INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    initializeEventListeners();
    initializeAnimations();
    loadFromStorage();
    updatePreview();
});

function initializeApp() {
    // Show landing page by default
    showLandingPage();
    
    // Initialize theme
    initializeTheme();
    
    // Check for tutorial
    if (!sessionStorage.getItem('tutorialShown')) {
        showTutorial();
    }
    
    // Animate statistics
    animateStatistics();
}

// ============================================
// LANDING PAGE & NAVIGATION
// ============================================
function showLandingPage() {
    document.getElementById('landing-page').classList.remove('hidden');
    document.getElementById('resume-app').classList.add('hidden');
}

function showResumeApp() {
    document.getElementById('landing-page').classList.add('hidden');
    document.getElementById('resume-app').classList.remove('hidden');
    document.getElementById('animated-character-container').classList.remove('hidden');
}

// ============================================
// EVENT LISTENERS
// ============================================
function initializeEventListeners() {
    // Landing page buttons
    document.getElementById('get-started-btn')?.addEventListener('click', showResumeApp);
    document.getElementById('get-started-btn-bottom')?.addEventListener('click', showResumeApp);
    document.getElementById('learn-more-btn')?.addEventListener('click', () => {
        document.getElementById('about-section').scrollIntoView({ behavior: 'smooth' });
    });

    // Navigation buttons
    document.getElementById('next-step')?.addEventListener('click', nextStep);
    document.getElementById('prev-step')?.addEventListener('click', prevStep);

    // Form navigation from header
    document.querySelectorAll('[data-step]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const step = parseInt(e.target.getAttribute('data-step'));
            goToStep(step);
        });
    });

    // Add education/experience buttons
    document.getElementById('add-education')?.addEventListener('click', addEducationEntry);
    document.getElementById('add-experience')?.addEventListener('click', addExperienceEntry);

    // Export/Import buttons
    document.getElementById('download-pdf')?.addEventListener('click', downloadPDF);
    document.getElementById('export-json')?.addEventListener('click', exportJSON);
    document.getElementById('import-json-input')?.addEventListener('change', importJSON);
    
    // Mobile export/import
    document.getElementById('mobile-download-pdf')?.addEventListener('click', downloadPDF);
    document.getElementById('mobile-export-json')?.addEventListener('click', exportJSON);
    document.getElementById('mobile-import-json')?.addEventListener('click', () => {
        document.getElementById('mobile-import-json-input').click();
    });
    document.getElementById('mobile-import-json-input')?.addEventListener('change', importJSON);

    // Theme toggle
    document.getElementById('theme-toggle')?.addEventListener('click', toggleTheme);

    // Color palette
    document.querySelectorAll('[data-theme]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const theme = e.target.getAttribute('data-theme');
            changeColorTheme(theme);
        });
    });

    // Template selector
    document.getElementById('template-select')?.addEventListener('change', updatePreview);

    // AI suggestion
    document.getElementById('ai-suggest-summary')?.addEventListener('click', generateAISummary);

    // Hamburger menu
    document.getElementById('hamburger-menu')?.addEventListener('click', toggleMobileMenu);

    // Form inputs - auto-save
    document.getElementById('resume-form')?.addEventListener('input', debounce(() => {
        saveFormData();
        updatePreview();
        updateAnalytics();
    }, 500));

    // Auth buttons
    document.getElementById('auth-button')?.addEventListener('click', showAuthModal);
    document.getElementById('auth-close-button')?.addEventListener('click', hideAuthModal);
    document.getElementById('logout-button')?.addEventListener('click', handleLogout);
    document.getElementById('show-signup')?.addEventListener('click', showSignupForm);
    document.getElementById('show-login')?.addEventListener('click', showLoginForm);
    document.getElementById('login-form')?.addEventListener('submit', handleLogin);
    document.getElementById('signup-form')?.addEventListener('submit', handleSignup);

    // Tutorial
    document.getElementById('tutorial-close-button')?.addEventListener('click', closeTutorial);
    document.getElementById('tutorial-next-button')?.addEventListener('click', nextTutorialStep);

    // Chatbot
    document.getElementById('animated-character-container')?.addEventListener('click', showChatbot);
    document.getElementById('chatbot-close-button')?.addEventListener('click', hideChatbot);
    document.getElementById('chatbot-send-button')?.addEventListener('click', sendChatMessage);
    document.getElementById('chatbot-input-field')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendChatMessage();
    });

    // Message box
    document.getElementById('message-box-ok-button')?.addEventListener('click', hideMessageBox);
    document.getElementById('message-overlay')?.addEventListener('click', hideMessageBox);

    // Logo click
    document.getElementById('app-logo')?.addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Return to landing page? Unsaved changes will be kept.')) {
            showLandingPage();
        }
    });
}

// ============================================
// MULTI-STEP FORM NAVIGATION
// ============================================
function nextStep() {
    if (validateCurrentStep()) {
        if (currentStep < 4) {
            currentStep++;
            updateFormDisplay();
            saveFormData();
        }
    }
}

function prevStep() {
    if (currentStep > 0) {
        currentStep--;
        updateFormDisplay();
    }
}

function goToStep(step) {
    if (step >= 0 && step <= 4) {
        currentStep = step;
        updateFormDisplay();
    }
}

function updateFormDisplay() {
    // Hide all steps
    document.querySelectorAll('.form-step').forEach(step => {
        step.classList.add('hidden');
    });

    // Show current step
    const steps = ['personal', 'education', 'experience', 'skills-summary', 'preview-export'];
    document.getElementById(`step-${steps[currentStep]}`).classList.remove('hidden');

    // Update progress indicators
    document.querySelectorAll('[data-step-indicator]').forEach((indicator, index) => {
        if (index <= currentStep) {
            indicator.classList.remove('bg-gray-400');
            indicator.classList.add('bg-primary');
        } else {
            indicator.classList.remove('bg-primary');
            indicator.classList.add('bg-gray-400');
        }
    });

    // Update navigation buttons
    const prevBtn = document.getElementById('prev-step');
    const nextBtn = document.getElementById('next-step');
    
    if (currentStep === 0) {
        prevBtn.classList.add('hidden');
    } else {
        prevBtn.classList.remove('hidden');
    }

    if (currentStep === 4) {
        nextBtn.classList.add('hidden');
    } else {
        nextBtn.classList.remove('hidden');
        nextBtn.textContent = 'Next';
    }

    // Scroll to top of form
    document.querySelector('.w-full.md\\:w-1\\/2.p-6').scrollTop = 0;

    // Close mobile menu if open
    document.getElementById('mobile-nav')?.classList.add('hidden');
}

function validateCurrentStep() {
    const steps = ['personal', 'education', 'experience', 'skills-summary', 'preview-export'];
    const currentStepId = `step-${steps[currentStep]}`;
    const currentStepElement = document.getElementById(currentStepId);
    
    const requiredInputs = currentStepElement.querySelectorAll('[required]');
    let isValid = true;

    requiredInputs.forEach(input => {
        if (!input.value.trim()) {
            input.classList.add('border-red-500');
            isValid = false;
        } else {
            input.classList.remove('border-red-500');
        }
    });

    if (!isValid) {
        showMessage('Please fill in all required fields marked with *');
    }

    return isValid;
}

// ============================================
// DYNAMIC FORM ENTRIES
// ============================================
function addEducationEntry() {
    const container = document.getElementById('education-entries');
    const index = container.children.length;
    
    const entry = document.createElement('div');
    entry.className = 'education-entry p-4 mb-4 border border-border-color rounded-md bg-input-bg-color';
    entry.innerHTML = `
        <div class="flex justify-between items-center mb-3">
            <h4 class="font-semibold text-primary">Education ${index + 1}</h4>
            <button type="button" class="remove-education text-red-500 hover:text-red-700" data-index="${index}">
                <i class="fas fa-trash"></i>
            </button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
                <label class="block text-sm font-medium text-text-color mb-1">Degree</label>
                <input type="text" class="education-degree w-full p-2 rounded-md border border-border-color focus:ring focus:ring-primary" placeholder="e.g., Bachelor of Science">
            </div>
            <div>
                <label class="block text-sm font-medium text-text-color mb-1">Institution</label>
                <input type="text" class="education-institution w-full p-2 rounded-md border border-border-color focus:ring focus:ring-primary" placeholder="e.g., University Name">
            </div>
            <div>
                <label class="block text-sm font-medium text-text-color mb-1">Start Date</label>
                <input type="month" class="education-start w-full p-2 rounded-md border border-border-color focus:ring focus:ring-primary">
            </div>
            <div>
                <label class="block text-sm font-medium text-text-color mb-1">End Date</label>
                <input type="month" class="education-end w-full p-2 rounded-md border border-border-color focus:ring focus:ring-primary">
            </div>
            <div class="md:col-span-2">
                <label class="block text-sm font-medium text-text-color mb-1">Description</label>
                <textarea class="education-description w-full p-2 rounded-md border border-border-color focus:ring focus:ring-primary" rows="2" placeholder="GPA, honors, relevant coursework..."></textarea>
            </div>
        </div>
    `;
    
    container.appendChild(entry);
    
    // Add remove listener
    entry.querySelector('.remove-education').addEventListener('click', function() {
        entry.remove();
        saveFormData();
        updatePreview();
    });
    
    // Add input listeners
    entry.querySelectorAll('input, textarea').forEach(input => {
        input.addEventListener('input', debounce(() => {
            saveFormData();
            updatePreview();
        }, 500));
    });
}

function addExperienceEntry() {
    const container = document.getElementById('experience-entries');
    const index = container.children.length;
    
    const entry = document.createElement('div');
    entry.className = 'experience-entry p-4 mb-4 border border-border-color rounded-md bg-input-bg-color';
    entry.innerHTML = `
        <div class="flex justify-between items-center mb-3">
            <h4 class="font-semibold text-primary">Experience ${index + 1}</h4>
            <button type="button" class="remove-experience text-red-500 hover:text-red-700" data-index="${index}">
                <i class="fas fa-trash"></i>
            </button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
                <label class="block text-sm font-medium text-text-color mb-1">Job Title</label>
                <input type="text" class="experience-title w-full p-2 rounded-md border border-border-color focus:ring focus:ring-primary" placeholder="e.g., Software Engineer">
            </div>
            <div>
                <label class="block text-sm font-medium text-text-color mb-1">Company</label>
                <input type="text" class="experience-company w-full p-2 rounded-md border border-border-color focus:ring focus:ring-primary" placeholder="e.g., Tech Corp">
            </div>
            <div>
                <label class="block text-sm font-medium text-text-color mb-1">Start Date</label>
                <input type="month" class="experience-start w-full p-2 rounded-md border border-border-color focus:ring focus:ring-primary">
            </div>
            <div>
                <label class="block text-sm font-medium text-text-color mb-1">End Date</label>
                <input type="month" class="experience-end w-full p-2 rounded-md border border-border-color focus:ring focus:ring-primary">
            </div>
            <div class="md:col-span-2">
                <label class="block text-sm font-medium text-text-color mb-1">Description</label>
                <textarea class="experience-description w-full p-2 rounded-md border border-border-color focus:ring focus:ring-primary" rows="3" placeholder="Key responsibilities and achievements..."></textarea>
            </div>
        </div>
    `;
    
    container.appendChild(entry);
    
    // Add remove listener
    entry.querySelector('.remove-experience').addEventListener('click', function() {
        entry.remove();
        saveFormData();
        updatePreview();
    });
    
    // Add input listeners
    entry.querySelectorAll('input, textarea').forEach(input => {
        input.addEventListener('input', debounce(() => {
            saveFormData();
            updatePreview();
        }, 500));
    });
}

// ============================================
// DATA MANAGEMENT
// ============================================
function saveFormData() {
    // Personal details
    resumeData.personal = {
        name: document.getElementById('name')?.value || '',
        email: document.getElementById('email')?.value || '',
        phone: document.getElementById('phone')?.value || '',
        linkedin: document.getElementById('linkedin')?.value || '',
        address: document.getElementById('address')?.value || ''
    };

    // Education
    resumeData.education = [];
    document.querySelectorAll('.education-entry').forEach(entry => {
        resumeData.education.push({
            degree: entry.querySelector('.education-degree')?.value || '',
            institution: entry.querySelector('.education-institution')?.value || '',
            start: entry.querySelector('.education-start')?.value || '',
            end: entry.querySelector('.education-end')?.value || '',
            description: entry.querySelector('.education-description')?.value || ''
        });
    });

    // Experience
    resumeData.experience = [];
    document.querySelectorAll('.experience-entry').forEach(entry => {
        resumeData.experience.push({
            title: entry.querySelector('.experience-title')?.value || '',
            company: entry.querySelector('.experience-company')?.value || '',
            start: entry.querySelector('.experience-start')?.value || '',
            end: entry.querySelector('.experience-end')?.value || '',
            description: entry.querySelector('.experience-description')?.value || ''
        });
    });

    // Skills and Summary
    resumeData.skills = document.getElementById('skills')?.value || '';
    resumeData.summary = document.getElementById('summary')?.value || '';

    // Save to memory (not localStorage as per requirements)
    console.log('Resume data saved to memory');
    
    // If user is logged in, save to Firestore
    if (currentUser && db) {
        saveToFirestore();
    }
}

function loadFromStorage() {
    // Load from memory if available
    if (resumeData.personal.name) {
        loadFormData();
    }
}

function loadFormData() {
    // Personal details
    if (resumeData.personal) {
        document.getElementById('name').value = resumeData.personal.name || '';
        document.getElementById('email').value = resumeData.personal.email || '';
        document.getElementById('phone').value = resumeData.personal.phone || '';
        document.getElementById('linkedin').value = resumeData.personal.linkedin || '';
        document.getElementById('address').value = resumeData.personal.address || '';
    }

    // Education
    document.getElementById('education-entries').innerHTML = '';
    if (resumeData.education && resumeData.education.length > 0) {
        resumeData.education.forEach((edu, index) => {
            addEducationEntry();
            const entry = document.querySelectorAll('.education-entry')[index];
            if (entry) {
                entry.querySelector('.education-degree').value = edu.degree || '';
                entry.querySelector('.education-institution').value = edu.institution || '';
                entry.querySelector('.education-start').value = edu.start || '';
                entry.querySelector('.education-end').value = edu.end || '';
                entry.querySelector('.education-description').value = edu.description || '';
            }
        });
    }

    // Experience
    document.getElementById('experience-entries').innerHTML = '';
    if (resumeData.experience && resumeData.experience.length > 0) {
        resumeData.experience.forEach((exp, index) => {
            addExperienceEntry();
            const entry = document.querySelectorAll('.experience-entry')[index];
            if (entry) {
                entry.querySelector('.experience-title').value = exp.title || '';
                entry.querySelector('.experience-company').value = exp.company || '';
                entry.querySelector('.experience-start').value = exp.start || '';
                entry.querySelector('.experience-end').value = exp.end || '';
                entry.querySelector('.experience-description').value = exp.description || '';
            }
        });
    }

    // Skills and Summary
    document.getElementById('skills').value = resumeData.skills || '';
    document.getElementById('summary').value = resumeData.summary || '';

    updatePreview();
}

// ============================================
// FIREBASE AUTHENTICATION
// ============================================
function initializeAuth() {
    window.firebase.onAuthStateChanged(auth, (user) => {
        currentUser = user;
        if (user) {
            // User is signed in
            document.getElementById('user-display').textContent = user.email;
            document.getElementById('user-display').classList.remove('hidden');
            document.getElementById('auth-button').classList.add('hidden');
            document.getElementById('logout-button').classList.remove('hidden');
            
            // Load user's resume data from Firestore
            loadFromFirestore();
        } else {
            // User is signed out
            document.getElementById('user-display').classList.add('hidden');
            document.getElementById('auth-button').classList.remove('hidden');
            document.getElementById('logout-button').classList.add('hidden');
        }
    });
}

function showAuthModal() {
    document.getElementById('auth-modal').classList.remove('hidden');
}

function hideAuthModal() {
    document.getElementById('auth-modal').classList.add('hidden');
}

function showLoginForm() {
    document.getElementById('login-form').classList.remove('hidden');
    document.getElementById('signup-form').classList.add('hidden');
    document.getElementById('auth-title').textContent = 'Login';
}

function showSignupForm() {
    document.getElementById('login-form').classList.add('hidden');
    document.getElementById('signup-form').classList.remove('hidden');
    document.getElementById('auth-title').textContent = 'Sign Up';
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        await window.firebase.signInWithEmailAndPassword(auth, email, password);
        hideAuthModal();
        showMessage('Successfully logged in!');
    } catch (error) {
        showMessage('Login failed: ' + error.message);
    }
}

async function handleSignup(e) {
    e.preventDefault();
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const confirmPassword = document.getElementById('signup-confirm-password').value;

    if (password !== confirmPassword) {
        showMessage('Passwords do not match!');
        return;
    }

    try {
        await window.firebase.createUserWithEmailAndPassword(auth, email, password);
        hideAuthModal();
        showMessage('Account created successfully!');
    } catch (error) {
        showMessage('Signup failed: ' + error.message);
    }
}

async function handleLogout() {
    try {
        await window.firebase.signOut(auth);
        showMessage('Successfully logged out!');
    } catch (error) {
        showMessage('Logout failed: ' + error.message);
    }
}

async function saveToFirestore() {
    if (!currentUser || !db) return;

    try {
        const userDoc = window.firebase.doc(db, 'resumes', currentUser.uid);
        await window.firebase.setDoc(userDoc, {
            resumeData: resumeData,
            lastUpdated: new Date().toISOString()
        });
        console.log('Data saved to Firestore');
    } catch (error) {
        console.error('Error saving to Firestore:', error);
    }
}

async function loadFromFirestore() {
    if (!currentUser || !db) return;

    try {
        const userDoc = window.firebase.doc(db, 'resumes', currentUser.uid);
        const docSnap = await window.firebase.getDoc(userDoc);

        if (docSnap.exists()) {
            const data = docSnap.data();
            resumeData = data.resumeData;
            loadFormData();
            showMessage('Your resume data has been loaded!');
        }
    } catch (error) {
        console.error('Error loading from Firestore:', error);
    }
}

// ============================================
// RESUME PREVIEW
// ============================================
function updatePreview() {
    saveFormData();
    const template = document.getElementById('template-select')?.value || 'classic';
    const previewContent = document.getElementById('resume-preview-content');
    
    if (!previewContent) return;

    let html = '';

    switch (template) {
        case 'modern':
            html = generateModernTemplate();
            break;
        case 'elegant':
            html = generateElegantTemplate();
            break;
        case 'creative':
            html = generateCreativeTemplate();
            break;
        default:
            html = generateClassicTemplate();
    }

    previewContent.innerHTML = html;
}

function generateClassicTemplate() {
    const { personal, education, experience, skills, summary } = resumeData;
    
    let html = '<div class="classic-template">';
    
    // Header
    if (personal.name) {
        html += `
            <div class="text-center mb-6 pb-4 border-b-2 border-gray-800">
                <h1 class="text-3xl font-bold mb-2">${escapeHtml(personal.name)}</h1>
                <div class="text-sm space-x-3">
                    ${personal.email ? `<span>${escapeHtml(personal.email)}</span>` : ''}
                    ${personal.phone ? `<span>| ${escapeHtml(personal.phone)}</span>` : ''}
                    ${personal.address ? `<span>| ${escapeHtml(personal.address)}</span>` : ''}
                </div>
                ${personal.linkedin ? `<div class="text-sm mt-1"><a href="${escapeHtml(personal.linkedin)}" class="text-blue-600">${escapeHtml(personal.linkedin)}</a></div>` : ''}
            </div>
        `;
    }
    
    // Summary
    if (summary) {
        html += `
            <div class="mb-5">
                <h2 class="text-xl font-bold mb-2 border-b border-gray-300">PROFESSIONAL SUMMARY</h2>
                <p class="text-sm leading-relaxed">${escapeHtml(summary)}</p>
            </div>
        `;
    }
    
    // Experience
    if (experience.length > 0) {
        html += `<div class="mb-5">
            <h2 class="text-xl font-bold mb-2 border-b border-gray-300">WORK EXPERIENCE</h2>`;
        
        experience.forEach(exp => {
            if (exp.title || exp.company) {
                html += `
                    <div class="mb-3">
                        <div class="flex justify-between items-baseline">
                            <h3 class="font-bold text-base">${escapeHtml(exp.title)}</h3>
                            <span class="text-sm text-gray-600">${formatDate(exp.start)} - ${formatDate(exp.end)}</span>
                        </div>
                        <div class="text-sm italic text-gray-700 mb-1">${escapeHtml(exp.company)}</div>
                        ${exp.description ? `<p class="text-sm leading-relaxed">${escapeHtml(exp.description)}</p>` : ''}
                    </div>
                `;
            }
        });
        
        html += '</div>';
    }
    
    // Education
    if (education.length > 0) {
        html += `<div class="mb-5">
            <h2 class="text-xl font-bold mb-2 border-b border-gray-300">EDUCATION</h2>`;
        
        education.forEach(edu => {
            if (edu.degree || edu.institution) {
                html += `
                    <div class="mb-3">
                        <div class="flex justify-between items-baseline">
                            <h3 class="font-bold text-base">${escapeHtml(edu.degree)}</h3>
                            <span class="text-sm text-gray-600">${formatDate(edu.start)} - ${formatDate(edu.end)}</span>
                        </div>
                        <div class="text-sm italic text-gray-700 mb-1">${escapeHtml(edu.institution)}</div>
                        ${edu.description ? `<p class="text-sm">${escapeHtml(edu.description)}</p>` : ''}
                    </div>
                `;
            }
        });
        
        html += '</div>';
    }
    
    // Skills
    if (skills) {
        const skillList = skills.split(',').map(s => s.trim()).filter(s => s);
        if (skillList.length > 0) {
            html += `
                <div class="mb-5">
                    <h2 class="text-xl font-bold mb-2 border-b border-gray-300">SKILLS</h2>
                    <div class="flex flex-wrap gap-2">
                        ${skillList.map(skill => `<span class="text-sm bg-gray-200 px-2 py-1 rounded">${escapeHtml(skill)}</span>`).join('')}
                    </div>
                </div>
            `;
        }
    }
    
    html += '</div>';
    return html;
}

function generateModernTemplate() {
    const { personal, education, experience, skills, summary } = resumeData;
    
    let html = '<div class="modern-template">';
    
    // Header with color accent
    if (personal.name) {
        html += `
            <div class="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-6 mb-6 rounded-lg">
                <h1 class="text-4xl font-bold mb-2">${escapeHtml(personal.name)}</h1>
                <div class="text-sm opacity-90">
                    ${personal.email ? `<span class="mr-3"><i class="fas fa-envelope mr-1"></i>${escapeHtml(personal.email)}</span>` : ''}
                    ${personal.phone ? `<span class="mr-3"><i class="fas fa-phone mr-1"></i>${escapeHtml(personal.phone)}</span>` : ''}
                    ${personal.linkedin ? `<span><i class="fab fa-linkedin mr-1"></i>${escapeHtml(personal.linkedin)}</span>` : ''}
                </div>
            </div>
        `;
    }
    
    // Summary
    if (summary) {
        html += `
            <div class="mb-6">
                <h2 class="text-2xl font-bold text-indigo-600 mb-3 flex items-center">
                    <i class="fas fa-user-circle mr-2"></i>About Me
                </h2>
                <p class="text-sm leading-relaxed text-gray-700">${escapeHtml(summary)}</p>
            </div>
        `;
    }
    
    // Experience
    if (experience.length > 0) {
        html += `<div class="mb-6">
            <h2 class="text-2xl font-bold text-indigo-600 mb-3 flex items-center">
                <i class="fas fa-briefcase mr-2"></i>Experience
            </h2>`;
        
        experience.forEach(exp => {
            if (exp.title || exp.company) {
                html += `
                    <div class="mb-4 pl-4 border-l-4 border-indigo-600">
                        <div class="flex justify-between items-baseline mb-1">
                            <h3 class="font-bold text-lg">${escapeHtml(exp.title)}</h3>
                            <span class="text-sm text-gray-600">${formatDate(exp.start)} - ${formatDate(exp.end)}</span>
                        </div>
                        <div class="text-sm font-semibold text-indigo-700 mb-2">${escapeHtml(exp.company)}</div>
                        ${exp.description ? `<p class="text-sm leading-relaxed text-gray-700">${escapeHtml(exp.description)}</p>` : ''}
                    </div>
                `;
            }
        });
        
        html += '</div>';
    }
    
    // Education
    if (education.length > 0) {
        html += `<div class="mb-6">
            <h2 class="text-2xl font-bold text-indigo-600 mb-3 flex items-center">
                <i class="fas fa-graduation-cap mr-2"></i>Education
            </h2>`;
        
        education.forEach(edu => {
            if (edu.degree || edu.institution) {
                html += `
                    <div class="mb-4 pl-4 border-l-4 border-indigo-600">
                        <div class="flex justify-between items-baseline mb-1">
                            <h3 class="font-bold text-lg">${escapeHtml(edu.degree)}</h3>
                            <span class="text-sm text-gray-600">${formatDate(edu.start)} - ${formatDate(edu.end)}</span>
                        </div>
                        <div class="text-sm font-semibold text-indigo-700 mb-2">${escapeHtml(edu.institution)}</div>
                        ${edu.description ? `<p class="text-sm text-gray-700">${escapeHtml(edu.description)}</p>` : ''}
                    </div>
                `;
            }
        });
        
        html += '</div>';
    }
    
    // Skills
    if (skills) {
        const skillList = skills.split(',').map(s => s.trim()).filter(s => s);
        if (skillList.length > 0) {
            html += `
                <div class="mb-6">
                    <h2 class="text-2xl font-bold text-indigo-600 mb-3 flex items-center">
                        <i class="fas fa-cogs mr-2"></i>Skills
                    </h2>
                    <div class="flex flex-wrap gap-2">
                        ${skillList.map(skill => `<span class="text-sm bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full font-medium">${escapeHtml(skill)}</span>`).join('')}
                    </div>
                </div>
            `;
        }
    }
    
    html += '</div>';
    return html;
}

function generateElegantTemplate() {
    const { personal, education, experience, skills, summary } = resumeData;
    
    let html = '<div class="elegant-template font-serif">';
    
    // Header
    if (personal.name) {
        html += `
            <div class="text-center mb-8 pb-6 border-b-2 border-gray-400">
                <h1 class="text-4xl font-bold mb-3 tracking-wide">${escapeHtml(personal.name)}</h1>
                <div class="text-sm space-x-4 text-gray-700">
                    ${personal.email ? `<span>${escapeHtml(personal.email)}</span>` : ''}
                    ${personal.phone ? `<span>• ${escapeHtml(personal.phone)}</span>` : ''}
                    ${personal.address ? `<span>• ${escapeHtml(personal.address)}</span>` : ''}
                </div>
                ${personal.linkedin ? `<div class="text-sm mt-2 text-gray-600">${escapeHtml(personal.linkedin)}</div>` : ''}
            </div>
        `;
    }
    
    // Summary
    if (summary) {
        html += `
            <div class="mb-6">
                <h2 class="text-2xl font-bold mb-3 text-center text-gray-800 tracking-wide">PROFILE</h2>
                <p class="text-sm leading-relaxed text-center text-gray-700 italic">${escapeHtml(summary)}</p>
            </div>
        `;
    }
    
    // Experience
    if (experience.length > 0) {
        html += `<div class="mb-6">
            <h2 class="text-2xl font-bold mb-4 text-center text-gray-800 tracking-wide">EXPERIENCE</h2>`;
        
        experience.forEach(exp => {
            if (exp.title || exp.company) {
                html += `
                    <div class="mb-5">
                        <div class="text-center mb-2">
                            <h3 class="font-bold text-lg">${escapeHtml(exp.title)}</h3>
                            <div class="text-sm italic text-gray-700">${escapeHtml(exp.company)}</div>
                            <div class="text-xs text-gray-600">${formatDate(exp.start)} - ${formatDate(exp.end)}</div>
                        </div>
                        ${exp.description ? `<p class="text-sm leading-relaxed text-gray-700 text-center">${escapeHtml(exp.description)}</p>` : ''}
                    </div>
                `;
            }
        });
        
        html += '</div>';
    }
    
    // Education
    if (education.length > 0) {
        html += `<div class="mb-6">
            <h2 class="text-2xl font-bold mb-4 text-center text-gray-800 tracking-wide">EDUCATION</h2>`;
        
        education.forEach(edu => {
            if (edu.degree || edu.institution) {
                html += `
                    <div class="mb-5">
                        <div class="text-center mb-2">
                            <h3 class="font-bold text-lg">${escapeHtml(edu.degree)}</h3>
                            <div class="text-sm italic text-gray-700">${escapeHtml(edu.institution)}</div>
                            <div class="text-xs text-gray-600">${formatDate(edu.start)} - ${formatDate(edu.end)}</div>
                        </div>
                        ${edu.description ? `<p class="text-sm text-gray-700 text-center">${escapeHtml(edu.description)}</p>` : ''}
                    </div>
                `;
            }
        });
        
        html += '</div>';
    }
    
    // Skills
    if (skills) {
        const skillList = skills.split(',').map(s => s.trim()).filter(s => s);
        if (skillList.length > 0) {
            html += `
                <div class="mb-6">
                    <h2 class="text-2xl font-bold mb-4 text-center text-gray-800 tracking-wide">SKILLS</h2>
                    <div class="text-center">
                        ${skillList.map(skill => `<span class="text-sm text-gray-700">${escapeHtml(skill)}</span>`).join(' • ')}
                    </div>
                </div>
            `;
        }
    }
    
    html += '</div>';
    return html;
}

function generateCreativeTemplate() {
    const { personal, education, experience, skills, summary } = resumeData;
    
    let html = '<div class="creative-template">';
    
    // Sidebar and main content layout
    html += '<div class="flex">';
    
    // Left sidebar
    html += '<div class="w-1/3 bg-gray-800 text-white p-4">';
    
    // Personal info
    if (personal.name) {
        html += `
            <div class="mb-6">
                <h1 class="text-2xl font-bold mb-2">${escapeHtml(personal.name)}</h1>
                <div class="text-xs space-y-1">
                    ${personal.email ? `<div><i class="fas fa-envelope mr-2"></i>${escapeHtml(personal.email)}</div>` : ''}
                    ${personal.phone ? `<div><i class="fas fa-phone mr-2"></i>${escapeHtml(personal.phone)}</div>` : ''}
                    ${personal.address ? `<div><i class="fas fa-map-marker-alt mr-2"></i>${escapeHtml(personal.address)}</div>` : ''}
                    ${personal.linkedin ? `<div><i class="fab fa-linkedin mr-2"></i>${escapeHtml(personal.linkedin)}</div>` : ''}
                </div>
            </div>
        `;
    }
    
    // Skills in sidebar
    if (skills) {
        const skillList = skills.split(',').map(s => s.trim()).filter(s => s);
        if (skillList.length > 0) {
            html += `
                <div class="mb-6">
                    <h2 class="text-lg font-bold mb-3 border-b border-gray-600 pb-2">SKILLS</h2>
                    <div class="space-y-1">
                        ${skillList.map(skill => `<div class="text-xs">• ${escapeHtml(skill)}</div>`).join('')}
                    </div>
                </div>
            `;
        }
    }
    
    html += '</div>'; // End sidebar
    
    // Right main content
    html += '<div class="w-2/3 p-4">';
    
    // Summary
    if (summary) {
        html += `
            <div class="mb-6">
                <h2 class="text-xl font-bold mb-2 text-gray-800">ABOUT</h2>
                <p class="text-sm leading-relaxed text-gray-700">${escapeHtml(summary)}</p>
            </div>
        `;
    }
    
    // Experience
    if (experience.length > 0) {
        html += `<div class="mb-6">
            <h2 class="text-xl font-bold mb-3 text-gray-800">EXPERIENCE</h2>`;
        
        experience.forEach(exp => {
            if (exp.title || exp.company) {
                html += `
                    <div class="mb-4">
                        <h3 class="font-bold text-base">${escapeHtml(exp.title)}</h3>
                        <div class="text-sm text-gray-600 mb-1">${escapeHtml(exp.company)} | ${formatDate(exp.start)} - ${formatDate(exp.end)}</div>
                        ${exp.description ? `<p class="text-sm leading-relaxed text-gray-700">${escapeHtml(exp.description)}</p>` : ''}
                    </div>
                `;
            }
        });
        
        html += '</div>';
    }
    
    // Education
    if (education.length > 0) {
        html += `<div class="mb-6">
            <h2 class="text-xl font-bold mb-3 text-gray-800">EDUCATION</h2>`;
        
        education.forEach(edu => {
            if (edu.degree || edu.institution) {
                html += `
                    <div class="mb-4">
                        <h3 class="font-bold text-base">${escapeHtml(edu.degree)}</h3>
                        <div class="text-sm text-gray-600 mb-1">${escapeHtml(edu.institution)} | ${formatDate(edu.start)} - ${formatDate(edu.end)}</div>
                        ${edu.description ? `<p class="text-sm text-gray-700">${escapeHtml(edu.description)}</p>` : ''}
                    </div>
                `;
            }
        });
        
        html += '</div>';
    }
    
    html += '</div>'; // End main content
    html += '</div>'; // End flex container
    html += '</div>'; // End template
    
    return html;
}

// ============================================
// PDF EXPORT
// ============================================
async function downloadPDF() {
    const { jsPDF } = window.jspdf;
    
    if (!jsPDF) {
        showMessage('PDF library not loaded. Please refresh the page.');
        return;
    }

    const previewElement = document.getElementById('resume-preview');
    
    try {
        showMessage('Generating PDF... Please wait.');
        
        const canvas = await html2canvas(previewElement, {
            scale: 2,
            useCORS: true,
            logging: false,
            backgroundColor: '#ffffff'
        });
        
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        
        const fileName = resumeData.personal.name 
            ? `${resumeData.personal.name.replace(/\s+/g, '_')}_Resume.pdf`
            : 'Resume.pdf';
        
        pdf.save(fileName);
        showMessage('PDF downloaded successfully!');
    } catch (error) {
        console.error('PDF generation error:', error);
        showMessage('Failed to generate PDF. Please try again.');
    }
}

// ============================================
// JSON IMPORT/EXPORT
// ============================================
function exportJSON() {
    const dataStr = JSON.stringify(resumeData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'resume_data.json';
    link.click();
    URL.revokeObjectURL(url);
    showMessage('Resume data exported successfully!');
}

function importJSON(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(event) {
        try {
            const importedData = JSON.parse(event.target.result);
            resumeData = importedData;
            loadFormData();
            updatePreview();
            updateAnalytics();
            showMessage('Resume data imported successfully!');
        } catch (error) {
            showMessage('Failed to import data. Please check the file format.');
            console.error('Import error:', error);
        }
    };
    reader.readAsText(file);
    
    // Reset file input
    e.target.value = '';
}

// ============================================
// AI SUGGESTIONS
// ============================================
async function generateAISummary() {
    const button = document.getElementById('ai-suggest-summary');
    const spinner = document.getElementById('ai-loading-spinner');
    const summaryField = document.getElementById('summary');
    
    button.disabled = true;
    spinner.classList.remove('hidden');
    
    // Simulate AI generation (in production, this would call an actual AI API)
    setTimeout(() => {
        const suggestions = [
            `Results-driven ${resumeData.experience[0]?.title || 'professional'} with ${resumeData.experience.length} years of experience in delivering high-impact solutions. Proven track record of excellence in ${resumeData.skills.split(',')[0]?.trim() || 'key skills'} and driving organizational success through innovative approaches.`,
            `Dynamic professional specializing in ${resumeData.skills.split(',').slice(0, 3).join(', ')}. Committed to excellence and continuous improvement with a strong background in ${resumeData.experience[0]?.company || 'leading organizations'}.`,
            `Accomplished ${resumeData.experience[0]?.title || 'professional'} with expertise in ${resumeData.skills.split(',').slice(0, 2).join(' and ')}. Known for delivering exceptional results and building strong collaborative relationships across diverse teams.`
        ];
        
        const randomSuggestion = suggestions[Math.floor(Math.random() * suggestions.length)];
        summaryField.value = randomSuggestion;
        
        button.disabled = false;
        spinner.classList.add('hidden');
        
        saveFormData();
        updatePreview();
        showMessage('AI suggestion generated! Feel free to customize it.');
    }, 2000);
}

// ============================================
// RESUME ANALYTICS
// ============================================
function updateAnalytics() {
    // Calculate completeness
    let completeness = 0;
    const weights = {
        personal: 20,
        education: 20,
        experience: 30,
        skills: 15,
        summary: 15
    };
    
    // Personal details
    if (resumeData.personal.name && resumeData.personal.email) {
        completeness += weights.personal;
    }
    
    // Education
    if (resumeData.education.length > 0) {
        completeness += weights.education;
    }
    
    // Experience
    if (resumeData.experience.length > 0) {
        completeness += weights.experience;
    }
    
    // Skills
    if (resumeData.skills) {
        completeness += weights.skills;
    }
    
    // Summary
    if (resumeData.summary) {
        completeness += weights.summary;
    }
    
    document.getElementById('completeness-score').textContent = `${completeness}%`;
    
    // Keyword density
    const allText = JSON.stringify(resumeData).toLowerCase();
    const keywords = ['experience', 'skills', 'managed', 'developed', 'led', 'achieved'];
    const keywordCount = keywords.filter(kw => allText.includes(kw)).length;
    
    let density = 'Low';
    if (keywordCount >= 4) density = 'High';
    else if (keywordCount >= 2) density = 'Medium';
    
    document.getElementById('keyword-density').textContent = density;
    
    // Overall score
    let score = 'Poor';
    if (completeness >= 80 && density !== 'Low') score = 'Excellent';
    else if (completeness >= 60) score = 'Good';
    else if (completeness >= 40) score = 'Fair';
    
    document.getElementById('overall-score').textContent = score;
}

// ============================================
// THEME MANAGEMENT
// ============================================
function initializeTheme() {
    const savedTheme = 'light'; // Default theme
    if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
    }
    
    // Close color palette when clicking outside
    document.addEventListener('click', (e) => {
        const colorPalette = document.getElementById('color-palette');
        const themeToggle = document.getElementById('theme-toggle');
        
        if (colorPalette && !colorPalette.contains(e.target) && !themeToggle.contains(e.target)) {
            if (!colorPalette.classList.contains('hidden')) {
                colorPalette.classList.remove('scale-100', 'opacity-100');
                colorPalette.classList.add('scale-95', 'opacity-0');
                setTimeout(() => {
                    colorPalette.classList.add('hidden');
                }, 200);
            }
        }
    });
}

function toggleTheme() {
    const colorPalette = document.getElementById('color-palette');
    const isHidden = colorPalette.classList.contains('hidden');
    
    if (isHidden) {
        // Show color palette
        colorPalette.classList.remove('hidden');
        setTimeout(() => {
            colorPalette.classList.remove('scale-95', 'opacity-0');
            colorPalette.classList.add('scale-100', 'opacity-100');
        }, 10);
    } else {
        // Hide color palette
        colorPalette.classList.remove('scale-100', 'opacity-100');
        colorPalette.classList.add('scale-95', 'opacity-0');
        setTimeout(() => {
            colorPalette.classList.add('hidden');
        }, 200);
    }
}

function changeColorTheme(theme) {
    const themes = {
        indigo: { 
            primary: 'rgb(79, 70, 229)',
            secondary: 'rgb(99, 102, 241)',
            accent: 'rgb(165, 180, 252)'
        },
        blue: { 
            primary: 'rgb(37, 99, 235)',
            secondary: 'rgb(59, 130, 246)',
            accent: 'rgb(147, 197, 253)'
        },
        green: { 
            primary: 'rgb(5, 150, 105)',
            secondary: 'rgb(16, 185, 129)',
            accent: 'rgb(110, 231, 183)'
        },
        purple: { 
            primary: 'rgb(124, 58, 237)',
            secondary: 'rgb(139, 92, 246)',
            accent: 'rgb(196, 181, 253)'
        },
        pink: { 
            primary: 'rgb(219, 39, 119)',
            secondary: 'rgb(236, 72, 153)',
            accent: 'rgb(251, 207, 232)'
        },
        red: { 
            primary: 'rgb(220, 38, 38)',
            secondary: 'rgb(239, 68, 68)',
            accent: 'rgb(252, 165, 165)'
        },
        yellow: { 
            primary: 'rgb(217, 119, 6)',
            secondary: 'rgb(245, 158, 11)',
            accent: 'rgb(253, 224, 71)'
        },
        orange: { 
            primary: 'rgb(234, 88, 12)',
            secondary: 'rgb(249, 115, 22)',
            accent: 'rgb(254, 215, 170)'
        },
        teal: { 
            primary: 'rgb(13, 148, 136)',
            secondary: 'rgb(20, 184, 166)',
            accent: 'rgb(153, 246, 228)'
        },
        cyan: { 
            primary: 'rgb(8, 145, 178)',
            secondary: 'rgb(6, 182, 212)',
            accent: 'rgb(165, 243, 252)'
        }
    };
    
    if (themes[theme]) {
        // Update CSS custom properties
        document.documentElement.style.setProperty('--color-primary', themes[theme].primary);
        document.documentElement.style.setProperty('--color-secondary', themes[theme].secondary);
        document.documentElement.style.setProperty('--color-accent', themes[theme].accent);
        
        // Update all elements with primary color classes
        updateThemeClasses(theme);
        
        // Update preview
        updatePreview();
        
        // Show message
        showMessage(`Theme changed to ${theme.charAt(0).toUpperCase() + theme.slice(1)}!`);
        
        // Hide color palette after selection
        const colorPalette = document.getElementById('color-palette');
        colorPalette.classList.remove('scale-100', 'opacity-100');
        colorPalette.classList.add('scale-95', 'opacity-0');
        setTimeout(() => {
            colorPalette.classList.add('hidden');
        }, 200);
    }
}

function updateThemeClasses(theme) {
    // Color mapping for Tailwind classes
    const colorMap = {
        indigo: 'indigo',
        blue: 'blue',
        green: 'green',
        purple: 'purple',
        pink: 'pink',
        red: 'red',
        yellow: 'yellow',
        orange: 'orange',
        teal: 'teal',
        cyan: 'cyan'
    };
    
    const tailwindColor = colorMap[theme];
    
    // Update all primary colored elements
    const primaryElements = document.querySelectorAll('.bg-primary, .text-primary, .border-primary, .ring-primary');
    
    primaryElements.forEach(el => {
        // Remove old color classes
        Object.values(colorMap).forEach(color => {
            el.classList.remove(`bg-${color}-600`, `text-${color}-600`, `border-${color}-600`);
        });
        
        // Add new color classes based on element's original class
        if (el.classList.contains('bg-primary')) {
            el.classList.add(`bg-${tailwindColor}-600`);
        }
        if (el.classList.contains('text-primary')) {
            el.classList.add(`text-${tailwindColor}-600`);
        }
        if (el.classList.contains('border-primary')) {
            el.classList.add(`border-${tailwindColor}-600`);
        }
    });
}

// ============================================
// MOBILE MENU
// ============================================
function toggleMobileMenu() {
    const mobileNav = document.getElementById('mobile-nav');
    mobileNav.classList.toggle('hidden');
}

// ============================================
// TUTORIAL
// ============================================
let tutorialStep = 0;
const tutorialSteps = [
    {
        title: 'Welcome to Resume Builder!',
        text: "Let's get started. This tool helps you create a professional resume in a few easy steps."
    },
    {
        title: 'Fill Your Information',
        text: 'Start by entering your personal details, education, and work experience in the form on the left.'
    },
    {
        title: 'Live Preview',
        text: 'Watch your resume come to life in real-time on the right side as you type!'
    },
    {
        title: 'Choose a Template',
        text: 'Select from multiple professional templates and customize the colors to match your style.'
    },
    {
        title: 'AI Assistance',
        text: 'Use our AI assistant to get suggestions for your professional summary and more!'
    },
    {
        title: 'Export Your Resume',
        text: 'When you\'re done, download your resume as a PDF or save it as JSON for later editing.'
    }
];

function showTutorial() {
    document.getElementById('tutorial-overlay').classList.remove('hidden');
    tutorialStep = 0;
    updateTutorialContent();
}

function closeTutorial() {
    document.getElementById('tutorial-overlay').classList.add('hidden');
    sessionStorage.setItem('tutorialShown', 'true');
}

function nextTutorialStep() {
    tutorialStep++;
    if (tutorialStep >= tutorialSteps.length) {
        closeTutorial();
    } else {
        updateTutorialContent();
    }
}

function updateTutorialContent() {
    const step = tutorialSteps[tutorialStep];
    document.getElementById('tutorial-title').textContent = step.title;
    document.getElementById('tutorial-text').textContent = step.text;
    
    const button = document.getElementById('tutorial-next-button');
    button.textContent = tutorialStep === tutorialSteps.length - 1 ? 'Get Started' : 'Next';
}





// ============================================
// MESSAGE BOX
// ============================================
function showMessage(message) {
    const messageBox = document.getElementById('message-box');
    const messageContent = document.getElementById('message-content');
    const overlay = document.getElementById('message-overlay');
    
    messageContent.textContent = message;
    messageBox.classList.remove('hidden');
    overlay.classList.remove('hidden');
    
    setTimeout(() => {
        messageBox.classList.add('show');
        overlay.classList.add('show');
    }, 10);
}

function hideMessageBox() {
    const messageBox = document.getElementById('message-box');
    const overlay = document.getElementById('message-overlay');
    
    messageBox.classList.remove('show');
    overlay.classList.remove('show');
    
    setTimeout(() => {
        messageBox.classList.add('hidden');
        overlay.classList.add('hidden');
    }, 300);
}

// ============================================
// ANIMATIONS
// ============================================
function initializeAnimations() {
    // Initialize AOS
    if (typeof AOS !== 'undefined') {
        AOS.init({
            duration: 1000,
            once: true,
            offset: 100
        });
    }
}

function animateStatistics() {
    const animateCounter = (element, target) => {
        let current = 0;
        const increment = target / 50;
        const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
                element.textContent = target + '+';
                clearInterval(timer);
            } else {
                element.textContent = Math.floor(current) + '+';
            }
        }, 30);
    };
    
    // Animate when landing page is visible
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounter(document.getElementById('stat-resumes'), 10000);
                animateCounter(document.getElementById('stat-users'), 5000);
                animateCounter(document.getElementById('stat-features'), 15);
                observer.disconnect();
            }
        });
    });
    
    const statsSection = document.querySelector('.grid.grid-cols-1.md\\:grid-cols-3.gap-8.mt-16');
    if (statsSection) {
        observer.observe(statsSection);
    }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateString) {
    if (!dateString) return 'Present';
    const [year, month] = dateString.split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[parseInt(month) - 1]} ${year}`;
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// ============================================
// PARALLAX EFFECT
// ============================================


console.log('Resume Builder initialized successfully!');