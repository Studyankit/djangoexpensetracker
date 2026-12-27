from django.db import models
from datetime import datetime
from django.utils import timezone
from django.conf import settings

class Accounts(models.Model):
    name = models.CharField(max_length=100)
    phone_no = models.BigIntegerField
    expense = models.FloatField(default=0)
    user = models.ForeignKey('auth.User', on_delete=models.CASCADE)
    expense_list = models.ManyToManyField('Expense', blank=True)

class Expense(models.Model):
    name = models.CharField(max_length=100)
    amount = models.FloatField(default=0)
    date = models.DateField(null=False, default=timezone.localdate)
    long_term = models.BooleanField(default=False)
    interest_rate = models.FloatField(default=0, null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    monthly_expense = models.FloatField(default=0, blank=True)
    user = models.ForeignKey('auth.User', on_delete=models.CASCADE)


    def cal_monthly_expense(self):
        if self.long_term:
            if self.interest_rate == 0:
                return self.amount/ ((self.end_date - self.date)/ 30)
            else:
                month = (self.end_date.year - datetime.now().year) * 12 + self.end_date.month - datetime.now().month
                monthly_rate = self.interest_rate / 12 / 100
                monthly_expense = (self.amount * monthly_rate) / (1 - (1+monthly_rate) ** - month)

        else:
            return self.monthly_expense


    def save(self, *args, **kwargs):
        if self.long_term:
            self.monthly_expense = self.cal_monthly_expense
        super(Expense, self).save(*args, **kwargs)
        

class Account(models.Model):
    ACCOUNT_TYPES = (
        ("CASH", "Cash"),
        ("BANK", "Bank"),
        ("CREDIT", "Credit Card"),
        ("WALLET", "Digital Wallet"),
        ("INVESTMENT", "Investment"),
    )

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="finance_accounts")
    name = models.CharField(max_length=100)
    account_type = models.CharField(max_length=20, choices=ACCOUNT_TYPES, default="CASH")
    opening_balance = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    currency = models.CharField(max_length=3, default="INR")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("name",)
        constraints = [
            models.UniqueConstraint(fields=("user", "name"), name="unique_account_name_per_user"),
        ]

    def __str__(self):
        return self.name


class TransactionCategory(models.Model):
    CATEGORY_TYPES = (("INCOME", "Income"), ("EXPENSE", "Expense"))

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="finance_categories")
    name = models.CharField(max_length=100)
    category_type = models.CharField(max_length=10, choices=CATEGORY_TYPES)
    parent = models.ForeignKey("self", null=True, blank=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("category_type", "name")
        constraints = [
            models.UniqueConstraint(
                fields=("user", "name", "category_type"),
                name="unique_category_per_user",
            ),
        ]

    def __str__(self):
        return self.name


class Transaction(models.Model):
    TYPES = (
        ("INCOME", "Income"),
        ("EXPENSE", "Expense"),
        ("TRANSFER", "Transfer"),
        ("INVESTMENT", "Investment"),
        ("REFUND", "Refund"),
        ("LOAN_PAYMENT", "Loan Payment"),
    )

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="finance_transactions")
    account = models.ForeignKey(Account, on_delete=models.PROTECT, related_name="transactions")
    to_account = models.ForeignKey(Account, null=True, blank=True, on_delete=models.PROTECT, related_name="incoming_transfers")
    category = models.ForeignKey(TransactionCategory, null=True, blank=True, on_delete=models.SET_NULL)
    transaction_type = models.CharField(max_length=20, choices=TYPES)
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    transaction_date = models.DateField()
    transaction_time = models.TimeField(null=True, blank=True)
    description = models.CharField(max_length=500, blank=True)
    merchant = models.CharField(max_length=200, blank=True)
    payment_method = models.CharField(max_length=50, blank=True)
    tags = models.JSONField(default=list, blank=True)
    recurring = models.BooleanField(default=False)
    notes = models.TextField(blank=True)
    external_fingerprint = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-transaction_date", "-created_at")
        indexes = [
            models.Index(fields=("user", "transaction_date")),
            models.Index(fields=("user", "transaction_type")),
        ]


class Budget(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="budgets")
    category = models.ForeignKey(TransactionCategory, on_delete=models.CASCADE)
    month = models.DateField()
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    rollover = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=("user", "category", "month"), name="unique_budget_per_month"),
        ]


class Security(models.Model):
    ASSET_TYPES = (("STOCK", "Stock"), ("MUTUAL_FUND", "Mutual Fund"), ("ETF", "ETF"), ("FD", "Fixed Deposit"))

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="securities")
    symbol = models.CharField(max_length=100)
    name = models.CharField(max_length=200)
    asset_type = models.CharField(max_length=20, choices=ASSET_TYPES)
    isin = models.CharField(max_length=20, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=("user", "symbol"), name="unique_security_symbol_per_user"),
        ]


class Investment(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="investments")
    security = models.ForeignKey(Security, on_delete=models.PROTECT, related_name="holdings")
    quantity = models.DecimalField(max_digits=18, decimal_places=6)
    average_buy_price = models.DecimalField(max_digits=14, decimal_places=2)
    current_price = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True)
    current_price_as_of = models.DateTimeField(null=True, blank=True)
    charges = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    taxes = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class Loan(models.Model):
    LOAN_TYPES = (("HOME", "Home Loan"), ("PERSONAL", "Personal Loan"), ("EDUCATION", "Education Loan"), ("VEHICLE", "Vehicle Loan"), ("CREDIT_CARD", "Credit Card"), ("OTHER", "Other"))

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="loans")
    name = models.CharField(max_length=150)
    loan_type = models.CharField(max_length=20, choices=LOAN_TYPES)
    principal = models.DecimalField(max_digits=14, decimal_places=2)
    annual_interest_rate = models.DecimalField(max_digits=7, decimal_places=4)
    start_date = models.DateField()
    tenure_months = models.PositiveIntegerField()
    emi = models.DecimalField(max_digits=14, decimal_places=2)
    outstanding_principal = models.DecimalField(max_digits=14, decimal_places=2)
    next_due_date = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class FinancialGoal(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="goals")
    name = models.CharField(max_length=150)
    target_amount = models.DecimalField(max_digits=14, decimal_places=2)
    current_amount = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    target_date = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class ImportBatch(models.Model):
    STATUS_CHOICES = (("PROCESSING", "Processing"), ("COMPLETED", "Completed"), ("FAILED", "Failed"))

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="import_batches")
    filename = models.CharField(max_length=255)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="PROCESSING")
    total_rows = models.PositiveIntegerField(default=0)
    imported_rows = models.PositiveIntegerField(default=0)
    invalid_rows = models.PositiveIntegerField(default=0)
    duplicate_rows = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)


class ImportedRow(models.Model):
    STATUS_CHOICES = (("IMPORTED", "Imported"), ("INVALID", "Invalid"), ("DUPLICATE", "Duplicate"))

    batch = models.ForeignKey(ImportBatch, on_delete=models.CASCADE, related_name="rows")
    row_number = models.PositiveIntegerField()
    raw_data = models.JSONField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES)
    error = models.TextField(blank=True)
