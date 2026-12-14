import { Alert, Button, Stack, Text } from "@mantine/core";
import { useLocalStorage } from "@mantine/hooks";
import { useQueryClient } from "@tanstack/react-query";
import {
  IconAlertCircle,
  IconArrowRight,
  IconCircleCheck,
} from "@tabler/icons-react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router";
import { useLogoutMutation } from "src/api/auth";
import { useAcceptInvitationMutation } from "src/api/invitation";
import { HOME_PATH } from "src/layouts/navigation";
import AuthLayout, { AuthSwitch } from "../auth/AuthLayout";
import { loginPath } from "../auth/redirect";
import { REGISTER_PATHS } from "../auth/registerPaths";
import { findUserWorkspace } from "../workspace/userWorkspaces";

/**
 * The page the invitation email links to: /:workspaceId/invitations/accept?token=…
 * The invitee signs in (if needed) and accepts. Their login data doesn't list the new
 * workspace yet, so after accepting they sign in again to open it.
 */
const AcceptInvitation = () => {
  const [auth, , removeAuth] = useLocalStorage({
    key: "auth",
    getInitialValueInEffect: false,
  });
  const { workspaceId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const acceptMutation = useAcceptInvitationMutation();
  const logoutMutation = useLogoutMutation();

  const token = searchParams.get("token");
  const here = `${location.pathname}${location.search}`;
  const workspacePath = `/${workspaceId}${HOME_PATH}`;

  // Ends the session, then signs in again and comes back to `redirect`.
  const signInAgain = (redirect) =>
    logoutMutation.mutate(undefined, {
      onSettled: () => {
        removeAuth();
        queryClient.clear();
        navigate(loginPath(redirect), { replace: true });
      },
    });

  if (!token) {
    return (
      <AuthLayout
        title="This invitation link is incomplete"
        description="Open the link from your invitation email again, or ask the person who invited you to send a new one."
      >
        <Button component={Link} to="/login" variant="default" fullWidth>
          Go to sign in
        </Button>
      </AuthLayout>
    );
  }

  if (!auth?.id) {
    return (
      <AuthLayout
        title="You're invited"
        description="Sign in with the email address the invitation was sent to, then accept it to join the workspace."
      >
        <Button
          component={Link}
          to={loginPath(here)}
          size="md"
          fullWidth
          rightSection={<IconArrowRight size={16} />}
        >
          Sign in to accept
        </Button>
        <AuthSwitch
          prompt="No account yet?"
          to={REGISTER_PATHS.account}
          label="Sign up"
        />
      </AuthLayout>
    );
  }

  if (acceptMutation.isSuccess) {
    return (
      <AuthLayout
        title="You're in"
        description="You've joined the workspace. Sign in once more so it shows up in your account."
      >
        <Alert
          variant="light"
          color="green"
          icon={<IconCircleCheck size={18} />}
          mb="lg"
        >
          Invitation accepted.
        </Alert>
        <Button
          size="md"
          fullWidth
          loading={logoutMutation.isPending}
          rightSection={<IconArrowRight size={16} />}
          onClick={() => signInAgain(workspacePath)}
        >
          Continue to the workspace
        </Button>
      </AuthLayout>
    );
  }

  if (findUserWorkspace(auth, workspaceId)) {
    return (
      <AuthLayout
        title="You're already a member"
        description="Your account already has access to this workspace, so there's nothing to accept."
      >
        <Button
          component={Link}
          to={workspacePath}
          size="md"
          fullWidth
          rightSection={<IconArrowRight size={16} />}
        >
          Open the workspace
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Join the workspace"
      description="You've been invited to a support workspace. Accept to start working with the team."
    >
      <Stack gap="md">
        <Text size="sm">
          Signed in as{" "}
          <Text span fw={600}>
            {auth.email}
          </Text>
        </Text>

        {acceptMutation.isError && (
          <Alert
            variant="light"
            color="red"
            icon={<IconAlertCircle size={18} />}
            title="Couldn't accept the invitation"
          >
            {acceptMutation.error.message}. The link may have expired or been
            sent to a different email.
          </Alert>
        )}

        <Button
          size="md"
          fullWidth
          loading={acceptMutation.isPending}
          rightSection={<IconArrowRight size={16} />}
          onClick={() => acceptMutation.mutate({ slug: workspaceId, token })}
        >
          Accept invitation
        </Button>
      </Stack>

      <Text size="sm" c="dimmed" ta="center" mt="lg">
        Not{" "}
        <Text span inherit tt={auth.name ? "capitalize" : undefined}>
          {auth.name || auth.email}
        </Text>
        ?{" "}
        <Button
          variant="subtle"
          size="compact-sm"
          loading={logoutMutation.isPending}
          onClick={() => signInAgain(here)}
        >
          Use another account
        </Button>
      </Text>
    </AuthLayout>
  );
};

export default AcceptInvitation;
