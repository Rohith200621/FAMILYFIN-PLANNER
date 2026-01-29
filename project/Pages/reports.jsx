import { useState, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { format, subMonths, startOfMonth, endOfMonth, subWeeks, startOfWeek, endOfWeek } from 'date-fns';
import { Calendar, TrendingUp, TrendingDown, AlertTriangle, ChevronUp, ChevronDown, Download } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend } from 'recharts';

import PageHeader from '@/components/common/PageHeader';

const COLORS = ['#10b981', '#f59e0b', '#3b82f6', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316', '#84cc16', '#ef4444', '#6366f1'];

const categoryLabels = {
  housing: 'Housing',
  groceries: 'Groceries',
  utilities: 'Utilities',
  transportation: 'Transport',
  education: 'Education',
  medical: 'Medical',
  repairs: 'Repairs',
  household: 'Household',
  entertainment: 'Entertainment',
  shopping: 'Shopping',
  custom: 'Custom'
};

export default function Reports() {
  const [timeframe, setTimeframe] = useState('month');
  const [comparisonMode, setComparisonMode] = useState('previous');

  const { data: expenses = [], isLoading } = useQuery({
    queryKey: ['expenses'],
    queryFn: () => base44.entities.Expense.list('-date', 1000),
  });

  const { data: budgets = [] } = useQuery({
    queryKey: ['budgets'],
    queryFn: () => base44.entities.Budget.list(),
  });

  const getDateRange = (tf, offset = 0) => {
    const now = subMonths(new Date(), offset);
    switch (tf) {
      case 'week':
        return { start: startOfWeek(subWeeks(now, offset)), end: endOfWeek(subWeeks(now, offset)) };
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

  const { start: currentStart, end: currentEnd } = getDateRange(timeframe);
  const { start: prevStart, end: prevEnd } = getDateRange(timeframe, timeframe === 'week' ? 0 : 1);

  const currentExpenses = expenses.filter(exp => {
    const expDate = new Date(exp.date);
    return expDate >= currentStart && expDate <= currentEnd;
  });

  const previousExpenses = expenses.filter(exp => {
    const expDate = new Date(exp.date);
    return expDate >= prevStart && expDate <= prevEnd;
  });

  const totalCurrent = currentExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const totalPrevious = previousExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const percentChange = totalPrevious > 0 ? ((totalCurrent - totalPrevious) / totalPrevious * 100) : 0;

  // Category breakdown
  const categoryTotals = currentExpenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + (exp.amount || 0);
    return acc;
  }, {});

  const categoryData = Object.entries(categoryTotals)
    .map(([name, value]) => ({ name, value, label: categoryLabels[name] || name }))
    .sort((a, b) => b.value - a.value);

  // Monthly trend for the year
  const monthlyTrend = useMemo(() => {
    const months = [];
    for (let i = 11; i >= 0; i--) {
      const month = subMonths(new Date(), i);
      const monthExpenses = expenses.filter(exp => {
        const expDate = new Date(exp.date);
        return expDate >= startOfMonth(month) && expDate <= endOfMonth(month);
      });
      months.push({
        name: format(month, 'MMM'),
        amount: monthExpenses.reduce((sum, e) => sum + (e.amount || 0), 0),
        count: monthExpenses.length
      });
    }
    return months;
  }, [expenses]);

  // Category comparison
  const categoryComparison = useMemo(() => {
    const prevTotals = previousExpenses.reduce((acc, exp) => {
      acc[exp.category] = (acc[exp.category] || 0) + (exp.amount || 0);
      return acc;
    }, {});

    return Object.entries(categoryTotals).map(([cat, current]) => {
      const prev = prevTotals[cat] || 0;
      const change = prev > 0 ? ((current - prev) / prev * 100) : (current > 0 ? 100 : 0);
      return {
        category: cat,
        label: categoryLabels[cat] || cat,
        current,
        previous: prev,
        change
      };
    }).sort((a, b) => b.current - a.current);
  }, [categoryTotals, previousExpenses]);

  // Budget vs Actual
  const budgetAnalysis = useMemo(() => {
    return budgets.map(budget => {
      const spent = categoryTotals[budget.category] || 0;
      const percentage = budget.monthly_limit > 0 ? (spent / budget.monthly_limit) * 100 : 0;
      return {
        category: budget.category,
        label: categoryLabels[budget.category] || budget.category,
        budget: budget.monthly_limit,
        spent,
        remaining: budget.monthly_limit - spent,
        percentage,
        status: percentage >= 100 ? 'over' : percentage >= 80 ? 'warning' : 'good'
      };
    }).filter(b => b.budget > 0);
  }, [budgets, categoryTotals]);

  // Highest expenses
  const topExpenses = [...currentExpenses]
    .sort((a, b) => (b.amount || 0) - (a.amount || 0))
    .slice(0, 5);

  // Controllable vs Fixed
  const fixedCategories = ['housing', 'utilities', 'education'];
  const fixedExpenses = currentExpenses
    .filter(e => fixedCategories.includes(e.category))
    .reduce((sum, e) => sum + (e.amount || 0), 0);
  const controllableExpenses = totalCurrent - fixedExpenses;

  const exportReport = () => {
    const report = {
      period: `${format(currentStart, 'MMM d')} - ${format(currentEnd, 'MMM d, yyyy')}`,
      totalExpenses: totalCurrent,
      previousPeriod: totalPrevious,
      change: `${percentChange.toFixed(1)}%`,
      categories: categoryData,
      topExpenses: topExpenses.map(e => ({ title: e.title, amount: e.amount, category: e.category }))
    };
    
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expense-report-${format(currentStart, 'yyyy-MM')}.json`;
    a.click();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          <Skeleton className="h-10 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 rounded-2xl" />)}
          </div>
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <PageHeader 
          title="Expense Analysis" 
          subtitle={`${format(currentStart, 'MMM d')} - ${format(currentEnd, 'MMM d, yyyy')}`}
        >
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
          <Button variant="outline" onClick={exportReport}>
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </PageHeader>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-slate-500">Total Spent</p>
              <p className="text-3xl font-bold text-slate-800">₹{totalCurrent.toLocaleString()}</p>
              <div className={`flex items-center gap-1 mt-2 text-sm ${percentChange > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                {percentChange > 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                <span>{Math.abs(percentChange).toFixed(1)}% vs previous</span>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-slate-500">Fixed Expenses</p>
              <p className="text-2xl font-bold text-slate-800">₹{fixedExpenses.toLocaleString()}</p>
              <p className="text-xs text-slate-400 mt-1">{((fixedExpenses / totalCurrent) * 100 || 0).toFixed(0)}% of total</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-slate-500">Controllable</p>
              <p className="text-2xl font-bold text-emerald-600">₹{controllableExpenses.toLocaleString()}</p>
              <p className="text-xs text-slate-400 mt-1">{((controllableExpenses / totalCurrent) * 100 || 0).toFixed(0)}% of total</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-slate-500">Transactions</p>
              <p className="text-2xl font-bold text-slate-800">{currentExpenses.length}</p>
              <p className="text-xs text-slate-400 mt-1">Avg: ₹{(totalCurrent / (currentExpenses.length || 1)).toLocaleString()}</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Monthly Trend */}
          <Card>
            <CardHeader>
              <CardTitle>Monthly Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlyTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#64748b', fontSize: 12 }} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v) => [`₹${v.toLocaleString()}`, 'Spent']} />
                    <Line type="monotone" dataKey="amount" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Category Pie */}
          <Card>
            <CardHeader>
              <CardTitle>Category Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      dataKey="value"
                      nameKey="label"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={index} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => `₹${v.toLocaleString()}`} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Category Comparison */}
        <Card>
          <CardHeader>
            <CardTitle>Category-wise Comparison</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {categoryComparison.map((cat, index) => (
                <motion.div
                  key={cat.category}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center gap-4"
                >
                  <div className="w-24 text-sm font-medium text-slate-600">{cat.label}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-slate-100 rounded-full h-3">
                        <div 
                          className="h-3 rounded-full transition-all"
                          style={{ 
                            width: `${Math.min((cat.current / (categoryComparison[0]?.current || 1)) * 100, 100)}%`,
                            backgroundColor: COLORS[index % COLORS.length]
                          }}
                        />
                      </div>
                      <span className="text-sm font-semibold text-slate-700 w-24 text-right">
                        ₹{cat.current.toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className={`flex items-center gap-1 text-sm w-20 ${cat.change > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                    {cat.change > 0 ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    {Math.abs(cat.change).toFixed(0)}%
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Budget Analysis */}
        {budgetAnalysis.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Budget vs Actual</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {budgetAnalysis.map((item, index) => (
                  <div key={item.category} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-700">{item.label}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-slate-500">
                          ₹{item.spent.toLocaleString()} / ₹{item.budget.toLocaleString()}
                        </span>
                        <Badge className={
                          item.status === 'over' ? 'bg-red-100 text-red-700' :
                          item.status === 'warning' ? 'bg-amber-100 text-amber-700' :
                          'bg-emerald-100 text-emerald-700'
                        }>
                          {item.percentage.toFixed(0)}%
                        </Badge>
                      </div>
                    </div>
                    <Progress 
                      value={Math.min(item.percentage, 100)} 
                      className={`h-2 ${item.status === 'over' ? '[&>div]:bg-red-500' : item.status === 'warning' ? '[&>div]:bg-amber-500' : ''}`}
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Top Expenses */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Highest Expenses
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topExpenses.map((expense, index) => (
                <motion.div
                  key={expense.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center justify-between p-3 rounded-lg bg-slate-50"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-700 font-semibold text-sm">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium text-slate-700">{expense.title}</p>
                      <p className="text-xs text-slate-400">
                        {categoryLabels[expense.category]} • {format(new Date(expense.date), 'MMM d')}
                      </p>
                    </div>
                  </div>
                  <span className="text-lg font-bold text-slate-800">₹{expense.amount?.toLocaleString()}</span>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}