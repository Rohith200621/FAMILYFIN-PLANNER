import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { format, differenceInDays } from 'date-fns';
import { Plus, Target, TrendingUp, Users, Edit2, Trash2, DollarSign } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { toast } from "sonner";

import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';

const categoryOptions = [
  { value: 'vacation', label: 'Vacation', icon: '✈️' },
  { value: 'home', label: 'Home Upgrade', icon: '🏠' },
  { value: 'education', label: 'Education', icon: '🎓' },
  { value: 'emergency', label: 'Emergency Fund', icon: '🚨' },
  { value: 'vehicle', label: 'Vehicle', icon: '🚗' },
  { value: 'celebration', label: 'Celebration', icon: '🎉' },
  { value: 'other', label: 'Other', icon: '🎯' },
];

export default function FamilyGoals() {
  const [showForm, setShowForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [contributingGoal, setContributingGoal] = useState(null);
  const [contributionAmount, setContributionAmount] = useState('');
  const [user, setUser] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    target_amount: '',
    target_date: '',
    category: 'vacation',
    status: 'active'
  });

  const queryClient = useQueryClient();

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

  const { data: goals = [], isLoading } = useQuery({
    queryKey: ['familyGoals'],
    queryFn: () => base44.entities.FamilyGoal.list('-created_date'),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.FamilyGoal.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['familyGoals'] });
      resetForm();
      toast.success('Family goal created');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.FamilyGoal.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['familyGoals'] });
      resetForm();
      setContributingGoal(null);
      toast.success('Goal updated');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.FamilyGoal.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['familyGoals'] });
      toast.success('Goal deleted');
    },
  });

  const resetForm = () => {
    setShowForm(false);
    setEditingGoal(null);
    setFormData({
      title: '',
      description: '',
      target_amount: '',
      target_date: '',
      category: 'vacation',
      status: 'active'
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = {
      ...formData,
      target_amount: parseFloat(formData.target_amount),
      current_amount: 0,
      contributors: []
    };
    if (editingGoal) {
      updateMutation.mutate({ id: editingGoal.id, data: { ...editingGoal, ...data } });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (goal) => {
    setEditingGoal(goal);
    setFormData({
      title: goal.title,
      description: goal.description || '',
      target_amount: goal.target_amount?.toString() || '',
      target_date: goal.target_date || '',
      category: goal.category || 'vacation',
      status: goal.status || 'active'
    });
    setShowForm(true);
  };

  const handleContribute = () => {
    if (!contributingGoal || !contributionAmount || !user) return;
    
    const amount = parseFloat(contributionAmount);
    const newAmount = (contributingGoal.current_amount || 0) + amount;
    
    const contributors = contributingGoal.contributors || [];
    const existingIndex = contributors.findIndex(c => c.email === user.email);
    
    if (existingIndex >= 0) {
      contributors[existingIndex].contributed += amount;
    } else {
      contributors.push({
        email: user.email,
        name: user.full_name || user.email,
        contributed: amount
      });
    }

    const newStatus = newAmount >= contributingGoal.target_amount ? 'completed' : 'active';

    updateMutation.mutate({
      id: contributingGoal.id,
      data: {
        ...contributingGoal,
        current_amount: newAmount,
        contributors,
        status: newStatus
      }
    });
    setContributionAmount('');
  };

  const getCategoryIcon = (category) => categoryOptions.find(c => c.value === category)?.icon || '🎯';

  const totalTargets = goals.reduce((sum, g) => sum + (g.target_amount || 0), 0);
  const totalSaved = goals.reduce((sum, g) => sum + (g.current_amount || 0), 0);

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <PageHeader 
          title="Family Savings Goals" 
          subtitle={`₹${totalSaved.toLocaleString()} saved of ₹${totalTargets.toLocaleString()} target`}
        >
          <Button 
            onClick={() => { resetForm(); setShowForm(true); }}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Goal
          </Button>
        </PageHeader>

        {/* Overview */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Overall Progress</p>
                <p className="text-3xl font-bold text-slate-800">
                  {totalTargets > 0 ? ((totalSaved / totalTargets) * 100).toFixed(0) : 0}%
                </p>
              </div>
              <div className="flex-1 max-w-md mx-8">
                <Progress value={totalTargets > 0 ? (totalSaved / totalTargets) * 100 : 0} className="h-3" />
              </div>
              <div className="text-right">
                <p className="text-sm text-slate-500">Active Goals</p>
                <p className="text-2xl font-bold text-emerald-600">{goals.filter(g => g.status === 'active').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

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
                className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-xl"
              >
                <h3 className="text-xl font-semibold text-slate-800 mb-6">
                  {editingGoal ? 'Edit Goal' : 'Create Family Goal'}
                </h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Goal Title</Label>
                    <Input
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="e.g., Summer Vacation 2026"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Details about the goal..."
                      rows={2}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Category</Label>
                      <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {categoryOptions.map(c => (
                            <SelectItem key={c.value} value={c.value}>{c.icon} {c.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Target Date</Label>
                      <Input
                        type="date"
                        value={formData.target_date}
                        onChange={(e) => setFormData({ ...formData, target_date: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Target Amount (₹)</Label>
                    <Input
                      type="number"
                      value={formData.target_amount}
                      onChange={(e) => setFormData({ ...formData, target_amount: e.target.value })}
                      required
                    />
                  </div>
                  <div className="flex gap-3 pt-4">
                    <Button type="button" variant="outline" onClick={resetForm} className="flex-1">Cancel</Button>
                    <Button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700">
                      {editingGoal ? 'Update' : 'Create'} Goal
                    </Button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Contribution Modal */}
        <AnimatePresence>
          {contributingGoal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
              onClick={() => setContributingGoal(null)}
            >
              <motion.div
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl"
              >
                <h3 className="text-xl font-semibold text-slate-800 mb-4">
                  Add Contribution
                </h3>
                <p className="text-slate-600 mb-6">{contributingGoal.title}</p>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Contribution Amount (₹)</Label>
                    <Input
                      type="number"
                      value={contributionAmount}
                      onChange={(e) => setContributionAmount(e.target.value)}
                      placeholder="Enter amount"
                      autoFocus
                    />
                  </div>
                  <div className="flex gap-3">
                    <Button variant="outline" onClick={() => setContributingGoal(null)} className="flex-1">Cancel</Button>
                    <Button onClick={handleContribute} className="flex-1 bg-emerald-600 hover:bg-emerald-700">
                      <DollarSign className="w-4 h-4 mr-2" />
                      Contribute
                    </Button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Goals List */}
        {goals.length === 0 ? (
          <EmptyState
            icon={Target}
            title="No family goals yet"
            description="Create shared savings goals for vacations, home upgrades, or emergencies"
            actionLabel="Create Goal"
            onAction={() => setShowForm(true)}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {goals.map((goal, index) => {
              const progress = goal.target_amount > 0 ? ((goal.current_amount || 0) / goal.target_amount) * 100 : 0;
              const remaining = goal.target_amount - (goal.current_amount || 0);
              const daysLeft = goal.target_date ? differenceInDays(new Date(goal.target_date), new Date()) : null;

              return (
                <motion.div
                  key={goal.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className={`hover:shadow-md transition-shadow ${goal.status === 'completed' ? 'bg-emerald-50 border-emerald-200' : ''}`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <span className="text-3xl">{getCategoryIcon(goal.category)}</span>
                          <div>
                            <CardTitle className="text-lg">{goal.title}</CardTitle>
                            {goal.description && (
                              <p className="text-sm text-slate-500 mt-1">{goal.description}</p>
                            )}
                          </div>
                        </div>
                        {goal.status === 'completed' && (
                          <Badge className="bg-emerald-100 text-emerald-700">Completed</Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span className="text-slate-500">₹{(goal.current_amount || 0).toLocaleString()} saved</span>
                          <span className="font-semibold">₹{goal.target_amount?.toLocaleString()}</span>
                        </div>
                        <Progress value={Math.min(progress, 100)} className="h-3" />
                        <div className="flex justify-between text-xs mt-2">
                          <span className="text-slate-400">{progress.toFixed(0)}% complete</span>
                          {daysLeft !== null && daysLeft >= 0 && (
                            <span className="text-slate-400">{daysLeft} days left</span>
                          )}
                        </div>
                      </div>

                      {goal.contributors?.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-slate-500 mb-2">Contributors</p>
                          <div className="flex flex-wrap gap-2">
                            {goal.contributors.map((contributor, i) => (
                              <div key={i} className="flex items-center gap-2 bg-slate-50 rounded-lg px-3 py-2">
                                <Avatar className="w-6 h-6">
                                  <AvatarFallback className="text-xs bg-emerald-100 text-emerald-700">
                                    {contributor.name.charAt(0).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <p className="text-xs font-medium text-slate-700">{contributor.name.split(' ')[0]}</p>
                                  <p className="text-xs text-slate-400">₹{contributor.contributed.toLocaleString()}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2">
                        <div className="flex gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(goal)}>
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(goal.id)}>
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                        {goal.status !== 'completed' && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => setContributingGoal(goal)}
                          >
                            <TrendingUp className="w-4 h-4 mr-2" />
                            Contribute
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}