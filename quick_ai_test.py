import requests
import json

# Test AI verification with longer timeout
def test_ai_verification():
    base_url = "https://newschecker-7.preview.emergentagent.com"
    api_url = f"{base_url}/api"
    
    # First register a user
    user_data = {
        "email": "ai_test_user@bharatfact.com",
        "password": "TestPass123!",
        "name": "AI Test User",
        "preferred_language": "en"
    }
    
    print("🔐 Registering user...")
    response = requests.post(f"{api_url}/auth/register", json=user_data)
    if response.status_code != 200:
        print(f"❌ Registration failed: {response.status_code}")
        return
    
    token = response.json()['access_token']
    print("✅ User registered successfully")
    
    # Test AI verification
    test_content = {
        "content": "Breaking: Government announces 5000 rupees for all citizens tomorrow. Share this message to get money faster!",
        "language": "en",
        "content_type": "text"
    }
    
    headers = {
        'Authorization': f'Bearer {token}',
        'Content-Type': 'application/json'
    }
    
    print("🤖 Testing AI verification (60s timeout)...")
    print(f"Content: {test_content['content'][:50]}...")
    
    try:
        response = requests.post(f"{api_url}/verify", json=test_content, headers=headers, timeout=60)
        
        if response.status_code == 200:
            result = response.json()
            print("✅ AI Verification successful!")
            print(f"   Claim: {result.get('claim', '')[:100]}...")
            print(f"   Truth Score: {result.get('truth_score')}/100")
            print(f"   Verdict: {result.get('verdict')}")
            print(f"   Sentiment Tone: {result.get('sentiment_analysis', {}).get('tone', 'N/A')}")
            print(f"   Risk Level: {result.get('sentiment_analysis', {}).get('risk_level', 'N/A')}")
            print(f"   Sources: {len(result.get('sources', []))} sources provided")
            print(f"   Explanation: {result.get('explanation', '')[:100]}...")
            return True
        else:
            print(f"❌ AI Verification failed: {response.status_code}")
            print(f"   Response: {response.text}")
            return False
            
    except requests.exceptions.Timeout:
        print("❌ AI Verification timed out after 60 seconds")
        return False
    except Exception as e:
        print(f"❌ AI Verification error: {str(e)}")
        return False

if __name__ == "__main__":
    test_ai_verification()