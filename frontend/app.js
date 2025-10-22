// --- DOM Element Selection ---
const skillForm = document.getElementById('skill-form');
const applicationForm = document.getElementById('application-form');
const skillInputSection = document.getElementById('skill-input-section');
const jobListingsSection = document.getElementById('job-listings-section');
const jobListingsContainer = document.getElementById('job-listings-container');
const applicationFormSection = document.getElementById('application-form-section');
const statusMessage = document.getElementById('status-message');

// --- Global State Variables ---
let selectedJob = null; // Stores the details of the job the user selects

// --- API Endpoints (Update with your backend URL) ---
const API_BASE_URL ='https://85fb6bde05e0.ngrok-free.app/api'; // Replace with your Flask backend URL

// --- Utility Functions ---

/**
 * Displays a status message to the user.
 * @param {string} message The message to display.
 * @param {string} type The type of message (e.g., 'success', 'error', 'info').
 */
function displayStatusMessage(message, type = 'info') {
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
}

/**
 * Creates and returns an HTML element for a single job listing.
 * @param {object} jobData The data for a single job.
 * @returns {HTMLElement} The created job card HTML element.
 */
function createJobCard(jobData) {
    const jobCard = document.createElement('div');
    jobCard.className = 'job-card';
    jobCard.dataset.jobId = jobData.id;

    const jobDetails = document.createElement('div');
    jobDetails.className = 'job-details';
    jobDetails.innerHTML = `
        <h3>${jobData.title}</h3>
        <p><strong>Company:</strong> ${jobData.company}</p>
        <p>${jobData.description}</p>
    `;

    const selectButton = document.createElement('button');
    selectButton.className = 'btn';
    selectButton.textContent = 'Select Job';
    selectButton.addEventListener('click', () => {
        handleJobSelection(jobData);
    });

    jobCard.appendChild(jobDetails);
    jobCard.appendChild(selectButton);

    return jobCard;
}

/**
 * Handles the display of the job listings.
 * @param {array} jobs An array of job objects.
 */
function displayJobs(jobs) {
    jobListingsContainer.innerHTML = ''; // Clear previous listings
    if (jobs && jobs.length > 0) {
        jobs.forEach(job => {
            jobListingsContainer.appendChild(createJobCard(job));
        });
    } else {
        jobListingsContainer.innerHTML = '<p class="placeholder-text">No jobs found. Try different skills!</p>';
    }
}

// --- Event Handlers ---

/**
 * Handles the submission of the skills form.
 * @param {Event} event The form submission event.
 */
async function handleSkillSubmit(event) {
    event.preventDefault(); // Prevent default form submission
    
    // Show loading state
    jobListingsSection.classList.remove('hidden');
    skillInputSection.classList.add('hidden');
    displayStatusMessage('Searching for jobs...', 'info');

    const skills = document.getElementById('skills').value;

    try {
        const response = await fetch(`${API_BASE_URL}/search-jobs`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ skills }),
        });

        if (!response.ok) {
            throw new Error('Failed to fetch jobs from backend.');
        }

        const jobs = await response.json();
        displayJobs(jobs);
        displayStatusMessage('Jobs found!', 'success');
    } catch (error) {
        console.error('Error:', error);
        displayStatusMessage('Error fetching jobs. Please try again.', 'error');
        // In case of error, you might want to show the skill form again
        // skillInputSection.classList.remove('hidden');
    }
}

/**
 * Handles the user selecting a job from the list.
 * @param {object} jobData The data for the selected job.
 */
function handleJobSelection(jobData) {
    selectedJob = jobData; // Store the selected job globally
    jobListingsSection.classList.add('hidden');
    applicationFormSection.classList.remove('hidden');
    displayStatusMessage(`You have selected the job: ${jobData.title} at ${jobData.company}`, 'info');
}

/**
 * Handles the final application form submission.
 * @param {Event} event The form submission event.
 */
async function handleApplicationSubmit(event) {
    event.preventDefault();

    displayStatusMessage('Sending your application...', 'info');

    const email = document.getElementById('email').value;
    const resumeFile = document.getElementById('resume').files[0];

    if (!selectedJob || !email || !resumeFile) {
        displayStatusMessage('Please fill out all fields and select a job.', 'error');
        return;
    }

    // Create a FormData object to handle file uploads
    const formData = new FormData();
    formData.append('email', email);
    formData.append('resume', resumeFile);
    formData.append('job_data', JSON.stringify(selectedJob)); // Send job data as a JSON string

    try {
        const response = await fetch(`${API_BASE_URL}/apply`, {
            method: 'POST',
            body: formData, // No Content-Type header needed for FormData
        });

        if (!response.ok) {
            throw new Error('Failed to send application. Please try again.');
        }

        const result = await response.json();
        displayStatusMessage(result.message || 'Application sent successfully!', 'success');
        
        // Reset the form and show the initial skill input section
        applicationForm.reset();
        skillForm.reset();
        selectedJob = null;
        setTimeout(() => {
            applicationFormSection.classList.add('hidden');
            skillInputSection.classList.remove('hidden');
            displayStatusMessage('');
        }, 5000); // Wait 5 seconds before resetting
        
    } catch (error) {
        console.error('Error:', error);
        displayStatusMessage('Failed to send application. Check the console for details.', 'error');
    }
}

// --- Event Listeners ---
skillForm.addEventListener('submit', handleSkillSubmit);
applicationForm.addEventListener('submit', handleApplicationSubmit);

// --- Initial Setup ---
// Initially hide job listings and application form
jobListingsSection.classList.add('hidden');
applicationFormSection.classList.add('hidden');