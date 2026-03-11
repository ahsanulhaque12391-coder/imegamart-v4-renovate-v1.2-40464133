import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Save, Eye, EyeOff } from 'lucide-react';

export default function AdminSettings() {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="space-y-6 max-w-2xl">
      <h2 className="text-xl font-heading font-bold">Settings</h2>

      {/* Change Password */}
      <div className="bg-background border rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-heading font-bold">Change Password</h3>
        <div>
          <label className="text-sm font-medium mb-1 block">Current Password</label>
          <div className="relative">
            <input type={showPassword ? 'text' : 'password'} className="w-full px-3 py-2 text-sm border rounded-lg pr-10" />
            <button onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">New Password</label>
          <input type="password" className="w-full px-3 py-2 text-sm border rounded-lg" />
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Confirm New Password</label>
          <input type="password" className="w-full px-3 py-2 text-sm border rounded-lg" />
        </div>
        <Button size="sm"><Save className="w-4 h-4 mr-1" /> Update Password</Button>
      </div>

      {/* Site Settings */}
      <div className="bg-background border rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-heading font-bold">Site Settings</h3>
        <div><label className="text-sm font-medium mb-1 block">Site Title</label><input defaultValue="I Mega Mart" className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
        <div><label className="text-sm font-medium mb-1 block">Meta Description</label><textarea defaultValue="বাংলাদেশের বিশ্বস্ত অনলাইন শপ" rows={2} className="w-full px-3 py-2 text-sm border rounded-lg resize-none" /></div>
        <Button size="sm"><Save className="w-4 h-4 mr-1" /> Save</Button>
      </div>

      {/* Danger Zone */}
      <div className="border border-destructive/20 rounded-lg p-4">
        <h3 className="text-sm font-heading font-bold text-destructive mb-2">Danger Zone</h3>
        <p className="text-xs text-muted-foreground mb-3">These actions are irreversible. Proceed with caution.</p>
        <Button variant="outline" size="sm" className="text-destructive border-destructive/30 hover:bg-destructive/5">Clear All Orders</Button>
      </div>
    </div>
  );
}
