import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit2, Trash2, Folder } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';

const colorOptions = [
  '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b',
  '#06b6d4', '#84cc16', '#f97316', '#ef4444', '#6366f1'
];

const iconOptions = [
  'shopping-bag', 'gift', 'heart', 'star', 'coffee',
  'book', 'music', 'camera', 'gamepad', 'baby'
];

export default function Categories() {
  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    icon: 'shopping-bag',
    color: '#10b981',
    monthly_budget: '',
    is_active: true
  });

  const queryClient = useQueryClient();

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['customCategories'],
    queryFn: () => base44.entities.CustomCategory.list(),
  });

  const { data: budgets = [] } = useQuery({
    queryKey: ['budgets'],
    queryFn: () => base44.entities.Budget.list(),
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const category = await base44.entities.CustomCategory.create(data);
      if (data.monthly_budget) {
        await base44.entities.Budget.create({
          category: `custom_${category.id}`,
          monthly_limit: data.monthly_budget,
          is_active: true
        });
      }
      return category;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customCategories'] });
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      resetForm();
      toast.success('Category created');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.CustomCategory.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customCategories'] });
      resetForm();
      toast.success('Category updated');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.CustomCategory.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customCategories'] });
      toast.success('Category deleted');
    },
  });

  const resetForm = () => {
    setShowForm(false);
    setEditingCategory(null);
    setFormData({
      name: '',
      icon: 'shopping-bag',
      color: '#10b981',
      monthly_budget: '',
      is_active: true
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = {
      ...formData,
      monthly_budget: formData.monthly_budget ? parseFloat(formData.monthly_budget) : null
    };
    if (editingCategory) {
      updateMutation.mutate({ id: editingCategory.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      icon: category.icon || 'shopping-bag',
      color: category.color || '#10b981',
      monthly_budget: category.monthly_budget?.toString() || '',
      is_active: category.is_active !== false
    });
    setShowForm(true);
  };

  // Default categories
  const defaultCategories = [
    { name: 'Housing', icon: '🏠', color: '#3b82f6', description: 'Rent, EMI, maintenance' },
    { name: 'Groceries', icon: '🛒', color: '#10b981', description: 'Food and household items' },
    { name: 'Utilities', icon: '⚡', color: '#f59e0b', description: 'Electricity, water, gas, internet' },
    { name: 'Transportation', icon: '🚗', color: '#8b5cf6', description: 'Fuel, public transport, cabs' },
    { name: 'Education', icon: '📚', color: '#6366f1', description: 'School fees, tuition, books' },
    { name: 'Medical', icon: '🏥', color: '#ef4444', description: 'Doctor visits, medicines' },
    { name: 'Repairs', icon: '🔧', color: '#f97316', description: 'Home and vehicle repairs' },
    { name: 'Household', icon: '🏡', color: '#06b6d4', description: 'Basic necessities' },
    { name: 'Entertainment', icon: '🎬', color: '#ec4899', description: 'Movies, subscriptions, events' },
    { name: 'Shopping', icon: '🛍️', color: '#84cc16', description: 'Clothing, electronics' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <PageHeader 
          title="Expense Categories" 
          subtitle="Manage default and custom expense categories"
        >
          <Button 
            onClick={() => { resetForm(); setShowForm(true); }}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Custom Category
          </Button>
        </PageHeader>

        {/* Form Modal */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
              onClick={resetForm}
            >
              <motion.div
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl"
              >
                <h3 className="text-xl font-semibold text-slate-800 mb-6">
                  {editingCategory ? 'Edit Category' : 'Create Custom Category'}
                </h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Category Name</Label>
                    <Input
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g., Pet Care, Gym"
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Color</Label>
                    <div className="flex gap-2 flex-wrap">
                      {colorOptions.map(color => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setFormData({ ...formData, color })}
                          className={`w-8 h-8 rounded-full transition-transform ${formData.color === color ? 'scale-125 ring-2 ring-offset-2 ring-slate-400' : ''}`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Monthly Budget (₹) - Optional</Label>
                    <Input
                      type="number"
                      value={formData.monthly_budget}
                      onChange={(e) => setFormData({ ...formData, monthly_budget: e.target.value })}
                      placeholder="Set a budget limit"
                    />
                  </div>

                  <div className="flex items-center justify-between py-2">
                    <Label>Active</Label>
                    <Switch
                      checked={formData.is_active}
                      onCheckedChange={(v) => setFormData({ ...formData, is_active: v })}
                    />
                  </div>

                  <div className="flex gap-3 pt-4">
                    <Button type="button" variant="outline" onClick={resetForm} className="flex-1">Cancel</Button>
                    <Button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700">
                      {editingCategory ? 'Update' : 'Create'}
                    </Button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Default Categories */}
        <div>
          <h2 className="text-lg font-semibold text-slate-700 mb-4">Default Categories</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {defaultCategories.map((cat, index) => (
              <motion.div
                key={cat.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4 text-center">
                    <div 
                      className="w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center text-2xl"
                      style={{ backgroundColor: `${cat.color}20` }}
                    >
                      {cat.icon}
                    </div>
                    <p className="font-medium text-slate-700">{cat.name}</p>
                    <p className="text-xs text-slate-400 mt-1">{cat.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Custom Categories */}
        <div>
          <h2 className="text-lg font-semibold text-slate-700 mb-4">Custom Categories</h2>
          {categories.length === 0 ? (
            <EmptyState
              icon={Folder}
              title="No custom categories"
              description="Create custom categories to track specific expenses"
              actionLabel="Add Category"
              onAction={() => setShowForm(true)}
            />
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {categories.map((cat, index) => (
                <motion.div
                  key={cat.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className={`hover:shadow-md transition-shadow ${!cat.is_active ? 'opacity-50' : ''}`}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div 
                          className="w-10 h-10 rounded-lg flex items-center justify-center"
                          style={{ backgroundColor: `${cat.color || '#10b981'}30` }}
                        >
                          <div className="w-4 h-4 rounded-full" style={{ backgroundColor: cat.color || '#10b981' }} />
                        </div>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(cat)}>
                            <Edit2 className="w-3 h-3" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8"
                            onClick={() => deleteMutation.mutate(cat.id)}
                          >
                            <Trash2 className="w-3 h-3 text-red-500" />
                          </Button>
                        </div>
                      </div>
                      <p className="font-medium text-slate-700">{cat.name}</p>
                      {cat.monthly_budget && (
                        <p className="text-sm text-slate-400 mt-1">
                          Budget: ₹{cat.monthly_budget.toLocaleString()}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}