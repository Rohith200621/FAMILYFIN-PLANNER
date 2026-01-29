import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { format, subMonths, startOfMonth, endOfMonth, subWeeks, startOfWeek, endOfWeek } from 'date-fns';
import { Wallet, TrendingDown, PiggyBank, CreditCard, Calendar } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

import SummaryCard from '@/components/dashboard/SummaryCard';
import ExpenseChart from '@/components/dashboard/ExpenseChart';
import CategoryBreakdown from '@/components/dashboard/CategoryBreakdown';
import UpcomingBills from '@/components/dashboard/UpcomingBills';
import QuickActions from '@/components/dashboard/QuickActions';

export default function Dashboard() {
  const [timeframe, setTimeframe] = useState('month');
  const [user, setUser] = useState(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const userData = await base44.auth.me();
        setUser(userData);
      } catch (e) {
        console.log('User not logged in');
      }
    };
    fetchUser();
  }, []);

  const { data: expenses = [], isLoading: loadingExpenses } = useQuery({
    queryKey: ['expenses'],
    queryFn: () => base44.entities.Expense.list('-date', 500),
  });

  const { data: bills = [], isLoading: loadingBills } = useQuery({
    queryKey: ['bills'],
    queryFn: () => base44.entities.Bill.list(),
  });

  const { data: budgets = [] } = useQuery({
    queryKey: ['budgets'],
    queryFn: () => base44.entities.Budget.list(),
  });

  const getDateRange = () => {
    const now = new Date();
    switch (timeframe) {
      case 'week':
        return { start: startOfWeek(now), end: endOfWeek(now) };
      case 'month':
        return { start: startOfMonth(now), end: endOfMonth(now) };
      case '6months':
        return { start: startOfMonth(subMonths(now, 5)), end: endOfMonth(now) };
      case 'year':
        return { start: startOfMonth(subMonths(now, 11)), end: endOfMonth(now) };
      default:
        return { start: startOfMonth(now), end: endOfMonth(now) };
    }
  };

  const { start, end } = getDateRange();

  const filteredExpenses = expenses.filter(exp => {
    const expDate = new Date(exp.date);
    return expDate >= start && expDate <= end;
  });

  const totalExpenses = filteredExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);

  const totalBudget = budgets.reduce((sum, b) => sum + (b.monthly_limit || 0), 0);
  const savings = totalBudget - totalExpenses;

  // Previous period comparison
  const prevStart = subMonths(start, 1);
  const prevEnd = subMonths(end, 1);
  const prevExpenses = expenses.filter(exp => {
    const expDate = new Date(exp.date);
    return expDate >= prevStart && expDate <= prevEnd;
  });
  const prevTotal = prevExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
  const percentChange = prevTotal > 0 ? ((totalExpenses - prevTotal) / prevTotal * 100).toFixed(1) : 0;

  // Category breakdown
  const categoryTotals = filteredExpenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + (exp.amount || 0);
    return acc;
  }, {});

  const categoryData = Object.entries(categoryTotals)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // Chart data
  const chartData = (() => {
    if (timeframe === 'week') {
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      return days.map((name, i) => ({
        name,
        amount: filteredExpenses
          .filter(exp => new Date(exp.date).getDay() === i)
          .reduce((sum, exp) => sum + (exp.amount || 0), 0)
      }));
    } else if (timeframe === 'month') {
      const weeks = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
      return weeks.map((name, i) => ({
        name,
        amount: filteredExpenses
          .filter(exp => Math.ceil(new Date(exp.date).getDate() / 7) === i + 1)
          .reduce((sum, exp) => sum + (exp.amount || 0), 0)
      }));
    } else {
      const months = [];
      for (let i = timeframe === '6months' ? 5 : 11; i >= 0; i--) {
        const month = subMonths(new Date(), i);
        months.push({
          name: format(month, 'MMM'),
          amount: expenses
            .filter(exp => {
              const expDate = new Date(exp.date);
              return expDate >= startOfMonth(month) && expDate <= endOfMonth(month);
            })
            .reduce((sum, exp) => sum + (exp.amount || 0), 0)
        });
      }
      return months;
    }
  })();

  // Top spending category
  const topCategory = categoryData[0]?.name || 'N/A';

  if (loadingExpenses || loadingBills) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <Skeleton className="h-10 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32 rounded-2xl" />)}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Skeleton className="h-80 rounded-2xl" />
            <Skeleton className="h-80 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div>
            <h1 className="text-3xl font-bold text-slate-800">
              Welcome back{user?.full_name ? `, ${user.full_name.split(' ')[0]}` : ''}
            </h1>
            <p className="text-slate-500 mt-1">Here's your financial overview</p>
          </div>
          <Select value={timeframe} onValueChange={setTimeframe}>
            <SelectTrigger className="w-40 bg-white">
              <Calendar className="w-4 h-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="6months">6 Months</SelectItem>
              <SelectItem value="year">This Year</SelectItem>
            </SelectContent>
          </Select>
        </motion.div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <SummaryCard
            title="Total Expenses"
            value={`₹${totalExpenses.toLocaleString()}`}
            subtitle={`${filteredExpenses.length} transactions`}
            icon={Wallet}
            trend={percentChange > 0 ? 'up' : 'down'}
            trendValue={`${Math.abs(percentChange)}%`}
            color="rose"
          />
          <SummaryCard
            title="Budget Left"
            value={`₹${Math.max(0, savings).toLocaleString()}`}
            subtitle={totalBudget > 0 ? `of ₹${totalBudget.toLocaleString()} budget` : 'Set your budgets'}
            icon={PiggyBank}
            color="emerald"
          />
          <SummaryCard
            title="Upcoming Bills"
            value={bills.length.toString()}
            subtitle="Due this month"
            icon={CreditCard}
            color="amber"
          />
          <SummaryCard
            title="Top Category"
            value={topCategory.charAt(0).toUpperCase() + topCategory.slice(1)}
            subtitle={categoryData[0] ? `₹${categoryData[0].value.toLocaleString()}` : 'No data'}
            icon={TrendingDown}
            color="blue"
          />
        </div>

        {/* Quick Actions */}
        <QuickActions />

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ExpenseChart 
            data={chartData} 
            title={`Expense Trend (${timeframe === 'week' ? 'This Week' : timeframe === 'month' ? 'This Month' : timeframe === '6months' ? 'Last 6 Months' : 'This Year'})`}
          />
          <CategoryBreakdown data={categoryData} />
        </div>

        {/* Bills Section */}
        <UpcomingBills bills={bills} />
      </div>
    </div>
  );
}