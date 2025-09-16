from langgraph.graph import StateGraph, END
from state import GraphState
from nodes import user_node, processor_node, answer_node


def create_graph():
    """
    Create and configure the LangGraph workflow.
    
    Flow: user_node -> processor_node -> answer_node
    """
    
    # Create the graph
    workflow = StateGraph(GraphState)
    
    # Add nodes
    workflow.add_node("user", user_node)
    workflow.add_node("processor", processor_node)
    workflow.add_node("answer", answer_node)
    
    # Define the flow
    workflow.set_entry_point("user")
    workflow.add_edge("user", "processor")
    workflow.add_edge("processor", "answer")
    workflow.add_edge("answer", END)
    
    # Compile the graph
    app = workflow.compile()
    
    return app

def run_graph(user_input: str = "", image_paths: list = None, audio_paths: list = None, conversation: list = None):
    """
    Run the complete graph with given inputs.
    
    Args:
        user_input: Text input from user
        image_paths: List of image file paths
        audio_paths: List of audio file paths
        conversation: List of conversation history between agent and human
        
    Returns:
        Final state with response
    """
    if image_paths is None:
        image_paths = []
    if audio_paths is None:
        audio_paths = []
    if conversation is None:
        conversation = []
    
    # Create initial state
    initial_state = {
        "messages": [],
        "user_input": user_input,
        "image_paths": image_paths,
        "audio_paths": audio_paths,
        "image_analysis": [],
        "audio_transcription": [],
        "web_search_results": None,
        "processor_output": None,
        "final_response": None,
        "error": None,
        "conversation": conversation
    }
    
    # Create and run graph
    app = create_graph()
    result = app.invoke(initial_state)
    return result

if __name__ == "__main__":
    # Test the graph
    result = run_graph(
        user_input="Analyze the content I've provided",
        image_paths=[],
        audio_paths=[]
    )
    
    print("\n" + "="*50)
    print("FINAL RESULT:")
    print("="*50)
    print(result.get("final_response", "No response generated"))
    
    if result.get("error"):
        print(f"\nError: {result['error']}")