from django.urls import path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .api_views import (
    AccountViewSet,
    BudgetViewSet,
    CategoryViewSet,
    DashboardView,
    FinancialGoalViewSet,
    ImportView,
    InsightView,
    InvestmentViewSet,
    LoanViewSet,
    RegisterView,
    ReportView,
    SecurityViewSet,
    TransactionViewSet,
    UserView,
)


router = DefaultRouter()
router.register("accounts", AccountViewSet, basename="account")
router.register("categories", CategoryViewSet, basename="category")
router.register("transactions", TransactionViewSet, basename="transaction")
router.register("budgets", BudgetViewSet, basename="budget")
router.register("investments", InvestmentViewSet, basename="investment")
router.register("securities", SecurityViewSet, basename="security")
router.register("loans", LoanViewSet, basename="loan")
router.register("goals", FinancialGoalViewSet, basename="goal")

urlpatterns = [
    path("auth/register/", RegisterView.as_view(), name="register"),
    path("auth/login/", TokenObtainPairView.as_view(), name="login"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="refresh"),
    path("auth/me/", UserView.as_view(), name="me"),
    path("dashboard/", DashboardView.as_view(), name="dashboard"),
    path("import/", ImportView.as_view(), name="import"),
    path("insights/", InsightView.as_view(), name="insights"),
    path("reports/summary.csv", ReportView.as_view(), name="report"),
] + router.urls
