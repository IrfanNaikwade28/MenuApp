import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "../../components/common/PageHeader";
import { AuthHeader } from "../../components/auth/AuthHeader";
import { AuthCard } from "../../components/auth/AuthCard";
import { AuthInput } from "../../components/auth/AuthInput";
import { AuthButton } from "../../components/auth/AuthButton";
import { AuthDivider } from "../../components/auth/AuthDivider";
import { AuthGuestButton } from "../../components/auth/AuthGuestButton";
import { AuthFooter } from "../../components/auth/AuthFooter";
import { useAuth } from "../../context/AuthContext";

export const LoginPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/owner/manage");
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-app-background px-4 py-3">
      <PageHeader title="Owner Sign In" />

      <AuthHeader
        title="Welcome Back"
        description="Basic owner login (temporary until WorkOS). Demo: hello@chingari.com / owner123"
      />

      <form onSubmit={handleSubmit}>
        <AuthCard>
          <AuthInput
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="hello@chingari.com"
          />

          <AuthInput
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="owner123"
          />

          {error && (
            <p className="mb-3 text-xs font-medium text-red-500">{error}</p>
          )}

          <AuthButton type="submit" disabled={loading}>
            {loading ? "Signing In..." : "Sign In"}
          </AuthButton>
        </AuthCard>
      </form>

      <AuthDivider />

      <AuthGuestButton onClick={() => navigate("/")} />

      <AuthFooter
        text="Don't have an account?"
        linkText="Create Account"
        to="/register"
      />
    </div>
  );
};
