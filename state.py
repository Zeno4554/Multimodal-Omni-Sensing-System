from typing import TypedDict, List, Optional
from langchain_core.messages import BaseMessage

class GraphState(TypedDict):
    """
    Represents the state of our graph.
    
    Attributes:
        messages: List of messages
        user_input: Text input from user
        image_paths: List of paths to uploaded images
        audio_paths: List of paths to uploaded audio files
        image_analysis: Results from image processing
        audio_transcription: Results from audio transcription
        web_search_results: Results from web searches
        processor_output: Combined analysis from processor node
        final_response: Final response from answer node
        error: Any error that occurred during processing
        conversation: List of conversation history between agent and human
    """
    messages: List[BaseMessage]
    user_input: Optional[str]
    image_paths: List[str]
    audio_paths: List[str]
    image_analysis: List[str]
    audio_transcription: List[str]
    web_search_results: Optional[str]
    processor_output: Optional[str]
    final_response: Optional[str]
    error: Optional[str]
    conversation: List[dict]