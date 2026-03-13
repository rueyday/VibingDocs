# FastAPI backend for DocAgent

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from agent import DocAgent
import os

app = FastAPI(title="DocAgent Backend", version="1.0.0")

class RewriteRequest(BaseModel):
    text: str
    instruction: str

class APIKeyRequest(BaseModel):
    provider: str  # openai, anthropic, openrouter
    api_key: str

agent = DocAgent()

@app.post("/rewrite")
async def rewrite_text(request: RewriteRequest):
    try:
        result = await agent.rewrite_text(request.text, request.instruction)
        return {"rewritten_text": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/set_api_key")
async def set_api_key(request: APIKeyRequest):
    # Store API key securely (in env or config)
    os.environ[f"{request.provider.upper()}_API_KEY"] = request.api_key
    return {"status": "API key set"}

@app.get("/health")
async def health():
    return {"status": "healthy"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)