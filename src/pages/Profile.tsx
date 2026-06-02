import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  BadgeCheck,
  Building2,
  Edit,
  Globe2,
  Loader2,
  LockKeyhole,
  Mail,
  Map,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod";

import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import {
  changePassword,
  getProfile,
  updateProfile,
  type AuthProfile,
} from "@/lib/auth";

const nameRegex = /^[A-Za-z\s\-']+$/;
const textRegex = /^[A-Za-z0-9\s&@,.\-;()']+$/;
const addressRegex = /^[A-Za-z0-9\s,#./-]+$/;
const phoneRegex = /^(\+\d{1,3})?\d{10}$/;
const postCodeRegex = /^[A-Z0-9][A-Z0-9\s-]{1,18}[A-Z0-9]$/i;
const passwordSpecialRegex = /[!@#$%^&*()_\-+=[\]{}|;:,.<>?]/;

const optionalCleanText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or less.`)
    .refine((value) => !value || textRegex.test(value), {
      message: `${label} contains invalid characters.`,
    });

const profileSchema = z.object({
  first_name: z
    .string()
    .trim()
    .min(1, "First name is required.")
    .max(30, "First name must be 30 characters or less.")
    .regex(nameRegex, "First name contains invalid characters."),
  last_name: z
    .string()
    .trim()
    .min(1, "Last name is required.")
    .max(30, "Last name must be 30 characters or less.")
    .regex(nameRegex, "Last name contains invalid characters."),
  email: z.string().email("Enter a valid email address."),
  phone: z
    .string()
    .trim()
    .refine((value) => !value || phoneRegex.test(value), {
      message: "Enter a valid phone number.",
    }),
  address: z
    .string()
    .trim()
    .refine((value) => !value || addressRegex.test(value), {
      message: "Address contains unsupported special characters.",
    }),
  town: optionalCleanText(50, "Town"),
  county: z
    .string()
    .trim()
    .min(1, "County is required.")
    .max(20, "County must be 20 characters or less.")
    .regex(textRegex, "County contains invalid characters."),
  country: optionalCleanText(20, "Country"),
  post_code: z
    .string()
    .trim()
    .min(1, "Post code is required.")
    .max(20, "Post code must be 20 characters or less.")
    .regex(postCodeRegex, "Enter a valid post code."),
});

const passwordSchema = z
  .object({
    current_password: z.string().min(1, "Current password is required."),
    new_password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .regex(/[A-Z]/, "Password must include an uppercase letter.")
      .regex(/[a-z]/, "Password must include a lowercase letter.")
      .regex(/\d/, "Password must include a number.")
      .regex(passwordSpecialRegex, "Password must include a special character.")
      .refine((value) => !value.toLowerCase().includes("password"), {
        message: 'Password must not contain the word "password".',
      }),
    confirm_password: z.string().min(1, "Confirm your new password."),
  })
  .refine((value) => value.new_password === value.confirm_password, {
    message: "Passwords do not match.",
    path: ["confirm_password"],
  });

type ProfileFormValues = z.infer<typeof profileSchema>;
type PasswordFormValues = z.infer<typeof passwordSchema>;

const emptyProfile: ProfileFormValues = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  address: "",
  town: "",
  county: "",
  country: "",
  post_code: "",
};

const emptyPassword: PasswordFormValues = {
  current_password: "",
  new_password: "",
  confirm_password: "",
};

const getInitials = (profile: Partial<AuthProfile> | null) => {
  const name =
    [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") ||
    profile?.full_name ||
    profile?.email ||
    "User";
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
};

const mapProfileToForm = (profile: AuthProfile): ProfileFormValues => {
  const nameParts = (profile.full_name || "").trim().split(/\s+/);
  return {
    first_name: profile.first_name || nameParts[0] || "",
    last_name: profile.last_name || nameParts.slice(1).join(" ") || "",
    email: profile.email || "",
    phone: profile.phone || "",
    address: profile.address || "",
    town: profile.town || "",
    county: profile.county || "",
    country: profile.country || "",
    post_code: profile.post_code || "",
  };
};

const displayValue = (value: string | null | undefined) => value || "Not added";

const applyBackendErrors = (
  error: any,
  setError: ReturnType<typeof useForm<ProfileFormValues>>["setError"],
) => {
  const errors = error?.data || {};
  Object.entries(errors).forEach(([field, messages]) => {
    if (field in emptyProfile) {
      const message = Array.isArray(messages) ? messages[0] : String(messages);
      setError(field as keyof ProfileFormValues, { message });
    }
  });
};

const DetailItem = ({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string | null | undefined;
}) => (
  <div className="flex gap-3 rounded-md border bg-muted/20 p-3">
    <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-background text-muted-foreground shadow-sm">
      <Icon className="h-4 w-4" />
    </span>
    <div className="min-w-0 space-y-1">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="min-h-6 break-words text-sm font-medium text-foreground">
        {displayValue(value)}
      </p>
    </div>
  </div>
);

export default function Profile() {
  const { refreshAuth } = useAuth();
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: emptyProfile,
    mode: "onChange",
    reValidateMode: "onChange",
  });

  const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: emptyPassword,
  });

  const loadProfile = async () => {
    setIsLoading(true);
    const { data, error } = await getProfile();
    if (error || !data) {
      toast.error(error?.message || "Failed to load profile");
    } else {
      setProfile(data);
      profileForm.reset(mapProfileToForm(data));
    }
    setIsLoading(false);
  };

  useEffect(() => {
    loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openProfileModal = () => {
    if (profile) {
      profileForm.reset(mapProfileToForm(profile));
    }
    setProfileModalOpen(true);
  };

  const openPasswordModal = () => {
    passwordForm.reset(emptyPassword);
    setPasswordModalOpen(true);
  };

  const handleProfileSubmit = async (values: ProfileFormValues) => {
    setIsSaving(true);
    const { data, error } = await updateProfile({
      ...values,
      post_code: values.post_code.toUpperCase(),
    });
    setIsSaving(false);

    if (error || !data) {
      applyBackendErrors(error, profileForm.setError);
      toast.error(error?.message || "Failed to update profile");
      return;
    }

    setProfile(data);
    profileForm.reset(mapProfileToForm(data));
    setProfileModalOpen(false);
    await refreshAuth();
    toast.success("Profile updated");
  };

  const handlePasswordSubmit = async (values: PasswordFormValues) => {
    setIsChangingPassword(true);
    const { error } = await changePassword(
      values.current_password,
      values.new_password,
      values.confirm_password,
    );
    setIsChangingPassword(false);

    if (error) {
      const errors = (error as any).data || {};
      Object.entries(errors).forEach(([field, messages]) => {
        if (field in values) {
          const message = Array.isArray(messages)
            ? messages[0]
            : String(messages);
          passwordForm.setError(field as keyof PasswordFormValues, { message });
        }
      });
      toast.error(error.message || "Failed to change password");
      return;
    }

    passwordForm.reset(emptyPassword);
    setPasswordModalOpen(false);
    toast.success("Password changed");
  };

  const fullName =
    [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") ||
    profile?.full_name ||
    "User";

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Profile</h1>
            <p className="text-muted-foreground">
              View your saved profile details and account security.
            </p>
          </div>
          <Button onClick={openProfileModal} disabled={isLoading || !profile}>
            <Edit className="h-4 w-4" />
            Update Profile
          </Button>
        </div>

        {isLoading ? (
          <Card>
            <CardContent className="flex h-72 items-center justify-center text-muted-foreground">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Loading profile
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
            <Card>
              <CardHeader className="space-y-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-primary text-xl font-semibold text-primary-foreground">
                    {getInitials(profile)}
                  </div>
                  <div className="min-w-0">
                    <CardTitle className="truncate text-2xl">
                      {fullName}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-2 pt-1">
                      <Mail className="h-4 w-4" />
                      {profile?.email}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <Separator />
                <div className="grid gap-6 md:grid-cols-2">
                  <DetailItem
                    icon={UserRound}
                    label="First Name"
                    value={profile?.first_name}
                  />
                  <DetailItem
                    icon={UserRound}
                    label="Last Name"
                    value={profile?.last_name}
                  />
                  <DetailItem
                    icon={Mail}
                    label="Email"
                    value={profile?.email}
                  />
                  <DetailItem
                    icon={Phone}
                    label="Phone Number"
                    value={profile?.phone}
                  />
                  <div className="md:col-span-2">
                    <DetailItem
                      icon={MapPin}
                      label="Address"
                      value={profile?.address}
                    />
                  </div>
                  <DetailItem
                    icon={Building2}
                    label="Town"
                    value={profile?.town}
                  />
                  <DetailItem
                    icon={Map}
                    label="County"
                    value={profile?.county}
                  />
                  <DetailItem
                    icon={Globe2}
                    label="Country"
                    value={profile?.country}
                  />
                  <DetailItem
                    icon={BadgeCheck}
                    label="Post Code"
                    value={profile?.post_code}
                  />
                </div>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-md bg-muted">
                      <UserRound className="h-5 w-5 text-muted-foreground" />
                    </span>
                    <div>
                      <CardTitle className="text-base">
                        Profile Status
                      </CardTitle>
                      <CardDescription>Saved account details</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <MapPin className="h-4 w-4" />
                    {profile?.address || profile?.town || profile?.country
                      ? "Location details saved"
                      : "Location details not added"}
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="h-4 w-4" />
                    {profile?.phone ? "Phone number saved" : "Phone not added"}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-md bg-muted">
                      <ShieldCheck className="h-5 w-5 text-muted-foreground" />
                    </span>
                    <div>
                      <CardTitle className="text-base">
                        Account Security
                      </CardTitle>
                      <CardDescription>
                        Change password using your current password.
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={openPasswordModal}
                  >
                    <LockKeyhole className="h-4 w-4" />
                    Change Password
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>

      <Dialog open={profileModalOpen} onOpenChange={setProfileModalOpen}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Update Profile</DialogTitle>
            <DialogDescription>
              Email is shown for reference and cannot be edited here.
            </DialogDescription>
          </DialogHeader>
          <Form {...profileForm}>
            <form
              onSubmit={profileForm.handleSubmit(handleProfileSubmit)}
              className="space-y-5"
            >
              <div className="grid gap-4 md:grid-cols-2">
                <FormField
                  control={profileForm.control}
                  name="first_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name *</FormLabel>
                      <FormControl>
                        <Input {...field} maxLength={30} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={profileForm.control}
                  name="last_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last Name *</FormLabel>
                      <FormControl>
                        <Input {...field} maxLength={30} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={profileForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email *</FormLabel>
                      <FormControl>
                        <Input {...field} disabled />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={profileForm.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          maxLength={13}
                          placeholder="+441234567890"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={profileForm.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel>Address</FormLabel>
                      <FormControl>
                        <Textarea {...field} rows={3} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={profileForm.control}
                  name="town"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Town</FormLabel>
                      <FormControl>
                        <Input {...field} maxLength={50} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={profileForm.control}
                  name="county"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>County *</FormLabel>
                      <FormControl>
                        <Input {...field} maxLength={20} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={profileForm.control}
                  name="country"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Country</FormLabel>
                      <FormControl>
                        <Input {...field} maxLength={20} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={profileForm.control}
                  name="post_code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Post Code *</FormLabel>
                      <FormControl>
                        <Input {...field} maxLength={20} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setProfileModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save Changes
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={passwordModalOpen} onOpenChange={setPasswordModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
            <DialogDescription>
              Your current password is verified by the backend before the new
              password is saved.
            </DialogDescription>
          </DialogHeader>
          <Form {...passwordForm}>
            <form
              onSubmit={passwordForm.handleSubmit(handlePasswordSubmit)}
              className="space-y-4"
            >
              <FormField
                control={passwordForm.control}
                name="current_password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Old Password</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="password"
                        autoComplete="current-password"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={passwordForm.control}
                name="new_password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>New Password</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="password"
                        autoComplete="new-password"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={passwordForm.control}
                name="confirm_password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirm New Password</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="password"
                        autoComplete="new-password"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="rounded-md border bg-muted/40 p-4">
                <h3 className="text-sm font-semibold text-foreground">
                  Password requirements
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Please follow this guide for a strong password:
                </p>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                  <li>One special character</li>
                  <li>Min 8 characters</li>
                  <li>One number, two are recommended</li>
                  <li>Should not contain the word "password"</li>
                  <li>At least one uppercase letter</li>
                  <li>At least one lowercase letter</li>
                  <li>Change it often</li>
                </ul>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPasswordModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isChangingPassword}>
                  {isChangingPassword ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LockKeyhole className="h-4 w-4" />
                  )}
                  Change Password
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
