import os
import uuid
from typing import List, Optional
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import shutil
from pathlib import Path

from graph import run_graph

# Create FastAPI app
app = FastAPI(title="LangGraph Multimedia Processor", version="1.0.0")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create directories for uploads
UPLOAD_DIR = Path("uploads")
IMG_DIR = UPLOAD_DIR / "img"
AUDIO_DIR = UPLOAD_DIR / "audio"

IMG_DIR.mkdir(parents=True, exist_ok=True)
AUDIO_DIR.mkdir(parents=True, exist_ok=True)

# Mount static files for frontend
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/", response_class=HTMLResponse)
async def read_root():
    """Serve the main HTML page."""
    try:
        with open("static/index.html", "r", encoding="utf-8") as f:
            return HTMLResponse(content=f.read(), status_code=200)
    except FileNotFoundError:
        return HTMLResponse(
            content="<h1>Frontend not found. Please create static/index.html</h1>",
            status_code=404
        )
@app.post("/process")
async def process_multimedia(
    text_input: Optional[str] = Form(None),
    images: List[UploadFile] = File(default=[]),
    audios: List[UploadFile] = File(default=[])
):
    """
    Process multimedia input through the LangGraph workflow.
    
    Args:
        text_input: Text input from user
        images: List of image files (max 5)
        audios: List of audio files (max 2)
        
    Returns:
        Processed response from the graph
    """
    try:
        # Validate file limits
        if len(images) > 5:
            raise HTTPException(status_code=400, detail="Maximum 5 images allowed")
        
        if len(audios) > 2:
            raise HTTPException(status_code=400, detail="Maximum 2 audio files allowed")
        
        image_paths = []
        audio_paths = []
        
        # Save uploaded images
        for i, image in enumerate(images):
            if image.filename:
                # Validate image file type
                allowed_image_types = {"image/jpeg", "image/png", "image/gif", "image/webp"}
                if image.content_type not in allowed_image_types:
                    raise HTTPException(
                        status_code=400, 
                        detail=f"Invalid image type: {image.content_type}. Allowed: jpeg, png, gif, webp"
                    )
                
                # Generate unique filename
                file_extension = image.filename.split(".")[-1]
                unique_filename = f"{uuid.uuid4()}_{i}.{file_extension}"
                file_path = IMG_DIR / unique_filename
                
                # Save file
                with open(file_path, "wb") as buffer:
                    shutil.copyfileobj(image.file, buffer)
                
                image_paths.append(str(file_path))
        
        # Save uploaded audio files
        for i, audio in enumerate(audios):
            if audio.filename:
                # Validate audio file type
                allowed_audio_types = {"audio/mpeg", "audio/wav", "audio/mp3", "audio/m4a", "audio/ogg"}
                if audio.content_type not in allowed_audio_types:
                    raise HTTPException(
                        status_code=400, 
                        detail=f"Invalid audio type: {audio.content_type}. Allowed: mp3, wav, m4a, ogg"
                    )
                
                # Generate unique filename
                file_extension = audio.filename.split(".")[-1]
                unique_filename = f"{uuid.uuid4()}_{i}.{file_extension}"
                file_path = AUDIO_DIR / unique_filename
                
                # Save file
                with open(file_path, "wb") as buffer:
                    shutil.copyfileobj(audio.file, buffer)
                
                audio_paths.append(str(file_path))
        
        # Run the LangGraph workflow
        result = run_graph(
            user_input=text_input or "",
            image_paths=image_paths,
            audio_paths=audio_paths
        )
        print(result)

        # Clean up uploaded files after processing
        for path in image_paths + audio_paths:
            try:
                os.remove(path)
            except:
                pass  # File might already be deleted or not exist
        
        # Return response
        if result.get("error"):
            return JSONResponse(
                status_code=500,
                content={
                    "success": False,
                    "error": result["error"],
                    "response": None
                }
            )
        
        return JSONResponse(content={
            "success": True,
            "response": result.get("final_response", "No response generated"),
            "processing_info": {
                "images_processed": len(image_paths),
                "audios_processed": len(audio_paths),
                "text_provided": bool(text_input)
            }
        })
        
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "error": str(e),
                "response": None
            }
        )

@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "message": "LangGraph Multimedia Processor is running"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)