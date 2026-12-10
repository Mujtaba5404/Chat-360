import { Button, Drawer, Stack } from "@mantine/core";
import classes from "./FormDrawer.module.css";

/**
 * A right-side drawer holding a form, with a scrolling body and a footer that stays
 * in view with Cancel / Submit. The drawer counterpart of FormModal.
 */
const FormDrawer = ({
  opened,
  onClose,
  title,
  onSubmit,
  submitLabel = "Save",
  size = 480,
  loading = false,
  children,
}) => {
  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      title={title}
      position="right"
      size={size}
      padding={0}
      classNames={{
        header: classes.header,
        content: classes.content,
        body: classes.body,
      }}
    >
      <form onSubmit={onSubmit} noValidate className={classes.form}>
        <Stack gap="md" className={classes.fields}>
          {children}
        </Stack>
        <div className={classes.footer}>
          <Button variant="default" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Drawer>
  );
};

export default FormDrawer;
