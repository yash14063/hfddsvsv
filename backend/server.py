from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
from emergentintegrations.llm.chat import LlmChat, UserMessage
import asyncio
import re

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()
JWT_SECRET = os.environ['JWT_SECRET_KEY']
JWT_ALGORITHM = os.environ['JWT_ALGORITHM']
EMERGENT_LLM_KEY = os.environ['EMERGENT_LLM_KEY']

app = FastAPI()
api_router = APIRouter(prefix="/api")

logger = logging.getLogger(__name__)

# Models
class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str
    preferred_language: str = "en"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: Dict[str, Any]

class VerificationRequest(BaseModel):
    content: str
    language: str = "en"
    content_type: str = "text"  # text, image_url, video_url

class VerificationResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    content: str
    claim: str
    truth_score: int  # 0-100
    verdict: str  # "Verified", "Suspicious", "False", "Unverifiable"
    explanation: str
    sources: List[str]
    sentiment_analysis: Dict[str, Any]
    language: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Utility Functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=int(os.environ['JWT_ACCESS_TOKEN_EXPIRE_MINUTES']))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

# AI Agents
class BharatFactAgents:
    def __init__(self):
        self.api_key = EMERGENT_LLM_KEY
    
    async def extract_claim(self, content: str, language: str) -> str:
        """Gemini 2.5 Flash - Fast claim extraction"""
        try:
            chat = LlmChat(
                api_key=self.api_key,
                session_id=f"claim_extract_{uuid.uuid4()}",
                system_message="You are a claim extraction agent. Extract the main factual claim from the given content. Return ONLY the extracted claim, nothing else. Keep it concise and clear."
            ).with_model("gemini", "gemini-2.5-flash")
            
            message = UserMessage(text=f"Extract the main claim from this content:\n{content}")
            response = await chat.send_message(message)
            return response.strip()
        except Exception as e:
            logger.error(f"Claim extraction error: {e}")
            return content[:200]  # Fallback to truncated content
    
    async def verify_claim(self, claim: str, language: str) -> Dict[str, Any]:
        """GPT-5 - Powerful verification reasoning"""
        try:
            chat = LlmChat(
                api_key=self.api_key,
                session_id=f"verify_{uuid.uuid4()}",
                system_message="""You are a fact-checking verification agent specialized in Indian contexts. 
                Analyze the claim and provide:
                1. Truth Score (0-100): How likely this claim is true
                2. Verdict: One of [Verified, Suspicious, False, Unverifiable]
                3. Brief reasoning (2-3 sentences)
                4. Suggested sources to check (list 2-3 relevant Indian sources)
                
                Format your response EXACTLY as:
                SCORE: [number]
                VERDICT: [verdict]
                REASONING: [reasoning]
                SOURCES: [source1, source2, source3]
                """
            ).with_model("openai", "gpt-5")
            
            message = UserMessage(text=f"Verify this claim for Indian context:\n{claim}")
            response = await chat.send_message(message)
            
            # Parse response
            score = 50
            verdict = "Unverifiable"
            reasoning = "Unable to verify"
            sources = ["PIB India", "News portals", "Government websites"]
            
            score_match = re.search(r'SCORE:\s*(\d+)', response)
            if score_match:
                score = int(score_match.group(1))
            
            verdict_match = re.search(r'VERDICT:\s*(\w+)', response)
            if verdict_match:
                verdict = verdict_match.group(1)
            
            reasoning_match = re.search(r'REASONING:\s*(.+?)(?=SOURCES:|$)', response, re.DOTALL)
            if reasoning_match:
                reasoning = reasoning_match.group(1).strip()
            
            sources_match = re.search(r'SOURCES:\s*(.+?)$', response, re.DOTALL)
            if sources_match:
                sources_text = sources_match.group(1).strip()
                sources = [s.strip() for s in sources_text.split(',') if s.strip()]
            
            return {
                "truth_score": min(100, max(0, score)),
                "verdict": verdict,
                "reasoning": reasoning,
                "sources": sources
            }
        except Exception as e:
            logger.error(f"Verification error: {e}")
            return {
                "truth_score": 50,
                "verdict": "Unverifiable",
                "reasoning": "Unable to complete verification at this time.",
                "sources": ["PIB India", "News portals"]
            }
    
    async def analyze_sentiment(self, claim: str, content: str) -> Dict[str, Any]:
        """Claude Sonnet 4 - Nuanced sentiment and context analysis"""
        try:
            chat = LlmChat(
                api_key=self.api_key,
                session_id=f"sentiment_{uuid.uuid4()}",
                system_message="""You are a sentiment and context analysis agent for Indian misinformation detection.
                Analyze the emotional tone and potential impact.
                
                Provide analysis in this format:
                TONE: [Neutral/Fearful/Angry/Panic/Biased]
                RISK: [Low/Medium/High]
                IMPACT: [brief description of potential social impact]
                KEYWORDS: [comma-separated emotional/loaded words found]
                """
            ).with_model("anthropic", "claude-4-sonnet-20250514")
            
            message = UserMessage(text=f"Analyze sentiment and context:\nClaim: {claim}\nOriginal: {content[:500]}")
            response = await chat.send_message(message)
            
            # Parse response
            tone = "Neutral"
            risk = "Low"
            impact = "Minimal social impact"
            keywords = []
            
            tone_match = re.search(r'TONE:\s*(\w+)', response)
            if tone_match:
                tone = tone_match.group(1)
            
            risk_match = re.search(r'RISK:\s*(\w+)', response)
            if risk_match:
                risk = risk_match.group(1)
            
            impact_match = re.search(r'IMPACT:\s*(.+?)(?=KEYWORDS:|$)', response, re.DOTALL)
            if impact_match:
                impact = impact_match.group(1).strip()
            
            keywords_match = re.search(r'KEYWORDS:\s*(.+?)$', response, re.DOTALL)
            if keywords_match:
                keywords_text = keywords_match.group(1).strip()
                keywords = [k.strip() for k in keywords_text.split(',') if k.strip()]
            
            return {
                "tone": tone,
                "risk_level": risk,
                "potential_impact": impact,
                "emotional_keywords": keywords
            }
        except Exception as e:
            logger.error(f"Sentiment analysis error: {e}")
            return {
                "tone": "Neutral",
                "risk_level": "Low",
                "potential_impact": "Unable to assess",
                "emotional_keywords": []
            }
    
    async def generate_explanation(self, claim: str, verification: Dict, sentiment: Dict, language: str) -> str:
        """GPT-5 - Multilingual explanation generation"""
        try:
            lang_map = {
                "en": "English",
                "hi": "Hindi (Devanagari script)",
                "mr": "Marathi (Devanagari script)",
                "ta": "Tamil"
            }
            
            target_lang = lang_map.get(language, "English")
            
            chat = LlmChat(
                api_key=self.api_key,
                session_id=f"explain_{uuid.uuid4()}",
                system_message=f"""You are an explanation agent that communicates fact-check results clearly in {target_lang}.
                Write a clear, simple explanation suitable for common people. Keep it 2-3 sentences.
                Be empathetic and helpful. If false, warn gently. If verified, confirm clearly.
                """
            ).with_model("openai", "gpt-5")
            
            verdict = verification.get('verdict', 'Unverifiable')
            score = verification.get('truth_score', 50)
            reasoning = verification.get('reasoning', '')
            
            prompt = f"""Create a simple explanation in {target_lang} for:
            
Claim: {claim}
            Verdict: {verdict}
            Truth Score: {score}/100
            Analysis: {reasoning}
            
            Write a helpful, clear explanation for common people."""
            
            message = UserMessage(text=prompt)
            response = await chat.send_message(message)
            return response.strip()
        except Exception as e:
            logger.error(f"Explanation generation error: {e}")
            return "Unable to generate explanation at this time. Please try again."

