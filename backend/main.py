import os
import io
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from PyPDF2 import PdfReader
import google.generativeai as genai
from dotenv import load_dotenv

# Load environment variables
load_dotenv()
# Also try loading from parent directory if backend was run from inside the backend/ folder
load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"))

# Initialize Gemini API (support both GEMINI_API_KEY and GEMINI_AI_KEY)
api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GEMINI_AI_KEY")
if not api_key:
    print("Warning: API Key not found in environment variables.")
else:
    genai.configure(api_key=api_key)

app = FastAPI()

# Enable CORS for the React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Default Vite dev server port
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {"message": "Backend Running"}

@app.post("/summarize")
async def summarize_pdf(file: UploadFile = File(...)):
    # Validate file type
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    
    try:
        # Read file contents into memory
        contents = await file.read()
        pdf_file = io.BytesIO(contents)
        
        # Extract text from PDF
        reader = PdfReader(pdf_file)
        text = ""
        for page in reader.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n"
        
        # Check if text was successfully extracted
        if not text.strip():
            raise HTTPException(status_code=400, detail="Could not extract text from the PDF. It might be scanned or empty.")
        
        # Call Gemini API to generate the summary
        model = genai.GenerativeModel("gemini-2.5-flash")
        
        prompt = (
            "You are an expert academic assistant. Summarize the following text extracted from a PDF. "
            "Provide a concise summary, key takeaways as bullet points, and any important terminology defined. "
            "Format the output beautifully with clear sections using Markdown.\n\n"
            f"--- TEXT START ---\n{text}\n--- TEXT END ---"
        )
        
        response = model.generate_content(prompt)
        
        return {
            "filename": file.filename,
            "summary": response.text
        }
        
    except HTTPException as he:
        raise he
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"An error occurred: {str(e)}")

@app.post("/generate-quiz")
async def generate_quiz(file: UploadFile = File(...)):
    # Validate file type
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    
    try:
        # Read file contents into memory
        contents = await file.read()
        pdf_file = io.BytesIO(contents)
        
        # Extract text from PDF
        reader = PdfReader(pdf_file)
        text = ""
        for page in reader.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n"
        
        # Check if text was successfully extracted
        if not text.strip():
            raise HTTPException(status_code=400, detail="Could not extract text from the PDF. It might be scanned or empty.")
        
        # Call Gemini API to generate the quiz
        model = genai.GenerativeModel("gemini-2.5-flash")
        
        prompt = (
            "You are an expert educator. Create a multiple-choice quiz based on the following text extracted from a PDF.\n"
            "Generate exactly 5 high-quality, relevant questions.\n"
            "Return the output as a JSON array of objects. Each object MUST have these keys:\n"
            "- 'question': the question text\n"
            "- 'options': an array of 4 distinct options/choices\n"
            "- 'answer': the index of the correct option in the options array (0, 1, 2, or 3)\n"
            "- 'explanation': a short explanation of why that answer is correct\n\n"
            f"--- TEXT START ---\n{text}\n--- TEXT END ---"
        )
        
        response = model.generate_content(
            prompt,
            generation_config={"response_mime_type": "application/json"}
        )
        
        # Parse the JSON response
        import json
        quiz_data = json.loads(response.text)
        
        return {
            "filename": file.filename,
            "quiz": quiz_data
        }
        
    except HTTPException as he:
        raise he
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"An error occurred: {str(e)}")