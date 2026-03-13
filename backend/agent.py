# Agent logic for DocAgent

import os
from typing import Optional
from tools.read_doc import read_document
from tools.rewrite_text import rewrite_text_tool
from tools.apply_patch import apply_patch

class DocAgent:
    def __init__(self):
        self.api_keys = {}

    def set_api_key(self, provider: str, key: str):
        self.api_keys[provider] = key

    async def rewrite_text(self, text: str, instruction: str) -> str:
        # Use the rewrite tool
        return await rewrite_text_tool(text, instruction, self.api_keys)

    async def read_document(self, doc_id: str) -> str:
        return await read_document(doc_id)

    async def apply_patch(self, doc_id: str, patch: str):
        return await apply_patch(doc_id, patch)

    # Other methods for comments, etc.