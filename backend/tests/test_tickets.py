"""
ITGenie Ticket Management System Tests
Testing CRUD operations, notes, filters, stats, and client ticket views
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://itgenie-preview.preview.emergentagent.com')
BASE_URL = BASE_URL.rstrip('/')

# Test credentials
ADMIN_EMAIL = "admin@test.com"
ADMIN_PASSWORD = "admin123"
TEST_USER_ID = "test_user_123"
TEST_USER_NAME = "Test User"


class TestAPIHealth:
    """Basic API health checks"""
    
    def test_api_root(self):
        """Test API root endpoint"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        print("API Root endpoint working")
    
    def test_api_health(self):
        """Test API health endpoint"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data.get("status") == "healthy"
        print("API Health check passed")


class TestAuthFlow:
    """Authentication tests"""
    
    def test_admin_login(self):
        """Test admin login and get token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        
        # If login fails, try to register first
        if response.status_code == 401:
            register_response = requests.post(f"{BASE_URL}/api/auth/register", json={
                "email": ADMIN_EMAIL,
                "password": ADMIN_PASSWORD,
                "name": "Test Admin"
            })
            if register_response.status_code == 200:
                response = requests.post(f"{BASE_URL}/api/auth/login", json={
                    "email": ADMIN_EMAIL,
                    "password": ADMIN_PASSWORD
                })
        
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        print(f"Admin login successful")
        return data["access_token"]
    
    def test_get_auth_token(self):
        """Helper to get auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code == 401:
            # Register if not exists
            requests.post(f"{BASE_URL}/api/auth/register", json={
                "email": ADMIN_EMAIL,
                "password": ADMIN_PASSWORD,
                "name": "Test Admin"
            })
            response = requests.post(f"{BASE_URL}/api/auth/login", json={
                "email": ADMIN_EMAIL,
                "password": ADMIN_PASSWORD
            })
        return response.json().get("access_token")


@pytest.fixture
def auth_token():
    """Fixture to get auth token for authenticated tests"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    if response.status_code == 401:
        # Register if not exists
        requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD,
            "name": "Test Admin"
        })
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
    return response.json().get("access_token")


