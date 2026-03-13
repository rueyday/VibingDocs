# Tool to rewrite text using LLM

import requests
from typing import Dict

async def rewrite_text_tool(text: str, instruction: str, api_keys: Dict[str, str]) -> str:
    # Placeholder: Use OpenAI or other LLM
    # For now, return modified text

    # Example with OpenAI
    if 'openai' in api_keys:
        api_key = api_keys['openai']
        url = "https://api.openai.com/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json"
        }
        data = {
            "model": "gpt-3.5-turbo",
            "messages": [
                {"role": "system", "content": "You are a helpful assistant."},
                {"role": "user", "content": f"Rewrite the following text: {text}\nInstruction: {instruction}"}
            ]
        }
        response = requests.post(url, headers=headers, json=data)
        if response.status_code == 200:
            result = response.json()
            return result['choices'][0]['message']['content']
        else:
            raise Exception("LLM API error")

    # Fallback
    return f"Rewritten: {text} (instruction: {instruction})"