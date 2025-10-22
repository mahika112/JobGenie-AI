import os
import json
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename
import requests
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

app = Flask(__name__)
CORS(app)  # Enable Cross-Origin Resource Sharing for your frontend

# --- Configuration ---
UPLOAD_FOLDER = 'uploads'
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Get Relay.app webhook URL and the ngrok URL from environment variables
RELAY_WEBHOOK_URL = os.getenv('RELAY_WEBHOOK_URL')
PUBLIC_BASE_URL = os.getenv('PUBLIC_BASE_URL')

if not RELAY_WEBHOOK_URL:
    raise ValueError("RELAY_WEBHOOK_URL not found in environment variables. Please set it in your .env file.")
if not PUBLIC_BASE_URL:
    raise ValueError("PUBLIC_BASE_URL not found in environment variables. Please set it in your .env file.")


# --- API Endpoints ---

@app.route('/api/search-jobs', methods=['POST'])
def search_jobs():
    """
    Receives skills from the frontend and returns a list of job suggestions.
    """
    data = request.json
    skills = data.get('skills', '')
    print(f"Received skills from frontend: {skills}")

    # --- Dummy Data for Testing ---
    dummy_jobs = [
        {
            "id": 1,
            "title": "Junior Python Developer",
            "company": "Tech Innovations Inc.",
            "description": "We are looking for a junior developer with strong Python skills to join our team. Experience with Flask or Django is a plus. Must have a basic understanding of SQL."
        },
        {
            "id": 2,
            "title": "Data Analyst Intern",
            "company": "Data Insights Co.",
            "description": "An exciting opportunity for a data analyst intern. We require proficiency in Python and SQL. Experience with data visualization tools like Matplotlib or Tableau is a bonus."
        },
        {
            "id": 3,
            "title": "Full-Stack Web Intern (MERN)",
            "company": "Web Solutions Ltd.",
            "description": "An intern position for a full-stack developer. Skills in JavaScript, Node.js, and React are required. Any experience with MongoDB is a huge plus."
        }
    ]

    return jsonify(dummy_jobs)

@app.route('/api/apply', methods=['POST'])
def apply_job():
    """
    Receives application data and triggers the Relay.app workflow.
    """
    if 'resume' not in request.files:
        return jsonify({"message": "No resume file part in the request"}), 400
    
    resume_file = request.files['resume']
    email = request.form.get('email')
    job_data_str = request.form.get('job_data')
    skills = request.form.get('skills')

    if not resume_file or not email or not job_data_str:
        return jsonify({"message": "Missing required fields"}), 400

    try:
        job_data = json.loads(job_data_str)
    except json.JSONDecodeError:
        return jsonify({"message": "Invalid job data format"}), 400
    
    # 1. Save the resume file securely
    filename = secure_filename(resume_file.filename)
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    resume_file.save(filepath)
    print(f"Resume saved to: {filepath}")
    
    # Construct the public URL using the base URL from your .env file
    resume_url = f"{PUBLIC_BASE_URL}/uploads/{filename}" 

    # 2. Prepare the payload for Relay.app
    payload = {
        "job_title": job_data.get('title'),
        "job_description": job_data.get('description'),
        "user_email": email,
        "resume_url": resume_url,
        "user_skills": skills
    }
    print("Sending payload to Relay.app:", payload)

    # 3. Send the webhook request to Relay.app
    try:
        relay_response = requests.post(RELAY_WEBHOOK_URL, json=payload, timeout=10)
        relay_response.raise_for_status() # Raise an error for bad status codes
        print("Successfully sent webhook to Relay.app")
        return jsonify({"message": "Application request sent to AI agent!", "relay_status": relay_response.status_code}), 200
    except requests.exceptions.RequestException as e:
        print(f"Error sending webhook to Relay.app: {e}")
        return jsonify({"message": "Failed to trigger AI agent. Please try again.", "error": str(e)}), 500

# This is a new route to serve the uploaded files publicly
@app.route('/uploads/<filename>')
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

if __name__ == '__main__':
    app.run(debug=True, port=5000)