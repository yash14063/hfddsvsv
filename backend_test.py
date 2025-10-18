import requests
import sys
import json
from datetime import datetime

class BharatFactAPITester:
    def __init__(self, base_url="https://newschecker-7.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_data = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)

            print(f"   Status: {response.status_code}")
            
            success = response.status_code == expected_status
            
            if success:
                try:
                    response_data = response.json()
                    self.log_test(name, True)
                    return True, response_data
                except:
                    self.log_test(name, True, "No JSON response")
                    return True, {}
            else:
                try:
                    error_data = response.json()
                    self.log_test(name, False, f"Status {response.status_code}: {error_data}")
                except:
                    self.log_test(name, False, f"Status {response.status_code}: {response.text}")
                return False, {}

        except requests.exceptions.Timeout:
            self.log_test(name, False, "Request timeout")
            return False, {}
        except Exception as e:
            self.log_test(name, False, f"Request error: {str(e)}")
            return False, {}

    def test_user_registration(self):
        """Test user registration"""
        test_user_data = {
            "email": f"test_user_{datetime.now().strftime('%H%M%S')}@bharatfact.com",
            "password": "TestPass123!",
            "name": "Test User",
            "preferred_language": "en"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_user_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_data = response['user']
            print(f"   Token received: {self.token[:20]}...")
            return True
        return False

    def test_user_login(self):
        """Test user login with existing credentials"""
        if not self.user_data:
            return False
            
        login_data = {
            "email": self.user_data['email'],
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "User Login",
            "POST", 
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            print(f"   New token: {self.token[:20]}...")
            return True
        return False

    def test_get_profile(self):
        """Test getting user profile"""
        success, response = self.run_test(
            "Get User Profile",
            "GET",
            "user/profile",
            200
        )
        
        if success and 'email' in response:
            print(f"   Profile: {response.get('name')} ({response.get('email')})")
            return True
        return False

    def test_content_verification(self):
        """Test content verification with AI agents"""
        test_content = {
            "content": "Breaking: Government announces 5000 rupees for all citizens tomorrow. Share this message to get money faster!",
            "language": "en",
            "content_type": "text"
        }
        
        print(f"   Testing with content: {test_content['content'][:50]}...")
        
        success, response = self.run_test(
            "Content Verification",
            "POST",
            "verify",
            200,
            data=test_content
        )
        
        if success:
            required_fields = ['claim', 'truth_score', 'verdict', 'explanation', 'sources', 'sentiment_analysis']
            missing_fields = [field for field in required_fields if field not in response]
            
            if missing_fields:
                self.log_test("Verification Response Structure", False, f"Missing fields: {missing_fields}")
                return False
            else:
                print(f"   Claim: {response.get('claim', '')[:50]}...")
                print(f"   Truth Score: {response.get('truth_score')}/100")
                print(f"   Verdict: {response.get('verdict')}")
                print(f"   Sentiment: {response.get('sentiment_analysis', {}).get('tone', 'N/A')}")
                self.log_test("Verification Response Structure", True)
                return True
        return False

    def test_multilingual_verification(self):
        """Test verification in different languages"""
        languages = ["hi", "mr", "ta"]
        test_content = {
            "content": "सरकार कल सभी नागरिकों को 5000 रुपये देने की घोषणा कर रही है।",
            "content_type": "text"
        }
        
        for lang in languages:
            test_content["language"] = lang
            success, response = self.run_test(
                f"Multilingual Verification ({lang})",
                "POST",
                "verify",
                200,
                data=test_content
            )
            
            if success and response.get('language') == lang:
                print(f"   Language {lang} explanation: {response.get('explanation', '')[:50]}...")
            else:
                return False
        return True

    def test_verification_history(self):
        """Test getting verification history"""
        success, response = self.run_test(
            "Get Verification History",
            "GET",
            "verifications/history",
            200
        )
        
        if success and isinstance(response, list):
            print(f"   History items: {len(response)}")
            if len(response) > 0:
                first_item = response[0]
                required_fields = ['id', 'claim', 'truth_score', 'verdict', 'timestamp']
                missing_fields = [field for field in required_fields if field not in first_item]
                
                if missing_fields:
                    self.log_test("History Response Structure", False, f"Missing fields: {missing_fields}")
                    return False
                else:
                    self.log_test("History Response Structure", True)
            return True
        return False

    def test_authentication_protection(self):
        """Test that protected endpoints require authentication"""
        # Save current token
        original_token = self.token
        self.token = None
        
        # Test protected endpoints without token
        protected_tests = [
            ("verify", "POST", {"content": "test", "language": "en"}),
            ("verifications/history", "GET", None),
            ("user/profile", "GET", None)
        ]
        
        all_protected = True
        for endpoint, method, data in protected_tests:
            success, _ = self.run_test(
                f"Protected Endpoint {endpoint} (No Auth)",
                method,
                endpoint,
                401,  # Expecting 401 Unauthorized
                data=data
            )
            if not success:
                all_protected = False
        
        # Restore token
        self.token = original_token
        return all_protected

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🚀 Starting BharatFact API Tests")
        print(f"   Base URL: {self.base_url}")
        print("=" * 60)
        
        # Test sequence
        tests = [
            ("User Registration", self.test_user_registration),
            ("User Login", self.test_user_login),
            ("Get Profile", self.test_get_profile),
            ("Content Verification", self.test_content_verification),
            ("Multilingual Verification", self.test_multilingual_verification),
            ("Verification History", self.test_verification_history),
            ("Authentication Protection", self.test_authentication_protection)
        ]
        
        for test_name, test_func in tests:
            try:
                result = test_func()
                if not result:
                    print(f"⚠️  {test_name} failed - continuing with other tests")
            except Exception as e:
                self.log_test(test_name, False, f"Exception: {str(e)}")
                print(f"💥 {test_name} threw exception: {str(e)}")
        
        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("⚠️  Some tests failed")
            return 1

def main():
    tester = BharatFactAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())