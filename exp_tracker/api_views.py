import csv
import io
from datetime import date, timedelta
from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.db.models import Sum
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    Account,
    Budget,
    FinancialGoal,
    ImportBatch,
    ImportedRow,
    Investment,
    Loan,
    Security,
    Transaction,
    TransactionCategory,
)
from .serializers import (
    AccountSerializer,
    BudgetSerializer,
    CategorySerializer,
    GoalSerializer,
    InvestmentSerializer,
    LoanSerializer,
    RegisterSerializer,
    SecuritySerializer,
    TransactionSerializer,
    UserSerializer,
)


class OwnedQuerysetMixin:
    def get_queryset(self):
        return super().get_queryset().filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class RegisterView(APIView):
    permission_classes = (permissions.AllowAny,)

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        Account.objects.create(user=user, name="Cash", account_type="CASH", opening_balance=0)
        TransactionCategory.objects.bulk_create([
            TransactionCategory(user=user, name="Food", category_type="EXPENSE"),
            TransactionCategory(user=user, name="Salary", category_type="INCOME"),
        ])
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class UserView(APIView):
    def get(self, request):
        return Response(UserSerializer(request.user).data)


class AccountViewSet(OwnedQuerysetMixin, viewsets.ModelViewSet):
    serializer_class = AccountSerializer
    queryset = Account.objects.all()


