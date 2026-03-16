import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, Plus, Trash2, Upload, Download, Search, 
  UserCheck, UserX, Key, Edit2, X, AlertCircle, ShieldCheck
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { Switch } from '../components/ui/switch';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function UserManagement({ token }) {
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [employeeCount, setEmployeeCount] = useState({ total: 0, active: 0 });
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef(null);

  const [newEmployee, setNewEmployee] = useState({
    email: '',
    name: '',
    password: '',
    department: '',
    employee_id: '',
    is_admin: false
  });

  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    fetchEmployees();
    fetchEmployeeCount();
  }, []);

  const fetchEmployees = async () => {
    try {
      const response = await fetch(`${API_URL}/api/users/`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setEmployees(data);
      }
    } catch (error) {
      console.error('Failed to fetch employees:', error);
      toast.error('Failed to load employees');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchEmployeeCount = async () => {
    try {
      const response = await fetch(`${API_URL}/api/users/count`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setEmployeeCount(data);
      }
    } catch (error) {
      console.error('Failed to fetch count:', error);
    }
  };

  const createEmployee = async () => {
    try {
      const response = await fetch(`${API_URL}/api/users/`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newEmployee)
      });

      if (response.ok) {
        toast.success('Employee created successfully!');
        setShowAddModal(false);
        setNewEmployee({ email: '', name: '', password: '', department: '', employee_id: '', is_admin: false });
        fetchEmployees();
        fetchEmployeeCount();
      } else {
        const error = await response.json();
        toast.error(error.detail || 'Failed to create employee');
      }
    } catch (error) {
      console.error('Create error:', error);
      toast.error('Failed to create employee');
    }
  };

  const updateEmployee = async () => {
    if (!selectedEmployee) return;
    
    try {
      const response = await fetch(`${API_URL}/api/users/${selectedEmployee.id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: selectedEmployee.name,
          department: selectedEmployee.department,
          employee_id: selectedEmployee.employee_id,
          is_active: selectedEmployee.is_active,
          is_admin: selectedEmployee.is_admin
        })
      });

      if (response.ok) {
        toast.success('Employee updated successfully!');
        setShowEditModal(false);
        setSelectedEmployee(null);
        fetchEmployees();
        fetchEmployeeCount();
      } else {
        toast.error('Failed to update employee');
      }
    } catch (error) {
      console.error('Update error:', error);
      toast.error('Failed to update employee');
    }
  };

  const deleteEmployee = async (userId) => {
    if (!confirm('Are you sure you want to delete this employee?')) return;
    
    try {
      const response = await fetch(`${API_URL}/api/users/${userId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        toast.success('Employee deleted');
        fetchEmployees();
        fetchEmployeeCount();
      } else {
        toast.error('Failed to delete employee');
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete employee');
    }
  };

  const resetPassword = async () => {
    if (!selectedEmployee || !newPassword) return;
    
    try {
      const formData = new FormData();
      formData.append('new_password', newPassword);
      
      const response = await fetch(`${API_URL}/api/users/reset-password/${selectedEmployee.id}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      if (response.ok) {
        toast.success('Password reset successfully!');
        setShowResetModal(false);
        setSelectedEmployee(null);
        setNewPassword('');
      } else {
        toast.error('Failed to reset password');
      }
    } catch (error) {
      console.error('Reset error:', error);
      toast.error('Failed to reset password');
    }
  };

  const handleImportCSV = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`${API_URL}/api/users/import-csv`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      if (response.ok) {
        const result = await response.json();
        toast.success(`Imported ${result.imported} employees (${result.skipped} skipped)`);
        fetchEmployees();
        fetchEmployeeCount();
      } else {
        toast.error('Import failed');
      }
    } catch (error) {
      console.error('Import error:', error);
      toast.error('Import failed');
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleExportCSV = async () => {
    try {
      const response = await fetch(`${API_URL}/api/users/export-csv`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'employees.csv';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
        toast.success('Export downloaded');
      } else {
        toast.error('Export failed');
      }
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Export failed');
    }
  };

  const filteredEmployees = employees.filter(emp => 
    emp.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.department?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto" data-testid="user-management-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white mb-2">
            User Management
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Manage employee accounts for the ITGenie client application
          </p>
        </div>
        <div className="flex gap-2">
          <input
            type="file"
            accept=".csv"
            onChange={handleImportCSV}
            className="hidden"
            ref={fileInputRef}
          />
          <Button
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={isImporting}
            className="gap-2"
            data-testid="import-csv-btn"
          >
            <Upload className="w-4 h-4" />
            {isImporting ? 'Importing...' : 'Import CSV'}
          </Button>
          <Button
            variant="outline"
            onClick={handleExportCSV}
            className="gap-2"
            data-testid="export-csv-btn"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
          <Button
            onClick={() => setShowAddModal(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2"
            data-testid="add-user-btn"
          >
            <Plus className="w-4 h-4" />
            Add Employee
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center">
                <Users className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{employeeCount.total}</p>
                <p className="text-sm text-slate-500">Total Employees</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/50 flex items-center justify-center">
                <UserCheck className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{employeeCount.active}</p>
                <p className="text-sm text-slate-500">Active Users</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                <UserX className="w-5 h-5 text-slate-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{employeeCount.total - employeeCount.active}</p>
                <p className="text-sm text-slate-500">Inactive Users</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <Input
          placeholder="Search employees..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
          data-testid="user-search-input"
        />
      </div>

      {/* CSV Format Info */}
      <Card className="mb-6 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
        <CardContent className="py-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-blue-900 dark:text-blue-100">CSV Import Format</p>
              <p className="text-xs text-blue-700 dark:text-blue-300 font-mono mt-1">
                email,name,password,department,employee_id
              </p>
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                Example: john@company.com,John Doe,password123,Engineering,EMP001
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Employees Table */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-pulse flex flex-col items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-indigo-500/20" />
            <span className="text-slate-500">Loading employees...</span>
          </div>
        </div>
      ) : filteredEmployees.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <Users className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-4" />
            <h3 className="font-medium text-slate-900 dark:text-white mb-2">No employees found</h3>
            <p className="text-slate-500 mb-4">
              {searchQuery ? 'Try adjusting your search' : 'Add your first employee to get started'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Employee ID</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[150px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEmployees.map((emp) => (
                <TableRow key={emp.id} data-testid={`employee-row-${emp.id}`}>
                  <TableCell className="font-medium">{emp.name}</TableCell>
                  <TableCell>{emp.email}</TableCell>
                  <TableCell>{emp.department || '-'}</TableCell>
                  <TableCell className="font-mono text-sm">{emp.employee_id || '-'}</TableCell>
                  <TableCell>
                    {emp.is_admin ? (
                      <Badge className="bg-purple-100 text-purple-700 gap-1">
                        <ShieldCheck className="w-3 h-3" />
                        IT Admin
                      </Badge>
                    ) : (
                      <Badge variant="secondary">Employee</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={emp.is_active ? "default" : "secondary"} className={emp.is_active ? "bg-green-100 text-green-700" : ""}>
                      {emp.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => { setSelectedEmployee(emp); setShowEditModal(true); }}
                        className="text-slate-400 hover:text-indigo-500"
                        data-testid={`edit-employee-${emp.id}`}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => { setSelectedEmployee(emp); setShowResetModal(true); }}
                        className="text-slate-400 hover:text-amber-500"
                        data-testid={`reset-password-${emp.id}`}
                      >
                        <Key className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteEmployee(emp.id)}
                        className="text-slate-400 hover:text-red-500"
                        data-testid={`delete-employee-${emp.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Add Employee Modal */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent data-testid="add-employee-modal">
          <DialogHeader>
            <DialogTitle>Add New Employee</DialogTitle>
            <DialogDescription>
              Create a new user account for the ITGenie client application
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="emp-name">Full Name *</Label>
                <Input
                  id="emp-name"
                  value={newEmployee.name}
                  onChange={(e) => setNewEmployee(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="John Doe"
                  data-testid="new-emp-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="emp-email">Email *</Label>
                <Input
                  id="emp-email"
                  type="email"
                  value={newEmployee.email}
                  onChange={(e) => setNewEmployee(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="john@company.com"
                  data-testid="new-emp-email"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="emp-password">Initial Password *</Label>
              <Input
                id="emp-password"
                type="password"
                value={newEmployee.password}
                onChange={(e) => setNewEmployee(prev => ({ ...prev, password: e.target.value }))}
                placeholder="••••••••"
                data-testid="new-emp-password"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="emp-dept">Department</Label>
                <Input
                  id="emp-dept"
                  value={newEmployee.department}
                  onChange={(e) => setNewEmployee(prev => ({ ...prev, department: e.target.value }))}
                  placeholder="Engineering"
                  data-testid="new-emp-dept"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="emp-id">Employee ID</Label>
                <Input
                  id="emp-id"
                  value={newEmployee.employee_id}
                  onChange={(e) => setNewEmployee(prev => ({ ...prev, employee_id: e.target.value }))}
                  placeholder="EMP001"
                  data-testid="new-emp-id"
                />
              </div>
            </div>
            <div className="flex items-center justify-between p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-purple-600" />
                <div>
                  <Label className="text-base">IT Team Admin</Label>
                  <p className="text-xs text-slate-500">Grant admin access to manage tickets and settings</p>
                </div>
              </div>
              <Switch
                checked={newEmployee.is_admin}
                onCheckedChange={(checked) => setNewEmployee(prev => ({ ...prev, is_admin: checked }))}
                data-testid="new-emp-admin-switch"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddModal(false)}>Cancel</Button>
            <Button 
              onClick={createEmployee}
              disabled={!newEmployee.email || !newEmployee.name || !newEmployee.password}
              className="bg-indigo-600 hover:bg-indigo-700"
              data-testid="submit-new-employee"
            >
              Create Employee
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Employee Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent data-testid="edit-employee-modal">
          <DialogHeader>
            <DialogTitle>Edit Employee</DialogTitle>
            <DialogDescription>
              Update employee information
            </DialogDescription>
          </DialogHeader>
          {selectedEmployee && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Email (cannot be changed)</Label>
                <Input value={selectedEmployee.email} disabled className="bg-slate-100" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-name">Full Name</Label>
                <Input
                  id="edit-name"
                  value={selectedEmployee.name}
                  onChange={(e) => setSelectedEmployee(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-dept">Department</Label>
                  <Input
                    id="edit-dept"
                    value={selectedEmployee.department || ''}
                    onChange={(e) => setSelectedEmployee(prev => ({ ...prev, department: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-empid">Employee ID</Label>
                  <Input
                    id="edit-empid"
                    value={selectedEmployee.employee_id || ''}
                    onChange={(e) => setSelectedEmployee(prev => ({ ...prev, employee_id: e.target.value }))}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="edit-active"
                  checked={selectedEmployee.is_active}
                  onChange={(e) => setSelectedEmployee(prev => ({ ...prev, is_active: e.target.checked }))}
                  className="rounded"
                />
                <Label htmlFor="edit-active">Active Account</Label>
              </div>
              <div className="flex items-center justify-between p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-purple-600" />
                  <div>
                    <Label className="text-base">IT Team Admin</Label>
                    <p className="text-xs text-slate-500">Grant admin access to manage tickets and settings</p>
                  </div>
                </div>
                <Switch
                  checked={selectedEmployee.is_admin || false}
                  onCheckedChange={(checked) => setSelectedEmployee(prev => ({ ...prev, is_admin: checked }))}
                  data-testid="edit-emp-admin-switch"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditModal(false)}>Cancel</Button>
            <Button 
              onClick={updateEmployee}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Password Modal */}
      <Dialog open={showResetModal} onOpenChange={setShowResetModal}>
        <DialogContent data-testid="reset-password-modal">
          <DialogHeader>
            <DialogTitle>Reset Password</DialogTitle>
            <DialogDescription>
              Set a new password for {selectedEmployee?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="new-password">New Password</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                data-testid="new-password-input"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowResetModal(false); setNewPassword(''); }}>Cancel</Button>
            <Button 
              onClick={resetPassword}
              disabled={!newPassword}
              className="bg-amber-600 hover:bg-amber-700"
              data-testid="submit-reset-password"
            >
              Reset Password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
