import { useState, useEffect } from 'react';
import { User, Scale, Ruler, Heart, Link2, Check } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useProfile, useUpdateProfile } from '@/hooks/useProfile';
import { toast } from 'sonner';

export default function Settings() {
  const { data: profile, isLoading } = useProfile();
  const updateProfile = useUpdateProfile();

  const [formData, setFormData] = useState({
    full_name: '',
    height_m: '',
    weight_kg: '',
    max_heart_rate: '',
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        full_name: profile.full_name || '',
        height_m: profile.height_m?.toString() || '',
        weight_kg: profile.weight_kg?.toString() || '',
        max_heart_rate: profile.max_heart_rate?.toString() || '',
      });
    }
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      await updateProfile.mutateAsync({
        full_name: formData.full_name,
        height_m: formData.height_m ? parseFloat(formData.height_m) : null,
        weight_kg: formData.weight_kg ? parseFloat(formData.weight_kg) : null,
        max_heart_rate: formData.max_heart_rate ? parseInt(formData.max_heart_rate) : null,
      });
      
      toast.success('Profile updated successfully!');
    } catch {
      toast.error('Failed to update profile');
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <Header title="Settings" />
        <div className="flex items-center justify-center h-64">
          <div className="animate-pulse text-muted-foreground">Loading...</div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Header title="Settings" />

      <div className="grid gap-6 max-w-2xl">
        {/* Profile Settings */}
        <Card className="rounded-2xl border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <User className="w-5 h-5 text-fitness-recovery" />
              Profile
            </CardTitle>
            <CardDescription>
              Update your personal information and body metrics
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="full_name" className="flex items-center gap-2">
                  <User className="w-4 h-4 text-muted-foreground" />
                  Full Name
                </Label>
                <Input
                  id="full_name"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  placeholder="Ruben Strootman"
                  className="rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="height_m" className="flex items-center gap-2">
                    <Ruler className="w-4 h-4 text-muted-foreground" />
                    Height (m)
                  </Label>
                  <Input
                    id="height_m"
                    type="number"
                    step="0.01"
                    value={formData.height_m}
                    onChange={(e) => setFormData({ ...formData, height_m: e.target.value })}
                    placeholder="1.84"
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="weight_kg" className="flex items-center gap-2">
                    <Scale className="w-4 h-4 text-muted-foreground" />
                    Weight (kg)
                  </Label>
                  <Input
                    id="weight_kg"
                    type="number"
                    step="0.1"
                    value={formData.weight_kg}
                    onChange={(e) => setFormData({ ...formData, weight_kg: e.target.value })}
                    placeholder="102"
                    className="rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="max_heart_rate" className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-muted-foreground" />
                  Max Heart Rate (bpm)
                </Label>
                <Input
                  id="max_heart_rate"
                  type="number"
                  value={formData.max_heart_rate}
                  onChange={(e) => setFormData({ ...formData, max_heart_rate: e.target.value })}
                  placeholder="183"
                  className="rounded-xl"
                />
                <p className="text-xs text-muted-foreground">
                  Commonly calculated as 220 minus your age
                </p>
              </div>

              <Button 
                type="submit"
                className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl"
                disabled={updateProfile.isPending}
              >
                {updateProfile.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Whoop Integration */}
        <Card className="rounded-2xl border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Link2 className="w-5 h-5 text-fitness-info" />
              Integrations
            </CardTitle>
            <CardDescription>
              Connect external services to sync your health data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between p-4 bg-muted rounded-xl">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-foreground rounded-xl flex items-center justify-center">
                  <span className="text-background font-bold text-sm">W</span>
                </div>
                <div>
                  <p className="font-medium text-foreground">Whoop</p>
                  <p className="text-sm text-muted-foreground">Recovery, Sleep & Strain tracking</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 text-fitness-recovery text-sm">
                  <Check className="w-4 h-4" />
                  Connected
                </div>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              Whoop API integration requires developer access. Data is currently synced manually or uses demo values.
              Contact Whoop developer support to enable automatic data sync.
            </p>
          </CardContent>
        </Card>

        {/* Targets */}
        <Card className="rounded-2xl border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Daily Targets</CardTitle>
            <CardDescription>
              Set your daily nutrition goals
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-fitness-strain/10 rounded-xl">
                <p className="text-sm text-muted-foreground mb-1">Calorie Target</p>
                <p className="text-2xl font-semibold text-foreground">2,500 kcal</p>
              </div>
              <div className="p-4 bg-fitness-recovery/10 rounded-xl">
                <p className="text-sm text-muted-foreground mb-1">Protein Target</p>
                <p className="text-2xl font-semibold text-foreground">180g</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              Adjust targets in the Nutrition page when logging intake.
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