class CategoryViewSet(OwnedQuerysetMixin, viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    queryset = TransactionCategory.objects.all()


class TransactionViewSet(OwnedQuerysetMixin, viewsets.ModelViewSet):
    serializer_class = TransactionSerializer
    queryset = Transaction.objects.select_related("account", "category").all()

    def get_queryset(self):
        queryset = super().get_queryset().order_by("-transaction_date", "-created_at")
        transaction_type = self.request.query_params.get("type")
        category = self.request.query_params.get("category")
        if transaction_type:
            queryset = queryset.filter(transaction_type=transaction_type)
        if category:
            queryset = queryset.filter(category_id=category)
        return queryset


class BudgetViewSet(OwnedQuerysetMixin, viewsets.ModelViewSet):
    serializer_class = BudgetSerializer
    queryset = Budget.objects.select_related("category").all()


class InvestmentViewSet(OwnedQuerysetMixin, viewsets.ModelViewSet):
    serializer_class = InvestmentSerializer
    queryset = Investment.objects.select_related("security").all()


class SecurityViewSet(OwnedQuerysetMixin, viewsets.ModelViewSet):
    serializer_class = SecuritySerializer
    queryset = Security.objects.all()


class LoanViewSet(OwnedQuerysetMixin, viewsets.ModelViewSet):
    serializer_class = LoanSerializer
    queryset = Loan.objects.all()


class FinancialGoalViewSet(OwnedQuerysetMixin, viewsets.ModelViewSet):
    serializer_class = GoalSerializer
    queryset = FinancialGoal.objects.all()


class DashboardView(APIView):
    def get(self, request):
        transactions = Transaction.objects.filter(user=request.user)
        income = transactions.filter(transaction_type="INCOME").aggregate(total=Sum("amount"))["total"] or Decimal("0")
        expense = transactions.filter(transaction_type="EXPENSE").aggregate(total=Sum("amount"))["total"] or Decimal("0")
        investment = transactions.filter(transaction_type="INVESTMENT").aggregate(total=Sum("amount"))["total"] or Decimal("0")
        opening = Account.objects.filter(user=request.user).aggregate(total=Sum("opening_balance"))["total"] or Decimal("0")
        today = timezone.localdate()
        today_expense = transactions.filter(transaction_type="EXPENSE", transaction_date=today).aggregate(total=Sum("amount"))["total"] or Decimal("0")
        today_income = transactions.filter(transaction_type="INCOME", transaction_date=today).aggregate(total=Sum("amount"))["total"] or Decimal("0")
        month_start = today.replace(day=1)
        monthly_expense = transactions.filter(transaction_type="EXPENSE", transaction_date__gte=month_start).aggregate(total=Sum("amount"))["total"] or Decimal("0")
        monthly_income = transactions.filter(transaction_type="INCOME", transaction_date__gte=month_start).aggregate(total=Sum("amount"))["total"] or Decimal("0")
        category_data = list(
            transactions.filter(transaction_type="EXPENSE")
            .values("category__name")
            .annotate(value=Sum("amount"))
            .order_by("-value")[:8]
        )
        monthly_data = []
        for offset in range(5, -1, -1):
            month = (today.replace(day=1) - timedelta(days=offset * 31)).replace(day=1)
            month_end = (month.replace(day=28) + timedelta(days=4)).replace(day=1)
            inc = transactions.filter(transaction_type="INCOME", transaction_date__gte=month, transaction_date__lt=month_end).aggregate(total=Sum("amount"))["total"] or Decimal("0")
            exp = transactions.filter(transaction_type="EXPENSE", transaction_date__gte=month, transaction_date__lt=month_end).aggregate(total=Sum("amount"))["total"] or Decimal("0")
            monthly_data.append({"month": month.strftime("%b"), "income": float(inc), "expense": float(exp)})
        return Response({
            "summary": {
                "available_balance": float(opening + income - expense - investment),
                "total_income": float(income),
                "total_expense": float(expense),
                "today_expense": float(today_expense),
                "today_income": float(today_income),
                "monthly_expense": float(monthly_expense),
                "monthly_income": float(monthly_income),
                "total_investments": float(investment),
            },
            "category_distribution": [{"name": row["category__name"] or "Other", "value": float(row["value"])} for row in category_data],
            "monthly_trend": monthly_data,
        })


class ImportView(APIView):
    def post(self, request):
        uploaded = request.FILES.get("file")
        if not uploaded:
            return Response({"detail": "A CSV file is required."}, status=400)
        if uploaded.size > 5 * 1024 * 1024:
            return Response({"detail": "File exceeds 5 MB."}, status=400)
        try:
            text = uploaded.read().decode("utf-8-sig")
        except UnicodeDecodeError:
            return Response({"detail": "Use a UTF-8 encoded CSV file."}, status=400)
        reader = csv.DictReader(io.StringIO(text))
        if not reader.fieldnames:
            return Response({"detail": "CSV header row is missing."}, status=400)
        mapping = request.data.get("mapping", {})
        if isinstance(mapping, str):
            import json
            mapping = json.loads(mapping)
        date_column = mapping.get("date")
        amount_column = mapping.get("amount")
        if not date_column or not amount_column:
            return Response({"detail": "Map date and amount columns."}, status=400)
        batch = ImportBatch.objects.create(user=request.user, filename=uploaded.name, status="PROCESSING")
        imported = invalid = duplicate = 0
        with transaction.atomic():
            for row_number, row in enumerate(reader, start=2):
                try:
                    parsed_date = date.fromisoformat(row[date_column].strip())
                    amount = Decimal(row[amount_column].replace(",", "").replace("₹", "").strip())
                    if amount <= 0:
                        raise InvalidOperation
                    transaction_type = "EXPENSE" if amount > 0 else "INCOME"
                    account = Account.objects.filter(user=request.user, is_active=True).first()
                    if not account:
                        account = Account.objects.create(user=request.user, name="Cash", account_type="CASH", opening_balance=0)
                    fingerprint = f"{parsed_date.isoformat()}:{amount}:{row.get(mapping.get('description', ''), '')}"
                    if Transaction.objects.filter(user=request.user, external_fingerprint=fingerprint).exists():
                        duplicate += 1
                        ImportedRow.objects.create(batch=batch, row_number=row_number, raw_data=row, status="DUPLICATE")
                        continue
                    Transaction.objects.create(
                        user=request.user,
                        account=account,
                        transaction_type=transaction_type,
                        amount=amount,
                        transaction_date=parsed_date,
                        description=row.get(mapping.get("description", ""), "")[:500],
                        external_fingerprint=fingerprint,
                    )
                    imported += 1
                    ImportedRow.objects.create(batch=batch, row_number=row_number, raw_data=row, status="IMPORTED")
                except (KeyError, InvalidOperation, ValueError):
                    invalid += 1
                    ImportedRow.objects.create(batch=batch, row_number=row_number, raw_data=row, status="INVALID", error="Invalid date or amount.")
        batch.status = "COMPLETED"
        batch.total_rows = imported + invalid + duplicate
        batch.imported_rows = imported
        batch.invalid_rows = invalid
        batch.duplicate_rows = duplicate
        batch.save(update_fields=["status", "total_rows", "imported_rows", "invalid_rows", "duplicate_rows"])
        return Response({
            "batch_id": batch.id,
            "imported": imported,
            "invalid": invalid,
            "duplicates": duplicate,
        })


class InsightView(APIView):
    def get(self, request):
        transactions = Transaction.objects.filter(user=request.user)
        expense = transactions.filter(transaction_type="EXPENSE").aggregate(total=Sum("amount"))["total"] or Decimal("0")
        income = transactions.filter(transaction_type="INCOME").aggregate(total=Sum("amount"))["total"] or Decimal("0")
        savings = income - expense
        insights = []
        if income:
            insights.append({
                "category": "SAVINGS",
                "title": "Savings rate",
                "description": f"Your recorded savings rate is {float(savings / income * 100):.1f}%.",
                "evidence": {"income": float(income), "expense": float(expense)},
            })
        if expense:
            insights.append({
                "category": "SPENDING",
                "title": "Expense observation",
                "description": f"Your recorded expenses total ₹{expense:,.2f}.",
                "evidence": {"expense": float(expense)},
            })
        if not insights:
            insights.append({
                "category": "FINANCIAL_HEALTH",
                "title": "Add transactions",
                "description": "Add income or expense records to generate evidence-based insights.",
                "evidence": {},
            })
        return Response(insights)


class ReportView(APIView):
    def get(self, request):
        response = HttpResponse(content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="finsight-summary.csv"'
        writer = csv.writer(response)
        writer.writerow(["Date", "Type", "Description", "Amount"])
        for item in Transaction.objects.filter(user=request.user).order_by("-transaction_date"):
            writer.writerow([item.transaction_date, item.transaction_type, item.description, item.amount])
        return response
