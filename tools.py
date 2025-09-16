import os
import json
import base64
import io
from typing import List
from langchain_core.tools import tool
from groq import Groq
from PIL import Image

# Initialize Groq client
client = Groq(api_key=os.environ.get("GROQ_API_KEY"))

@tool
def transcribe_audio(audio_path: str) -> str:
    """
    Transcribe audio file using Groq Whisper API.
    
    Args:
        audio_path: Path to the audio file
        
    Returns:
        Transcription text
    """
    try:
        with open(audio_path, "rb") as file:
            transcription = client.audio.transcriptions.create(
                file=file,
                model="whisper-large-v3-turbo",
                prompt="Provide a detailed transcription of the audio",
                response_format="text",
                language="en",
                temperature=0.0
            )
            return transcription
    except Exception as e:
        return f"Error transcribing audio: {str(e)}"

@tool
def analyze_image(image_path: str) -> str:
    """
    Analyze image content using Groq Vision API.
    
    Args:
        image_path: Path to the image file
        
    Returns:
        Image analysis description
    """
    try:
        def encode_image_under_4mb(image_path, max_size_bytes=4 * 1024 * 1024):
            with Image.open(image_path) as img:
                img_format = img.format
                quality = 85

                while True:
                    buffer = io.BytesIO()
                    img.save(buffer, format=img_format, optimize=True, quality=quality)
                    img_bytes = buffer.getvalue()
                    b64_str = base64.b64encode(img_bytes).decode("utf-8")

                    if len(b64_str.encode("utf-8")) <= max_size_bytes or quality <= 10:
                        return b64_str

                    quality -= 5

        base64_image = encode_image_under_4mb(image_path)

        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": "Analyze this image in detail. Describe what you see, any text present, objects, people, scenes, and provide insights about the content."},
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:image/jpeg;base64,{base64_image}",
                            },
                        },
                    ],
                }
            ],
            model="meta-llama/llama-4-scout-17b-16e-instruct",
        )

        return chat_completion.choices[0].message.content
    except Exception as e:
        return f"Error analyzing image: {str(e)}"

@tool
def web_search(query: str) -> str:
    """
    Perform web search using Groq browser search.
    
    Args:
        query: Search query string
        
    Returns:
        Search results
    """
    try:
        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "user", 
                    "content": f"Search for information about: {query}"
                }
            ],
            model="groq/compound",
            search_settings = {
           "exclude_domains": ["wikipedia.org"]
         }
        )

        return chat_completion.choices[0].message.content
    except Exception as e:
        return f"Error performing web search: {str(e)}"

# List of all tools for easy import
TOOLS = [transcribe_audio, analyze_image, web_search]