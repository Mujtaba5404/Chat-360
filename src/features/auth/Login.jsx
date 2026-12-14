import { Button, PasswordInput, Stack, TextInput } from "@mantine/core";
import { useForm } from "@mantine/form";
import { useLocalStorage } from "@mantine/hooks";
import { IconArrowRight, IconLock, IconMail } from "@tabler/icons-react";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { useLoginMutation } from "src/api/auth";
import { upsertAuthUser } from "src/api/user";
import { homePathFor } from "../workspace/userWorkspaces";
import AuthLayout, { AuthSwitch } from "./AuthLayout";
import { safeRedirect } from "./redirect";
import { REGISTER_PATHS } from "./registerPaths";
import toAuthUser from "./toAuthUser";


const Login = () => {
  const [auth, setAuth] = useLocalStorage({
    key: "auth",
    getInitialValueInEffect: false,
  });
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // e.g. an invitation link sends people here first, then back to accept it.
  const redirect = safeRedirect(searchParams.get("redirect"));
  const loginMutation = useLoginMutation();
  const form = useForm({
    initialValues: { email: "", password: "" },
  });

  if (auth?.id) return <Navigate to={redirect ?? homePathFor(auth)} replace />;

  const handleSubmit = (values) => {
    loginMutation.mutate(values, {
      onSuccess: ({ data }) => {
        const user = toAuthUser(data);
        upsertAuthUser(user);
        setAuth(user);
        navigate(redirect ?? homePathFor(user), { replace: true });
      },
    });
  };

  return (
    <AuthLayout
      title="Welcome back"
      description="Sign in to your support workspace to pick up where your team left off."
    >
      <form onSubmit={form.onSubmit(handleSubmit)} noValidate>
        <Stack gap="md">
          <TextInput
            label="Work email"
            placeholder="you@company.com"
            type="email"
            autoComplete="email"
            size="md"
            leftSection={<IconMail size={16} stroke={1.75} />}
            autoFocus
            {...form.getInputProps("email")}
          />
          <PasswordInput
            label="Password"
            placeholder="Enter your password"
            autoComplete="current-password"
            size="md"
            leftSection={<IconLock size={16} stroke={1.75} />}
            {...form.getInputProps("password")}
          />

          <Button
            type="submit"
            size="md"
            fullWidth
            loading={loginMutation.isPending}
            rightSection={<IconArrowRight size={16} />}
          >
            Sign in
          </Button>
        </Stack>
      </form>

      <AuthSwitch
        prompt="Don't have an account?"
        to={REGISTER_PATHS.account}
        label="Sign up"
      />
    </AuthLayout>
  );
};

export default Login; 