agents = BharatFactAgents()

# API Endpoints
@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserRegister):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id,
        "email": user_data.email,
        "password": hash_password(user_data.password),
        "name": user_data.name,
        "preferred_language": user_data.preferred_language,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user)
    
    token = create_access_token({"sub": user_id})
    user_response = {k: v for k, v in user.items() if k not in ["password", "_id"]}
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user_response
    }

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token({"sub": user["id"]})
    user_response = {k: v for k, v in user.items() if k not in ["password", "_id"]}
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user_response
    }

@api_router.post("/verify", response_model=VerificationResult)
async def verify_content(request: VerificationRequest, current_user: dict = Depends(get_current_user)):
    try:
        # Run AI agents in parallel where possible
        claim = await agents.extract_claim(request.content, request.language)
        
        # Run verification and sentiment analysis in parallel
        verification, sentiment = await asyncio.gather(
            agents.verify_claim(claim, request.language),
            agents.analyze_sentiment(claim, request.content)
        )
        
        # Generate explanation
        explanation = await agents.generate_explanation(claim, verification, sentiment, request.language)
        
        # Create result
        result = VerificationResult(
            user_id=current_user["id"],
            content=request.content,
            claim=claim,
            truth_score=verification["truth_score"],
            verdict=verification["verdict"],
            explanation=explanation,
            sources=verification["sources"],
            sentiment_analysis=sentiment,
            language=request.language
        )
        
        # Save to database
        result_dict = result.model_dump()
        result_dict['timestamp'] = result_dict['timestamp'].isoformat()
        await db.verifications.insert_one(result_dict)
        
        return result
    except Exception as e:
        logger.error(f"Verification failed: {e}")
        raise HTTPException(status_code=500, detail=f"Verification failed: {str(e)}")

@api_router.get("/verifications/history", response_model=List[VerificationResult])
async def get_history(current_user: dict = Depends(get_current_user), limit: int = 20):
    verifications = await db.verifications.find(
        {"user_id": current_user["id"]},
        {"_id": 0}
    ).sort("timestamp", -1).limit(limit).to_list(limit)
    
    for v in verifications:
        if isinstance(v['timestamp'], str):
            v['timestamp'] = datetime.fromisoformat(v['timestamp'])
    
    return verifications

@api_router.get("/user/profile")
async def get_profile(current_user: dict = Depends(get_current_user)):
    return {k: v for k, v in current_user.items() if k not in ["password", "_id"]}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()