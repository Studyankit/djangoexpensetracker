export type Account = {
  id: number;
  name: string;
  account_type: string;
  opening_balance: string;
  currency: string;
  is_active: boolean;
};

export type Category = {
  id: number;
  name: string;
  category_type: "INCOME" | "EXPENSE";
};

export type Transaction = {
  id: number;
  account: number;
  account_name: string;
  category: number | null;
  category_name: string | null;
  transaction_type: "INCOME" | "EXPENSE" | "TRANSFER" | "INVESTMENT" | "REFUND" | "LOAN_PAYMENT";
  amount: string;
  transaction_date: string;
  description: string;
};

export type DashboardData = {
  summary: {
    available_balance: number;
    total_income: number;
    total_expense: number;
    today_expense: number;
    today_income: number;
    monthly_expense: number;
    monthly_income: number;
    total_investments: number;
  };
  category_distribution: Array<{ name: string; value: number }>;
  monthly_trend: Array<{ month: string; income: number; expense: number }>;
};
