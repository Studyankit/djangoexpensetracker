from django.contrib.auth.models import User
from rest_framework import serializers

from .models import (
    Account,
    Budget,
    FinancialGoal,
    Investment,
    Loan,
    Security,
    Transaction,
    TransactionCategory,
)


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "username", "email", "first_name", "last_name")


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ("username", "email", "password")

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class AccountSerializer(serializers.ModelSerializer):
    class Meta:
        model = Account
        fields = ("id", "name", "account_type", "opening_balance", "currency", "is_active", "created_at")
        read_only_fields = ("created_at",)


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = TransactionCategory
        fields = ("id", "name", "category_type", "parent", "created_at")
        read_only_fields = ("created_at",)


class TransactionSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    account_name = serializers.CharField(source="account.name", read_only=True)

    class Meta:
        model = Transaction
        fields = (
            "id", "account", "account_name", "to_account", "category", "category_name",
            "transaction_type", "amount", "transaction_date", "transaction_time",
            "description", "merchant", "payment_method", "tags", "recurring",
            "notes", "external_fingerprint", "created_at", "updated_at",
        )
        read_only_fields = ("created_at", "updated_at")

    def validate(self, attrs):
        if attrs.get("amount", getattr(self.instance, "amount", None)) <= 0:
            raise serializers.ValidationError({"amount": "Amount must be greater than zero."})
        account = attrs.get("account", getattr(self.instance, "account", None))
        to_account = attrs.get("to_account", getattr(self.instance, "to_account", None))
        transaction_type = attrs.get("transaction_type", getattr(self.instance, "transaction_type", None))
        if transaction_type == "TRANSFER" and (not to_account or account == to_account):
            raise serializers.ValidationError({"to_account": "Select a different destination account."})
        category = attrs.get("category", getattr(self.instance, "category", None))
        if category and category.category_type != "INCOME" and transaction_type == "INCOME":
            raise serializers.ValidationError({"category": "Income transactions require an income category."})
        if category and category.category_type != "EXPENSE" and transaction_type == "EXPENSE":
            raise serializers.ValidationError({"category": "Expense transactions require an expense category."})
        return attrs


class BudgetSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)

    class Meta:
        model = Budget
        fields = ("id", "category", "category_name", "month", "amount", "rollover", "created_at")
        read_only_fields = ("created_at",)


class InvestmentSerializer(serializers.ModelSerializer):
    security_name = serializers.CharField(source="security.name", read_only=True)
    security_symbol = serializers.CharField(source="security.symbol", read_only=True)

    class Meta:
        model = Investment
        fields = (
            "id", "security", "security_name", "security_symbol", "quantity",
            "average_buy_price", "current_price", "current_price_as_of",
            "charges", "taxes", "created_at", "updated_at",
        )
        read_only_fields = ("created_at", "updated_at")


class SecuritySerializer(serializers.ModelSerializer):
    class Meta:
        model = Security
        fields = ("id", "symbol", "name", "asset_type", "isin", "created_at")
        read_only_fields = ("created_at",)


class LoanSerializer(serializers.ModelSerializer):
    class Meta:
        model = Loan
        fields = (
            "id", "name", "loan_type", "principal", "annual_interest_rate",
            "start_date", "tenure_months", "emi", "outstanding_principal",
            "next_due_date", "created_at", "updated_at",
        )
        read_only_fields = ("created_at", "updated_at")


class GoalSerializer(serializers.ModelSerializer):
    class Meta:
        model = FinancialGoal
        fields = (
            "id", "name", "target_amount", "current_amount", "target_date",
            "created_at", "updated_at",
        )
        read_only_fields = ("created_at", "updated_at")
