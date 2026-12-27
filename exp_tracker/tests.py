import json

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APITestCase

from .models import Account, Transaction, TransactionCategory


class FinanceAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="StrongPass123")
        self.account = Account.objects.create(user=self.user, name="Cash", account_type="CASH")
        self.category = TransactionCategory.objects.create(
            user=self.user,
            name="Food",
            category_type="EXPENSE",
        )
        response = self.client.post(
            "/api/auth/login/",
            {"username": "testuser", "password": "StrongPass123"},
            format="json",
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")

    def test_transaction_updates_dashboard(self):
        response = self.client.post(
            "/api/transactions/",
            {
                "account": self.account.id,
                "category": self.category.id,
                "transaction_type": "EXPENSE",
                "amount": "250.50",
                "transaction_date": "2026-12-27",
                "description": "Lunch",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        dashboard = self.client.get("/api/dashboard/")
        self.assertEqual(dashboard.status_code, 200)
        self.assertEqual(float(dashboard.data["summary"]["monthly_expense"]), 250.50)

    def test_csv_import_detects_duplicate(self):
        csv_data = b"Date,Amount,Narration\n2026-12-27,125.50,Coffee"
        upload = SimpleUploadedFile("transactions.csv", csv_data, content_type="text/csv")
        mapping = json.dumps({"date": "Date", "amount": "Amount", "description": "Narration"})
        response = self.client.post("/api/import/", {"file": upload, "mapping": mapping}, format="multipart")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["imported"], 1)

        upload = SimpleUploadedFile("transactions.csv", csv_data, content_type="text/csv")
        response = self.client.post("/api/import/", {"file": upload, "mapping": mapping}, format="multipart")
        self.assertEqual(response.data["duplicates"], 1)
        self.assertEqual(Transaction.objects.filter(user=self.user).count(), 1)

    def test_user_cannot_access_another_users_records(self):
        other = User.objects.create_user(username="other", password="StrongPass123")
        Account.objects.create(user=other, name="Other Cash", account_type="CASH")
        response = self.client.get("/api/accounts/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["name"], "Cash")
