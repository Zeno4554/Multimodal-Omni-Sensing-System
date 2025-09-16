import os
from typing import Dict, Any
from dotenv import load_dotenv
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from langchain.agents import create_tool_calling_agent, AgentExecutor
from langchain_core.messages import HumanMessage
from groq import Groq

from state import GraphState
from tools import TOOLS, transcribe_audio, analyze_image, web_search

# Load environment variables
load_dotenv()
os.environ['GROQ_API_KEY'] = os.getenv("GROQ_API_KEY")

# Initialize LLM
llm = ChatGroq(
    model_name="llama-3.3-70b-versatile",
    temperature=0.7
)

def user_node(state: GraphState) -> Dict[str, Any]:
    """
    User interaction node - handles user input and file processing.
    This node processes user text input and prepares file paths for processing.
    """
    print("🔵 Executing User Node")
    
    try:
        # The user input and file paths should already be set by the API
        user_input = state.get("user_input", "")
        image_paths = state.get("image_paths", [])
        audio_paths = state.get("audio_paths", [])
        
        # Add user input as a message
        messages = state.get("messages", [])
        if user_input:
            messages.append(HumanMessage(content=user_input))
        
        print(f"User input: {user_input}")
        print(f"Image files: {len(image_paths)} files")
        print(f"Audio files: {len(audio_paths)} files")
        
        return {
            "messages": messages,
            "user_input": user_input,
            "image_paths": image_paths,
            "audio_paths": audio_paths,
            "error": None
        }
        
    except Exception as e:
        print(f"Error in user_node: {e}")
        return {
            "error": f"User node error: {str(e)}"
        }

def processor_node(state: GraphState) -> Dict[str, Any]:
    """
    Processor node - analyzes images, transcribes audio, and performs web searches.
    Uses LangChain agent with tools to process multimedia content.
    """
    print("🟡 Executing Processor Node")
    
    try:
        # Create agent with tools
        prompt = ChatPromptTemplate([
            ("system", """You are a multimedia processing AI assistant. Your name is MediaProcessor.
            You have access to tools for:
            - Transcribing audio files
            - Analyzing images
            - Performing web searches
            - Reasoning analysis
            
            Process all available multimedia content and provide comprehensive analysis."""),
            ("human", "{user_input}"),
            ("placeholder", "{agent_scratchpad}"),
        ])
        
        agent = create_tool_calling_agent(llm, TOOLS, prompt=prompt)
        agent_executor = AgentExecutor(agent=agent, tools=TOOLS, verbose=True)
        
        # Process images
        image_analysis = []
        for img_path in state.get("image_paths", []):
            if os.path.exists(img_path):
                analysis = analyze_image(img_path)
                image_analysis.append(f"Image {img_path}: {analysis}")

        print("image analysis results:")
        for result in image_analysis:
            print(f" - {result}")

        # Process audio
        audio_transcription = []
        for audio_path in state.get("audio_paths", []):
            if os.path.exists(audio_path):
                transcription = transcribe_audio.invoke({"audio_path": audio_path})
                audio_transcription.append(f"Audio {audio_path}: {transcription}")

        print("audio transcription results:")
        for result in audio_transcription:
            print(f" - {result}")

        # Perform web search if needed
        web_search_results = ""
        user_input = state.get("user_input", "")
        if user_input:
            # Simple heuristic to determine if web search is needed
            search_keywords = ["latest", "recent", "current", "news", "today", "update"]
            if any(keyword in user_input.lower() for keyword in search_keywords):
                web_search_results = web_search.invoke({"query": user_input})
        print(f"web search results: {web_search_results}")
        # Combine all processing results
        processor_output = f"""
        MULTIMEDIA ANALYSIS RESULTS:
        
        User Input: {user_input}
        
        Image Analysis Results:
        {chr(10).join(image_analysis) if image_analysis else "No images provided"}
        
        Audio Transcription Results:
        {chr(10).join(audio_transcription) if audio_transcription else "No audio provided"}
        
        Web Search Results:
        {web_search_results if web_search_results else "No web search performed"}
        """
        
        print("Processor analysis completed")
        
        return {
            "image_analysis": image_analysis,
            "audio_transcription": audio_transcription,
            "web_search_results": web_search_results,
            "processor_output": processor_output,
            "error": None
        }
        
    except Exception as e:
        print(f"Error in processor_node: {e}")
        return {
            "error": f"Processor node error: {str(e)}"
        }

def answer_node(state: GraphState) -> Dict[str, Any]:
    """
    Answer node - synthesizes all information and provides final response.
    Uses reasoning model to analyze all processed information.
    """
    print("🟢 Executing Answer Node")
    
    try:
        processor_output = state.get("processor_output", "")
        user_input = state.get("user_input", "")
        
        if not processor_output:
            # Fallback if processor failed
            final_response = "I apologize, but I wasn't able to process your multimedia content properly. Please try again."
        else:
            # Convert conversation list to readable string format
            conversation_list = state.get("conversation", [])
            conversation_str = ""
            for entry in conversation_list:
                if entry.get("role") == "human":
                    conversation_str += f"Human: {entry.get('content', '')}\n"
                    if entry.get("image_paths"):
                        conversation_str += f"  Images: {', '.join(entry.get('image_paths', []))}\n"
                    if entry.get("audio_paths"):
                        conversation_str += f"  Audio: {', '.join(entry.get('audio_paths', []))}\n"
                elif entry.get("role") == "agent":
                    conversation_str += f"Agent: {entry.get('content', '')}\n"
                conversation_str += "\n"
            # Use reasoning model directly for final analysis
            client = Groq(api_key=os.environ.get("GROQ_API_KEY"))
            
            prompt = f"""
            User Query: {user_input}
            
            Available Information:
            {processor_output}
            
            Please analyze all the provided information and provide a comprehensive, well-reasoned response to the user's query. 
            Consider all aspects of the multimedia content (images, audio, text) and provide insights, connections, and conclusions.
            
            Conversation History:
            {conversation_str}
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

            final_response = completion.choices[0].message.content
        
        print("Final response generated")
        
        return {
            "final_response": final_response,
            "error": None
        }
        
    except Exception as e:
        print(f"Error in answer_node: {e}")
        return {
            "error": f"Answer node error: {str(e)}"
        }