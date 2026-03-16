import requests
import sys
from datetime import datetime
import json
import uuid

class ITGenieAPITester:
    def __init__(self, base_url="https://itgenie-preview.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.session_id = None
        self.user_email = f"test_{datetime.now().strftime('%H%M%S')}@test.com"

    def run_test(self, name, method, endpoint, expected_status, data=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    return success, response_data
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Raw Response: {response.text[:200]}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test health endpoint"""
        success, response = self.run_test(
            "Health Check",
            "GET",
            "api/health",
            200
        )
        return success

    def test_user_registration(self):
        """Test user registration"""
        user_data = {
            "name": "Test Admin",
            "email": self.user_email,
            "password": "TestPass123!"
        }
        success, response = self.run_test(
            "User Registration",
            "POST",
            "api/auth/register",
            200,
            data=user_data
        )
        if success and 'access_token' in response:
            self.token = response['access_token']
            print(f"   ✓ Got access token: {self.token[:20]}...")
            return True
        return False

    def test_user_login(self):
        """Test user login with registered credentials"""
        login_data = {
            "email": self.user_email,
            "password": "TestPass123!"
        }
        success, response = self.run_test(
            "User Login",
            "POST",
            "api/auth/login",
            200,
            data=login_data
        )
        return success

    def test_get_user_profile(self):
        """Test getting current user profile"""
        if not self.token:
            print("❌ Skipping user profile test - no auth token")
            return False
        
        success, response = self.run_test(
            "Get User Profile",
            "GET",
            "api/auth/me",
            200
        )
        return success

    def test_company_settings(self):
        """Test company settings endpoints"""
        # Test GET company settings
        success1, response = self.run_test(
            "Get Company Settings",
            "GET",
            "api/company/settings",
            200
        )
        
        if not success1:
            return False

        # Test PUT company settings (requires auth)
        if not self.token:
            print("❌ Skipping company settings update - no auth token")
            return success1

        update_data = {
            "company_name": "Test IT Company",
            "chatbot_name": "TestGenie",
            "chatbot_greeting": "Hello! I'm TestGenie, your IT assistant."
        }
        success2, response = self.run_test(
            "Update Company Settings",
            "PUT",
            "api/company/settings",
            200,
            data=update_data
        )
        return success1 and success2

    def test_chat_functionality(self):
        """Test chat endpoints"""
        # Test send message
        chat_data = {
            "message": "Hello, I need help with my computer",
            "session_id": None
        }
        success1, response = self.run_test(
            "Send Chat Message",
            "POST",
            "api/chat/send",
            200,
            data=chat_data
        )
        
        if success1 and 'session_id' in response:
            self.session_id = response['session_id']
            print(f"   ✓ Got session ID: {self.session_id}")
            
            # Test get chat history
            success2, response = self.run_test(
                "Get Chat History",
                "GET",
                f"api/chat/history/{self.session_id}",
                200
            )
            
            # Test get chat sessions
            success3, response = self.run_test(
                "Get Chat Sessions",
                "GET",
                "api/chat/sessions",
                200
            )
            
            return success1 and success2 and success3
        return success1

    def test_knowledge_base(self):
        """Test knowledge base endpoints"""
        # Test GET knowledge entries
        success1, response = self.run_test(
            "Get Knowledge Entries",
            "GET",
            "api/knowledge/",
            200
        )
        
        if not self.token:
            print("❌ Skipping knowledge base creation - no auth token")
            return success1

        # Test POST new knowledge entry
        entry_data = {
            "title": "Test IT Issue",
            "content": "This is a test knowledge base entry for common IT issues.",
            "category": "troubleshooting"
        }
        success2, response = self.run_test(
            "Create Knowledge Entry",
            "POST",
            "api/knowledge/",
            200,
            data=entry_data
        )
        
        return success1 and success2

    def test_support_tickets(self):
        """Test support tickets endpoints"""
        # Test GET tickets
        success1, response = self.run_test(
            "Get Support Tickets",
            "GET",
            "api/tickets/",
            200
        )
        
        # Test POST new ticket
        ticket_data = {
            "title": "Test IT Support Ticket",
            "description": "This is a test ticket for IT support.",
            "category": "general",
            "priority": "medium",
            "user_email": self.user_email,
            "chat_session_id": self.session_id
        }
        success2, response = self.run_test(
            "Create Support Ticket",
            "POST",
            "api/tickets/",
            200,
            data=ticket_data
        )
        
        return success1 and success2

    def test_system_analysis(self):
        """Test new system analysis endpoints"""
        # Test quick system check
        success1, response = self.run_test(
            "System Quick Check",
            "GET",
            "api/system/quick-check",
            200
        )
        
        if success1:
            print(f"   ✓ System Status: {response.get('status', 'unknown')}")
            if 'cpu_percent' in response:
                print(f"   ✓ CPU: {response['cpu_percent']}%")
            if 'ram_percent' in response:
                print(f"   ✓ RAM: {response['ram_percent']}%")
            if 'disk_percent' in response:
                print(f"   ✓ Disk: {response['disk_percent']}%")
        
        # Test detailed system info
        success2, response = self.run_test(
            "System Detailed Info",
            "GET",
            "api/system/info",
            200
        )
        
        if success2:
            print(f"   ✓ Device: {response.get('device_name', 'unknown')}")
            print(f"   ✓ OS: {response.get('os_version', 'unknown')}")
            print(f"   ✓ Network Connected: {response.get('network_connected', False)}")
            print(f"   ✓ Internet Available: {response.get('internet_available', False)}")
            print(f"   ✓ VPN Connected: {response.get('vpn_connected', False)}")
        
        # Test top processes
        success3, response = self.run_test(
            "System Top Processes",
            "GET",
            "api/system/processes",
            200
        )
        
        if success3:
            top_cpu = response.get('top_cpu_processes', [])
            top_memory = response.get('top_memory_processes', [])
            print(f"   ✓ Found {len(top_cpu)} top CPU processes")
            print(f"   ✓ Found {len(top_memory)} top memory processes")
        
        return success1 and success2 and success3

    def test_voice_synthesis(self):
        """Test voice text-to-speech endpoint"""
        tts_data = {
            "text": "Hello, this is a test of the voice synthesis system.",
            "voice": "nova",
            "speed": 1.0
        }
        success, response = self.run_test(
            "Voice Text-to-Speech",
            "POST",
            "api/voice/synthesize",
            200,
            data=tts_data
        )
        
        if success:
            print(f"   ✓ Audio generated: {'audio_base64' in response}")
            print(f"   ✓ Success flag: {response.get('success', False)}")
        
        return success

    def test_chat_with_system_context(self):
        """Test chat with system context flag"""
        chat_data = {
            "message": "How is my computer performance? Is it running slow?",
            "session_id": self.session_id,
            "include_system_context": True,
            "language": "en"
        }
        success, response = self.run_test(
            "Chat with System Context",
            "POST",
            "api/chat/send",
            200,
            data=chat_data
        )
        
        if success:
            print(f"   ✓ AI Response received: {len(response.get('response', ''))} characters")
            response_text = response.get('response', '').lower()
            # Check if response contains system-related information
            system_keywords = ['cpu', 'memory', 'ram', 'disk', 'performance', 'system', '%']
            has_system_info = any(keyword in response_text for keyword in system_keywords)
            print(f"   ✓ Response contains system metrics: {has_system_info}")
        
        return success

def main():
    print("🚀 Starting ITGenie API Testing...")
    print("=" * 50)
    
    # Setup
    tester = ITGenieAPITester()
    
    # Run tests in order
    tests = [
        ("Health Check", tester.test_health_check),
        ("User Registration", tester.test_user_registration),
        ("User Login", tester.test_user_login),  
        ("User Profile", tester.test_get_user_profile),
        ("Company Settings", tester.test_company_settings),
        ("Chat Functionality", tester.test_chat_functionality),
        ("Knowledge Base", tester.test_knowledge_base),
        ("Support Tickets", tester.test_support_tickets),
        ("System Analysis", tester.test_system_analysis),
        ("Voice Synthesis", tester.test_voice_synthesis),
        ("Chat with System Context", tester.test_chat_with_system_context),
    ]
    
    failed_tests = []
    
    for test_name, test_func in tests:
        try:
            if not test_func():
                failed_tests.append(test_name)
        except Exception as e:
            print(f"❌ {test_name} crashed: {str(e)}")
            failed_tests.append(test_name)
    
    # Print results
    print("\n" + "=" * 50)
    print(f"📊 TEST RESULTS")
    print(f"Tests run: {tester.tests_run}")
    print(f"Tests passed: {tester.tests_passed}")
    print(f"Tests failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run*100):.1f}%" if tester.tests_run > 0 else "0%")
    
    if failed_tests:
        print(f"\n❌ Failed tests: {', '.join(failed_tests)}")
        return 1
    else:
        print(f"\n✅ All tests passed!")
        return 0

if __name__ == "__main__":
    sys.exit(main())