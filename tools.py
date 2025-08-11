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
            model="openai/gpt-oss-20b",
            temperature=1,
            max_completion_tokens=2048,
            top_p=1,
            stream=False,
            stop=None,
            tool_choice="required",
            tools=[
                {
                    "type": "browser_search"
                }
            ]
        )

        return chat_completion.choices[0].message.content
    except Exception as e:
        return f"Error performing web search: {str(e)}"

@tool
def reasoning_analysis(combined_info: str, user_query: str) -> str:
    """
    Perform deep reasoning analysis using Groq reasoning model.
    
    Args:
        combined_info: Combined information from all sources
        user_query: Original user query
        
    Returns:
        Reasoning analysis result
    """
    try:
        prompt = f"""
        User Query: {user_query}
        
        Available Information:
        {combined_info}
        
        Please analyze all the provided information and provide a comprehensive, well-reasoned response to the user's query. 
        Consider all aspects of the multimedia content (images, audio, text) and provide insights, connections, and conclusions.
        """

        completion = client.chat.completions.create(
            model="deepseek-r1-distill-llama-70b",
            messages=[
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            temperature=0.6,
            max_completion_tokens=1024,
            top_p=0.95,
            stream=False,
            reasoning_format="raw"
        )

        return completion.choices[0].message.content
    except Exception as e:
        return f"Error in reasoning analysis: {str(e)}"

# List of all tools for easy import
TOOLS = [transcribe_audio, analyze_image, web_search, reasoning_analysis]