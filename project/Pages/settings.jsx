import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Home, User, Bell, Shield, LogOut } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

import PageHeader from '@/components/common/PageHeader';

export default function Settings() {
  const [user, setUser] = useState(null);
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

  const { data: housingConfig = null, isLoading: loadingHousing } = useQuery({
    queryKey: ['housingConfig'],
    queryFn: async () => {
      const configs = await base44.entities.HousingConfig.list();
      return configs[0] || null;
    },
  });

  const [housingForm, setHousingForm] = useState({
    housing_type: 'owned',
    monthly_amount: '',
    emi_remaining_months: '',
    landlord_name: '',
    bank_name: ''
  });

  useEffect(() => {
    if (housingConfig) {
      setHousingForm({
        housing_type: housingConfig.housing_type || 'owned',
        monthly_amount: housingConfig.monthly_amount?.toString() || '',
        emi_remaining_months: housingConfig.emi_remaining_months?.toString() || '',
        landlord_name: housingConfig.landlord_name || '',
        bank_name: housingConfig.bank_name || ''
      });
    }
  }, [housingConfig]);

  const housingMutation = useMutation({
    mutationFn: async (data) => {
      if (housingConfig) {
        return base44.entities.HousingConfig.update(housingConfig.id, data);
      } else {
        return base44.entities.HousingConfig.create(data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['housingConfig'] });
      toast.success('Housing settings saved');
    },
  });

  const handleHousingSave = () => {
    const data = {
      ...housingForm,
      monthly_amount: housingForm.monthly_amount ? parseFloat(housingForm.monthly_amount) : null,
      emi_remaining_months: housingForm.emi_remaining_months ? parseInt(housingForm.emi_remaining_months) : null
    };
    housingMutation.mutate(data);
  };

  const handleLogout = () => {
    base44.auth.logout('/');
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <PageHeader 
          title="Settings" 
          subtitle="Manage your account and app preferences"
        />

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="bg-white border">
            <TabsTrigger value="profile" className="gap-2">
              <User className="w-4 h-4" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="housing" className="gap-2">
              <Home className="w-4 h-4" />
              Housing
            </TabsTrigger>
            <TabsTrigger value="notifications" className="gap-2">
              <Bell className="w-4 h-4" />
              Notifications
            </TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile">
            <Card>
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
                <CardDescription>Your account details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {user ? (
                  <>
                    <div className="flex items-center gap-4 pb-4 border-b">
                      <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center">
                        <span className="text-2xl font-bold text-emerald-600">
                          {user.full_name?.charAt(0) || user.email?.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="text-lg font-semibold text-slate-800">{user.full_name || 'User'}</p>
                        <p className="text-sm text-slate-500">{user.email}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label className="text-slate-500">Full Name</Label>
                        <p className="font-medium">{user.full_name || 'Not set'}</p>
                      </div>
                      <div>
                        <Label className="text-slate-500">Email</Label>
                        <p className="font-medium">{user.email}</p>
                      </div>
                      <div>
                        <Label className="text-slate-500">Role</Label>
                        <p className="font-medium capitalize">{user.role || 'User'}</p>
                      </div>
                      <div>
                        <Label className="text-slate-500">Member Since</Label>
                        <p className="font-medium">
                          {user.created_date ? new Date(user.created_date).toLocaleDateString() : 'N/A'}
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-slate-500">Loading profile...</p>
                )}
                <div className="pt-4">
                  <Button variant="destructive" onClick={handleLogout}>
                    <LogOut className="w-4 h-4 mr-2" />
                    Logout
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Housing Tab */}
          <TabsContent value="housing">
            <Card>
              <CardHeader>
                <CardTitle>Housing Configuration</CardTitle>
                <CardDescription>Set up your housing expense type</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label>Housing Situation</Label>
                  <Select
                    value={housingForm.housing_type}
                    onValueChange={(v) => setHousingForm({ ...housingForm, housing_type: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="rent">Paying Rent</SelectItem>
                      <SelectItem value="emi">Home Loan EMI</SelectItem>
                      <SelectItem value="owned">Fully Owned (No Cost)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {housingForm.housing_type === 'rent' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="space-y-4"
                  >
                    <div className="space-y-2">
                      <Label>Monthly Rent (₹)</Label>
                      <Input
                        type="number"
                        value={housingForm.monthly_amount}
                        onChange={(e) => setHousingForm({ ...housingForm, monthly_amount: e.target.value })}
                        placeholder="e.g., 25000"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Landlord Name (Optional)</Label>
                      <Input
                        value={housingForm.landlord_name}
                        onChange={(e) => setHousingForm({ ...housingForm, landlord_name: e.target.value })}
                        placeholder="For your reference"
                      />
                    </div>
                  </motion.div>
                )}

                {housingForm.housing_type === 'emi' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="space-y-4"
                  >
                    <div className="space-y-2">
                      <Label>Monthly EMI (₹)</Label>
                      <Input
                        type="number"
                        value={housingForm.monthly_amount}
                        onChange={(e) => setHousingForm({ ...housingForm, monthly_amount: e.target.value })}
                        placeholder="e.g., 35000"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Remaining EMI Months</Label>
                      <Input
                        type="number"
                        value={housingForm.emi_remaining_months}
                        onChange={(e) => setHousingForm({ ...housingForm, emi_remaining_months: e.target.value })}
                        placeholder="e.g., 180"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Bank Name</Label>
                      <Input
                        value={housingForm.bank_name}
                        onChange={(e) => setHousingForm({ ...housingForm, bank_name: e.target.value })}
                        placeholder="e.g., HDFC Bank"
                      />
                    </div>
                  </motion.div>
                )}

                {housingForm.housing_type === 'owned' && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="p-4 rounded-lg bg-emerald-50 border border-emerald-200"
                  >
                    <p className="text-emerald-700">
                      Great! You own your home outright. No housing costs will be tracked automatically.
                    </p>
                  </motion.div>
                )}

                <Button onClick={handleHousingSave} className="bg-emerald-600 hover:bg-emerald-700">
                  Save Housing Settings
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications">
            <Card>
              <CardHeader>
                <CardTitle>Notification Preferences</CardTitle>
                <CardDescription>Manage how you receive alerts</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-700">Bill Due Reminders</p>
                    <p className="text-sm text-slate-500">Get notified before bills are due</p>
                  </div>
                  <Switch defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-700">Budget Alerts</p>
                    <p className="text-sm text-slate-500">Alert when spending reaches threshold</p>
                  </div>
                  <Switch defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-700">Insurance Renewals</p>
                    <p className="text-sm text-slate-500">Reminder before policy expires</p>
                  </div>
                  <Switch defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-700">Weekly Summary</p>
                    <p className="text-sm text-slate-500">Weekly expense summary digest</p>
                  </div>
                  <Switch />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-700">Monthly Report</p>
                    <p className="text-sm text-slate-500">Detailed monthly analysis report</p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}