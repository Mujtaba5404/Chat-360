import { useLocalStorage } from "@mantine/hooks";
import { isSuperAdmin } from "../features/workspace/userWorkspaces";

/** True when the signed-in account is a platform super admin. */
const useIsSuperAdmin = () => {
  const [auth] = useLocalStorage({
    key: "auth",
    getInitialValueInEffect: false,
  });

  return isSuperAdmin(auth);
};

export default useIsSuperAdmin;