class TestTicketCRUD:
    """Ticket CRUD operations tests"""
    
    def test_list_tickets(self):
        """Test listing all tickets"""
        response = requests.get(f"{BASE_URL}/api/tickets/")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Listed {len(data)} tickets")
        return data
    
    def test_get_ticket_stats(self):
        """Test getting ticket statistics"""
        response = requests.get(f"{BASE_URL}/api/tickets/stats")
        assert response.status_code == 200
        data = response.json()
        
        # Verify stats structure
        assert "total" in data
        assert "open" in data
        assert "in_progress" in data
        assert "pending" in data
        assert "resolved" in data
        assert "closed" in data
        assert "high_priority" in data
        
        print(f"Ticket stats: Total={data['total']}, Open={data['open']}, Resolved={data['resolved']}, High Priority={data['high_priority']}")
        return data
    
    def test_create_ticket(self):
        """Test creating a new ticket"""
        ticket_data = {
            "title": "TEST_Network Issue",
            "description": "Unable to connect to VPN from home office",
            "category": "network",
            "priority": "high",
            "user_email": "testuser@example.com",
            "user_name": "Test User",
            "user_id": TEST_USER_ID
        }
        
        response = requests.post(f"{BASE_URL}/api/tickets/", json=ticket_data)
        assert response.status_code == 200
        data = response.json()
        
        # Verify ticket structure
        assert "id" in data
        assert "ticket_number" in data
        assert data["title"] == ticket_data["title"]
        assert data["description"] == ticket_data["description"]
        assert data["category"] == ticket_data["category"]
        assert data["priority"] == ticket_data["priority"]
        assert data["status"] == "open"
        assert "notes" in data
        assert "history" in data
        
        print(f"Created ticket: {data['ticket_number']}")
        return data
    
    def test_get_ticket_by_id(self):
        """Test getting a specific ticket"""
        # First create a ticket
        ticket = self.test_create_ticket()
        ticket_id = ticket["id"]
        
        # Get by ID
        response = requests.get(f"{BASE_URL}/api/tickets/{ticket_id}")
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == ticket_id
        print(f"Retrieved ticket by ID: {ticket_id[:8]}...")
        
        # Get by ticket number
        response = requests.get(f"{BASE_URL}/api/tickets/{ticket['ticket_number']}")
        assert response.status_code == 200
        data = response.json()
        assert data["ticket_number"] == ticket["ticket_number"]
        print(f"Retrieved ticket by number: {ticket['ticket_number']}")
        
        return data
    
    def test_update_ticket_status(self, auth_token):
        """Test updating ticket status"""
        # First create a ticket
        ticket = self.test_create_ticket()
        ticket_id = ticket["id"]
        
        # Update status
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.put(
            f"{BASE_URL}/api/tickets/{ticket_id}",
            json={"status": "in_progress"},
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "in_progress"
        print(f"Updated ticket {ticket['ticket_number']} status to in_progress")
        
        # Check history was updated
        assert len(data.get("history", [])) >= 1
        print("History updated for status change")
        return data
    
    def test_update_ticket_priority(self, auth_token):
        """Test updating ticket priority"""
        # Create ticket
        ticket = self.test_create_ticket()
        ticket_id = ticket["id"]
        
        # Update priority
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.put(
            f"{BASE_URL}/api/tickets/{ticket_id}",
            json={"priority": "urgent"},
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["priority"] == "urgent"
        print(f"Updated ticket {ticket['ticket_number']} priority to urgent")
        return data
    
    def test_update_ticket_category(self, auth_token):
        """Test updating ticket category"""
        # Create ticket
        ticket = self.test_create_ticket()
        ticket_id = ticket["id"]
        
        # Update category
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.put(
            f"{BASE_URL}/api/tickets/{ticket_id}",
            json={"category": "vpn"},
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["category"] == "vpn"
        print(f"Updated ticket {ticket['ticket_number']} category to vpn")
        return data
    
    def test_delete_ticket(self, auth_token):
        """Test deleting a ticket"""
        # Create ticket
        ticket = self.test_create_ticket()
        ticket_id = ticket["id"]
        
        # Delete ticket
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.delete(
            f"{BASE_URL}/api/tickets/{ticket_id}",
            headers=headers
        )
        assert response.status_code == 200
        print(f"Deleted ticket {ticket['ticket_number']}")
        
        # Verify ticket is deleted
        response = requests.get(f"{BASE_URL}/api/tickets/{ticket_id}")
        assert response.status_code == 404
        print("Verified ticket is deleted")


class TestTicketNotes:
    """Ticket notes functionality tests"""
    
    def test_add_public_note(self, auth_token):
        """Test adding a public note to ticket"""
        # Create ticket
        ticket_data = {
            "title": "TEST_Note Test Ticket",
            "description": "Testing notes functionality",
            "category": "general",
            "priority": "medium",
            "user_id": TEST_USER_ID,
            "user_name": TEST_USER_NAME
        }
        create_response = requests.post(f"{BASE_URL}/api/tickets/", json=ticket_data)
        assert create_response.status_code == 200
        ticket = create_response.json()
        ticket_id = ticket["id"]
        
        # Add public note
        headers = {"Authorization": f"Bearer {auth_token}"}
        note_data = {
            "content": "This is a public note visible to the user",
            "is_internal": False
        }
        response = requests.post(
            f"{BASE_URL}/api/tickets/{ticket_id}/notes?author_id=admin123&author_name=Admin&author_role=admin",
            json=note_data,
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        assert "note" in data
        assert data["note"]["content"] == note_data["content"]
        assert data["note"]["is_internal"] == False
        print(f"Added public note to ticket {ticket['ticket_number']}")
        
        # Verify note is in ticket
        get_response = requests.get(f"{BASE_URL}/api/tickets/{ticket_id}")
        ticket_data = get_response.json()
        assert len(ticket_data["notes"]) > 0
        print("Verified note persisted in ticket")
        return ticket_data
    
    def test_add_internal_note(self, auth_token):
        """Test adding an internal note to ticket"""
        # Create ticket
        ticket_data = {
            "title": "TEST_Internal Note Test",
            "description": "Testing internal notes",
            "category": "general",
            "priority": "low",
            "user_id": TEST_USER_ID,
            "user_name": TEST_USER_NAME
        }
        create_response = requests.post(f"{BASE_URL}/api/tickets/", json=ticket_data)
        ticket = create_response.json()
        ticket_id = ticket["id"]
        
        # Add internal note
        headers = {"Authorization": f"Bearer {auth_token}"}
        note_data = {
            "content": "Internal note: Customer has history of similar issues",
            "is_internal": True
        }
        response = requests.post(
            f"{BASE_URL}/api/tickets/{ticket_id}/notes?author_id=admin123&author_name=Admin&author_role=admin",
            json=note_data,
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["note"]["is_internal"] == True
        print(f"Added internal note to ticket {ticket['ticket_number']}")
        return data


class TestClientTicketView:
    """Client-facing ticket view tests"""
    
    def test_get_my_tickets(self):
        """Test getting tickets for a specific user"""
        # First create a ticket for the user
        ticket_data = {
            "title": "TEST_My Ticket Test",
            "description": "Testing my tickets endpoint",
            "category": "software",
            "priority": "medium",
            "user_id": TEST_USER_ID,
            "user_name": TEST_USER_NAME,
            "user_email": "testuser@example.com"
        }
        create_response = requests.post(f"{BASE_URL}/api/tickets/", json=ticket_data)
        assert create_response.status_code == 200
        
        # Get my tickets
        response = requests.get(f"{BASE_URL}/api/tickets/my-tickets?user_id={TEST_USER_ID}")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        
        # Verify at least one ticket belongs to user
        user_tickets = [t for t in data if t.get("user_id") == TEST_USER_ID]
        assert len(user_tickets) > 0
        print(f"Found {len(user_tickets)} tickets for user {TEST_USER_ID}")
        
        # Verify internal notes are filtered out for clients
        for ticket in user_tickets:
            for note in ticket.get("notes", []):
                assert note.get("is_internal", False) == False, "Internal notes should not be visible to clients"
        print("Verified internal notes are filtered for clients")
        return data
    
    def test_client_add_reply(self):
        """Test client adding a reply to their ticket"""
        # Create ticket
        ticket_data = {
            "title": "TEST_Client Reply Test",
            "description": "Testing client reply functionality",
            "category": "email",
            "priority": "medium",
            "user_id": TEST_USER_ID,
            "user_name": TEST_USER_NAME
        }
        create_response = requests.post(f"{BASE_URL}/api/tickets/", json=ticket_data)
        ticket = create_response.json()
        ticket_id = ticket["id"]
        
        # Client adds reply (note)
        note_data = {
            "content": "Thank you for looking into this. I tried restarting but issue persists.",
            "is_internal": False
        }
        response = requests.post(
            f"{BASE_URL}/api/tickets/{ticket_id}/notes?author_id={TEST_USER_ID}&author_name={TEST_USER_NAME}&author_role=employee",
            json=note_data
        )
        assert response.status_code == 200
        data = response.json()
        assert data["note"]["author_role"] == "employee"
        print(f"Client added reply to ticket {ticket['ticket_number']}")
        return data


class TestCompanySettings:
    """Company settings for ticket notifications"""
    
    def test_get_settings(self):
        """Test getting company settings"""
        response = requests.get(f"{BASE_URL}/api/company/settings")
        assert response.status_code == 200
        data = response.json()
        
        # Verify ticket-related settings exist
        assert "ticket_notification_mode" in data
        assert "ticket_auto_assign" in data
        print(f"Company settings: notification_mode={data.get('ticket_notification_mode')}, auto_assign={data.get('ticket_auto_assign')}")
        return data
    
    def test_update_notification_settings(self, auth_token):
        """Test updating notification settings"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        # Update to email mode
        response = requests.put(
            f"{BASE_URL}/api/company/settings",
            json={
                "ticket_notification_mode": "email",
                "ticket_notification_email": "it-team@test.com"
            },
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["ticket_notification_mode"] == "email"
        print("Updated notification mode to email")
        
        # Revert to local
        response = requests.put(
            f"{BASE_URL}/api/company/settings",
            json={"ticket_notification_mode": "local"},
            headers=headers
        )
        assert response.status_code == 200
        print("Reverted notification mode to local")


class TestTicketFilters:
    """Test ticket filtering functionality"""
    
    def test_list_all_and_filter_in_memory(self):
        """Test that we can list tickets and filter them"""
        response = requests.get(f"{BASE_URL}/api/tickets/")
        assert response.status_code == 200
        tickets = response.json()
        
        # Filter by status
        open_tickets = [t for t in tickets if t.get("status") == "open"]
        print(f"Open tickets: {len(open_tickets)}")
        
        # Filter by priority
        high_priority = [t for t in tickets if t.get("priority") in ["high", "urgent"]]
        print(f"High priority tickets: {len(high_priority)}")
        
        # Filter by category
        network_tickets = [t for t in tickets if t.get("category") == "network"]
        print(f"Network category tickets: {len(network_tickets)}")
        
        return {
            "total": len(tickets),
            "open": len(open_tickets),
            "high_priority": len(high_priority),
            "network": len(network_tickets)
        }


class TestTicketCleanup:
    """Cleanup test tickets"""
    
    def test_cleanup_test_tickets(self, auth_token):
        """Clean up all TEST_ prefixed tickets"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        # Get all tickets
        response = requests.get(f"{BASE_URL}/api/tickets/")
        tickets = response.json()
        
        # Delete test tickets
        deleted_count = 0
        for ticket in tickets:
            if ticket.get("title", "").startswith("TEST_"):
                delete_response = requests.delete(
                    f"{BASE_URL}/api/tickets/{ticket['id']}",
                    headers=headers
                )
                if delete_response.status_code == 200:
                    deleted_count += 1
        
        print(f"Cleaned up {deleted_count} test tickets")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
