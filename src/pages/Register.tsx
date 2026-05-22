import { useState } from "react";
import { useNavigate, Link, Navigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { registerCompany } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { Shield, Loader2, Building2 } from "lucide-react";

const Register = () => {
  const { user, loading: authLoading } = useAuth();
  const [name, setName] = useState("");
  const [company_reg_number, setCompanyRegNumber] = useState("");
  const [owner_first_name, setOwnerFirstName] = useState("");
  const [owner_last_name, setOwnerLastName] = useState("");
  const [owner_email, setOwnerEmail] = useState("");
  const [owner_password, setOwnerPassword] = useState("");
  const [owner_confirm_password, setOwnerConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const [errors, setErrors] = useState<any>([]);

  // If already logged in, redirect to dashboard
  if (!authLoading && user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setLoading(true);

    const { data, error } = await registerCompany({
      name,
      company_reg_number,
      owner_first_name,
      owner_last_name,
      owner_email,
      owner_password,
      owner_confirm_password,
    });

    if (error) {
      setErrors(error?.data || {});
      setLoading(false);
      return;
    }

    toast({
      title: "Company Registered",
      description:
        data?.message ||
        "Your company has been registered successfully. You can now sign in.",
    });
    navigate("/login");

    setLoading(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <div className="flex items-center gap-2">
              <Shield className="h-8 w-8" />
              <div className="flex flex-col items-start">
                <span className="font-semibold">Fire Door</span>
                <span className="text-xs text-muted-foreground">
                  Compliance Platform
                </span>
              </div>
            </div>
          </div>
          <CardTitle className="text-2xl">Register Your Company</CardTitle>
          <CardDescription>
            Create an account for your organization to get started
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="companyName" className="flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5" />
                Company Name *
              </Label>
              <Input
                id="companyName"
                type="text"
                placeholder="Acme Fire Safety Ltd"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              {errors?.name && (
                <p className="text-sm text-red-500">{errors.name}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="companyRegNumber">
                Company Registration Number *
              </Label>
              <Input
                id="companyRegNumber"
                type="text"
                placeholder="e.g. 12345678"
                value={company_reg_number}
                onChange={(e) => setCompanyRegNumber(e.target.value)}
              />
              {errors?.company_reg_number && (
                <p className="text-sm text-red-500">
                  {errors.company_reg_number}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name *</Label>
                <Input
                  id="firstName"
                  type="text"
                  placeholder="John"
                  value={owner_first_name}
                  onChange={(e) => setOwnerFirstName(e.target.value)}
                />
                {errors?.owner_first_name && (
                  <p className="text-sm text-red-500">
                    {errors.owner_first_name}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name *</Label>
                <Input
                  id="lastName"
                  type="text"
                  placeholder="Smith"
                  value={owner_last_name}
                  onChange={(e) => setOwnerLastName(e.target.value)}
                />
                {errors?.owner_last_name && (
                  <p className="text-sm text-red-500">
                    {errors.owner_last_name}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                placeholder="john@company.com"
                value={owner_email}
                onChange={(e) => setOwnerEmail(e.target.value)}
              />
              {errors?.owner_email && (
                <p className="text-sm text-red-500">{errors.owner_email}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password *</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={owner_password}
                onChange={(e) => setOwnerPassword(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Must be at least 8 characters with uppercase, lowercase, number,
                and special character
              </p>
              {errors?.owner_password && (
                <p className="text-sm text-red-500">{errors.owner_password}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm Password *</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="••••••••"
                value={owner_confirm_password}
                onChange={(e) => setOwnerConfirmPassword(e.target.value)}
              />
              {errors?.owner_confirm_password && (
                <p className="text-sm text-red-500">
                  {errors.owner_confirm_password}
                </p>
              )}
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Register Company
            </Button>
            <p className="text-sm text-muted-foreground text-center">
              Already have an account?{" "}
              <Link to="/login" className="text-primary hover:underline">
                Sign in
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
};

export default Register;
