"use client";

import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "./ui/label";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const loginSchema = z.object({
  email: z
    .string({ required_error: "Email is required" })
    .email("Enter a valid email address"),
  password: z
    .string({ required_error: "Password is required" })
    .min(6, "Password must be at least 6 characters"),
});

const registerSchema = loginSchema.extend({
  name: z
    .string({ required_error: "Name is required" })
    .min(2, "Name must be at least 2 characters")
    .max(50, "Name must be 50 characters or less"),
});

type FieldErrors = Partial<
  Record<"name" | "email" | "password" | "form", string>
>;

export const AuthForm: React.FC<{ mode: "login" | "register" }> = ({
  mode,
}) => {
  const { login, register } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);

  const activeSchema = mode === "login" ? loginSchema : registerSchema;

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined, form: undefined }));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    const payload =
      mode === "login" ? { email: form.email, password: form.password } : form;
    const parsed = activeSchema.safeParse(payload as any);
    if (!parsed.success) {
      const fieldErrors: FieldErrors = {};
      parsed.error.issues.forEach((issue) => {
        const field = issue.path[0] as keyof FieldErrors;
        if (!fieldErrors[field]) fieldErrors[field] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }
    setLoading(true);
    try {
      if (mode === "login") {
        await login(form.email, form.password);
        toast.success("Welcome back");
      } else {
        await register(form.name, form.email, form.password);
        toast.success("Account created");
      }
      window.location.href = "/inbox";
    } catch (err: any) {
      setErrors({
        form: err.response?.data?.message || "Authentication failed",
      });
      toast.error(err.response?.data?.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background relative overflow-hidden">
      {/* Gradient blobs for flare */}
      <div className="absolute top-[-10%] left-[-10%] w-[400px] h-[400px] rounded-full bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 opacity-30 blur-3xl animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] rounded-full bg-gradient-to-br from-fuchsia-600 via-violet-600 to-indigo-600 opacity-30 blur-3xl animate-pulse" />

      {/* Card */}
      <Card className="w-full max-w-sm relative z-10 shadow-2xl border border-white/10 backdrop-blur-md bg-background/80">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-2xl font-semibold tracking-tight">
            {mode === "login" ? "Sign In" : "Create an account"}
          </CardTitle>
          <CardDescription>
            {mode === "login"
              ? "Enter your email below to sign in to your account"
              : "Enter your details below to create your account"}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            {mode === "register" && (
              <div className="space-y-1">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  name="name"
                  value={form.name}
                  onChange={onChange}
                  placeholder="Your name"
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? "name-error" : undefined}
                  className={cn({ "border-destructive": !!errors.name })}
                />
                {errors.name && (
                  <p id="name-error" className="text-xs text-destructive">
                    {errors.name}
                  </p>
                )}
              </div>
            )}
            <div className="space-y-1">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={form.email}
                onChange={onChange}
                placeholder="you@example.com"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? "email-error" : undefined}
                className={cn({ "border-destructive": !!errors.email })}
              />
              {errors.email && (
                <p id="email-error" className="text-xs text-destructive">
                  {errors.email}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                value={form.password}
                onChange={onChange}
                placeholder={
                  mode === "login" ? "Your password" : "Min 6 characters"
                }
                aria-invalid={!!errors.password}
                aria-describedby={
                  errors.password ? "password-error" : undefined
                }
                className={cn({ "border-destructive": !!errors.password })}
              />
              {errors.password && (
                <p id="password-error" className="text-xs text-destructive">
                  {errors.password}
                </p>
              )}
            </div>
            {errors.form && (
              <p className="text-sm text-destructive" role="alert">
                {errors.form}
              </p>
            )}
            <Button
              type="submit"
              disabled={loading}
              className="w-full relative overflow-hidden"
            >
              <span className="relative z-10">
                {loading
                  ? "Processing..."
                  : mode === "login"
                  ? "Sign In"
                  : "Create account"}
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-fuchsia-600 opacity-70 group-hover:opacity-100 transition-opacity duration-300" />
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex justify-center text-sm text-muted-foreground">
          {mode === "login" ? (
            <p>
              Don&apos;t have an account?{" "}
              <Link
                href="/register"
                className="underline hover:text-foreground"
              >
                Sign Up
              </Link>
            </p>
          ) : (
            <p>
              Already have an account?{" "}
              <Link href="/login" className="underline hover:text-foreground">
                Sign In
              </Link>
            </p>
          )}
        </CardFooter>
      </Card>
    </div>
  );
};
