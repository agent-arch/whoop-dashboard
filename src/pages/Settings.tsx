import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { User, Scale, Ruler, Heart, Link2, Check, AlertCircle, RefreshCw, Loader2, Download, CheckCircle2, XCircle, LogOut } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { nl } from 'date-fns/locale';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useProfile, useUpdateProfile } from '@/hooks/useProfile';
import { useWhoopSync } from '@/hooks/useWhoopSync';
import { toast } from 'sonner';

export default function Settings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: profile, isLoading } = useProfile();
  const updateProfile = useUpdateProfile();
  const { 
    sync, 
    isSyncing, 
    lastSyncResult, 
    bulkSync, 
    isBulkSyncing, 
    bulkSyncResult,
    checkToken,
    isCheckingToken,
    tokenStatus,
    connectWhoop,
    isConnecting,
    disconnectWhoop,
    isDisconnecting,
  } = useWhoopSync();

  const [formData, setFormData] = useState({
    full_name: '',
    height_m: '',
    weight_kg: '',
    max_heart_rate: '',
  });

  const [importDays, setImportDays] = useState('30');
  const [hasCheckedToken, setHasCheckedToken] = useState(false);

  // Handle OAuth callback params
  useEffect(() => {
    const whoopConnected = searchParams.get('whoop_connected');
    const whoopError = searchParams.get('whoop_error');

    if (whoopConnected === 'true') {
      toast.success('Whoop succesvol verbonden!');
      // Refresh token status
      checkToken().then(() => setHasCheckedToken(true));
      // Clean up URL
      searchParams.delete('whoop_connected');
      setSearchParams(searchParams, { replace: true });
    }

    if (whoopError) {
      toast.error(`Whoop verbinding mislukt: ${whoopError}`);
      // Clean up URL
      searchParams.delete('whoop_error');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, checkToken]);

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

  // Check token on mount
  useEffect(() => {
    if (!hasCheckedToken) {
      checkToken().then(() => setHasCheckedToken(true)).catch(() => setHasCheckedToken(true));
    }
  }, [checkToken, hasCheckedToken]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      await updateProfile.mutateAsync({
        full_name: formData.full_name,
        height_m: formData.height_m ? parseFloat(formData.height_m) : null,
        weight_kg: formData.weight_kg ? parseFloat(formData.weight_kg) : null,
        max_heart_rate: formData.max_heart_rate ? parseInt(formData.max_heart_rate) : null,
      });
      
      toast.success('Profiel bijgewerkt!');
    } catch {
      toast.error('Profiel bijwerken mislukt');
    }
  };

  const handleBulkImport = () => {
    bulkSync(parseInt(importDays));
  };

  const handleConnectWhoop = () => {
    connectWhoop();
  };

  const handleDisconnectWhoop = async () => {
    try {
      await disconnectWhoop();
      toast.success('Whoop ontkoppeld');
      // Refresh token status
      checkToken();
    } catch {
      toast.error('Ontkoppelen mislukt');
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-semibold text-foreground">Instellingen</h1>
        </div>
        <div className="flex items-center justify-center h-64">
          <div className="animate-pulse text-muted-foreground">Laden...</div>
        </div>
      </DashboardLayout>
    );
  }

  const isConnected = tokenStatus?.connected;
  const isTokenValid = tokenStatus?.valid;

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-foreground">Instellingen</h1>
        {profile?.updated_at && (
          <p className="text-sm text-muted-foreground">
            Laatst bijgewerkt: {formatDistanceToNow(new Date(profile.updated_at), { addSuffix: true, locale: nl })}
          </p>
        )}
      </div>

      <div className="grid gap-6 max-w-2xl">
        {/* Profile Settings */}
        <Card className="rounded-2xl border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <User className="w-5 h-5 text-fitness-recovery" />
              Profiel
            </CardTitle>
            <CardDescription>
              Werk je persoonlijke gegevens en lichaamsmetingen bij
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="full_name" className="flex items-center gap-2">
                  <User className="w-4 h-4 text-muted-foreground" />
                  Volledige naam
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
                    Lengte (m)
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
                    Gewicht (kg)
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
                  Max Hartslag (bpm)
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
                  Vaak berekend als 220 minus je leeftijd
                </p>
              </div>

              <Button 
                type="submit"
                className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl"
                disabled={updateProfile.isPending}
              >
                {updateProfile.isPending ? 'Opslaan...' : 'Wijzigingen Opslaan'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Whoop Integration */}
        <Card className="rounded-2xl border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Link2 className="w-5 h-5 text-fitness-info" />
              Integraties
            </CardTitle>
            <CardDescription>
              Verbind externe diensten om je gezondheidsdata te synchroniseren
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Whoop Connection Status */}
            <div className="flex items-center justify-between p-4 bg-muted rounded-xl">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-foreground rounded-xl flex items-center justify-center">
                  <span className="text-background font-bold text-sm">W</span>
                </div>
                <div>
                  <p className="font-medium text-foreground">Whoop</p>
                  <p className="text-sm text-muted-foreground">Herstel, Slaap & Belasting tracking</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {isCheckingToken ? (
                  <Badge variant="outline" className="flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Controleren...
                  </Badge>
                ) : isConnected ? (
                  isTokenValid ? (
                    <Badge className="bg-fitness-recovery/20 text-fitness-recovery flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Verbonden
                    </Badge>
                  ) : (
                    <Badge variant="destructive" className="flex items-center gap-1">
                      <XCircle className="w-3 h-3" />
                      Token Verlopen
                    </Badge>
                  )
                ) : (
                  <Badge variant="outline" className="flex items-center gap-1">
                    Niet verbonden
                  </Badge>
                )}
                
                {isConnected ? (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => sync()}
                      disabled={isSyncing || !isTokenValid}
                      className="rounded-xl"
                    >
                      {isSyncing ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleDisconnectWhoop}
                      disabled={isDisconnecting}
                      className="rounded-xl text-destructive hover:text-destructive"
                    >
                      {isDisconnecting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <LogOut className="w-4 h-4" />
                      )}
                    </Button>
                  </>
                ) : (
                  <Button
                    size="sm"
                    onClick={handleConnectWhoop}
                    disabled={isConnecting}
                    className="rounded-xl"
                  >
                    {isConnecting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        Verbinden...
                      </>
                    ) : (
                      'Verbind Whoop'
                    )}
                  </Button>
                )}
              </div>
            </div>

            {/* Bulk Import Section - only show when connected */}
            {isConnected && (
              <div className="p-4 bg-muted/50 rounded-xl space-y-4">
                <div className="flex items-center gap-2">
                  <Download className="w-4 h-4 text-muted-foreground" />
                  <span className="font-medium text-foreground">Historische Data Importeren</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Importeer alle Whoop data van de afgelopen dagen. Dit haalt recovery, slaap, strain en workouts op.
                </p>
                <div className="flex items-center gap-3">
                  <Select value={importDays} onValueChange={setImportDays}>
                    <SelectTrigger className="w-32 rounded-xl">
                      <SelectValue placeholder="Dagen" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="7">7 dagen</SelectItem>
                      <SelectItem value="14">14 dagen</SelectItem>
                      <SelectItem value="30">30 dagen</SelectItem>
                      <SelectItem value="60">60 dagen</SelectItem>
                      <SelectItem value="90">90 dagen</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    onClick={handleBulkImport}
                    disabled={isBulkSyncing || !isTokenValid}
                    variant="outline"
                    className="rounded-xl flex items-center gap-2"
                  >
                    {isBulkSyncing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Importeren...
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" />
                        Importeer
                      </>
                    )}
                  </Button>
                </div>

                {/* Bulk Sync Result */}
                {bulkSyncResult && (
                  <div className={`flex items-start gap-2 p-3 rounded-lg text-sm ${
                    bulkSyncResult.success ? 'bg-fitness-recovery/10' : 'bg-destructive/10'
                  }`}>
                    {bulkSyncResult.success ? (
                      <CheckCircle2 className="w-4 h-4 text-fitness-recovery mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-destructive mt-0.5" />
                    )}
                    <div>
                      <p className={`font-medium ${bulkSyncResult.success ? 'text-fitness-recovery' : 'text-destructive'}`}>
                        {bulkSyncResult.success ? 'Import Succesvol' : 'Import Deels Mislukt'}
                      </p>
                      {bulkSyncResult.totalSaved && (
                        <p className="text-muted-foreground">
                          {bulkSyncResult.totalSaved.recovery} recovery, {bulkSyncResult.totalSaved.sleep} slaap, {bulkSyncResult.totalSaved.strain} strain, {bulkSyncResult.totalSaved.workouts} workouts
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {/* Sync Status - only show when connected */}
            {isConnected && (
              <div className="p-4 bg-muted/50 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Laatste synchronisatie:</span>
                  <span className="text-foreground font-medium">
                    {lastSyncResult?.syncedAt 
                      ? formatDistanceToNow(new Date(lastSyncResult.syncedAt), { addSuffix: true, locale: nl })
                      : bulkSyncResult?.syncedAt
                        ? formatDistanceToNow(new Date(bulkSyncResult.syncedAt), { addSuffix: true, locale: nl })
                        : 'Nog niet gesynchroniseerd'}
                  </span>
                </div>
                {lastSyncResult?.errors?.length ? (
                  <div className="flex items-start gap-2 p-3 bg-destructive/10 rounded-lg text-sm">
                    <AlertCircle className="w-4 h-4 text-destructive mt-0.5" />
                    <div>
                      <p className="font-medium text-destructive">Synchronisatie fout</p>
                      <p className="text-muted-foreground">{lastSyncResult.errors.join(', ')}</p>
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {!isConnected && (
              <p className="text-sm text-muted-foreground">
                Verbind je Whoop account om je recovery, slaap en strain data automatisch te synchroniseren.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Targets */}
        <Card className="rounded-2xl border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Dagelijkse Doelen</CardTitle>
            <CardDescription>
              Stel je dagelijkse voedingsdoelen in
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-fitness-strain/10 rounded-xl">
                <p className="text-sm text-muted-foreground mb-1">Calorie Doel</p>
                <p className="text-2xl font-semibold text-foreground">2.500 kcal</p>
              </div>
              <div className="p-4 bg-fitness-recovery/10 rounded-xl">
                <p className="text-sm text-muted-foreground mb-1">Eiwit Doel</p>
                <p className="text-2xl font-semibold text-foreground">180g</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              Pas doelen aan op de Voeding pagina bij het loggen van inname.
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
