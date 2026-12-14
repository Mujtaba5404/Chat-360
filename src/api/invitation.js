import { upperFirst } from "@mantine/hooks";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showNotification } from "src/notifications/showNotification";
import api, { getActiveWorkspace, workspaceUrl } from ".";

export const useGetAllInvitationsQuery = () => {
  return useQuery({
    queryKey: ["invitations", getActiveWorkspace(), "all"],
    queryFn: () =>
      api.get(workspaceUrl("invitations/all")).then(({ data }) => data),
  });
};

export const useCreateInvitationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ emails, ...payload }) => {
      const results = await Promise.allSettled(
        emails.map((email) =>
          api.post(workspaceUrl("invitations/"), { ...payload, email }),
        ),
      );
      const failed = results.flatMap((result, index) =>
        result.status === "rejected"
          ? [
              {
                email: emails[index],
                message:
                  result.reason.response?.data?.message ||
                  result.reason.message,
              },
            ]
          : [],
      );

      if (failed.length === emails.length) throw results[0].reason;
      return { sent: emails.length - failed.length, failed };
    },
    onSuccess: ({ sent }) => {
      queryClient.invalidateQueries({ queryKey: ["invitations"] });
      showNotification({
        title: upperFirst(
          sent === 1
            ? "invitation successfully sent"
            : `${sent} invitations successfully sent`,
        ),
        type: "success",
      });
    },
    onError: (error) =>
      showNotification({
        title: upperFirst(error.response?.data?.message || "error"),
        type: "error",
      }),
  });
};

export const useUpdateInvitationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...payload }) =>
      api.patch(workspaceUrl(`invitations/${id}`), payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invitations"] });
      showNotification({
        title: upperFirst("invitation successfully updated"),
        type: "success",
      });
    },
    onError: (error) =>
      showNotification({
        title: upperFirst(error.response?.data?.message || "error"),
        type: "error",
      }),
  });
};

export const useDeleteInvitationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => api.delete(workspaceUrl(`invitations/${id}`)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invitations"] });
      showNotification({
        title: upperFirst("invitation successfully deleted"),
        type: "success",
      });
    },
    onError: (error) =>
      showNotification({
        title: upperFirst(error.response?.data?.message || "error"),
        type: "error",
      }),
  });
};

export const useAcceptInvitationMutation = () => {
  return useMutation({
    mutationFn: ({ slug, token }) =>
      api
        .patch(`${slug}/invitations/`, null, { params: { token } })
        .then(({ data }) => data),
  });
};
