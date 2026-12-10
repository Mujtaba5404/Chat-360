import {
  Avatar,
  Button,
  FileButton,
  Group,
  Input,
  Stack,
  Text,
} from "@mantine/core";
import { IconPhoto, IconUpload } from "@tabler/icons-react";
import useObjectUrl from "../hooks/useObjectUrl";
import formatBytes from "../utils/formatBytes";
import { IMAGE_MAX_BYTES, IMAGE_TYPES } from "../utils/imageFileError";

const LIMIT = formatBytes(IMAGE_MAX_BYTES);

/**
 * Picks an image to upload. `value` is the picked File, or null to keep the saved
 * image at `savedUrl` (if any). Shows the pick, else the saved image.
 */
const ImageInput = ({
  label,
  description,
  savedUrl,
  value,
  onChange,
  error,
  disabled,
}) => {
  const preview = useObjectUrl(value);

  return (
    <Input.Wrapper label={label} error={error}>
      <Group gap="md" mt={6} wrap="nowrap" align="flex-start">
        <Avatar src={preview ?? savedUrl} size={48} radius="md">
          <IconPhoto size={20} stroke={1.5} />
        </Avatar>
        <Stack gap={4} miw={0}>
          <Group gap="xs">
            <FileButton
              accept={IMAGE_TYPES.join(",")}
              onChange={(file) => file && onChange(file)}
              disabled={disabled}
            >
              {(props) => (
                <Button
                  {...props}
                  variant="default"
                  size="xs"
                  leftSection={<IconUpload size={14} />}
                  disabled={disabled}
                >
                  {savedUrl || value ? "Change" : "Upload"}
                </Button>
              )}
            </FileButton>
            {value && (
              <Button
                variant="subtle"
                color="gray"
                size="xs"
                onClick={() => onChange(null)}
                disabled={disabled}
              >
                {savedUrl ? "Keep current" : "Remove"}
              </Button>
            )}
          </Group>
          <Text size="xs" c="dimmed" truncate>
            {value
              ? `${value.name} · ${formatBytes(value.size)}`
              : (description ?? `PNG, JPG, WebP or GIF, up to ${LIMIT}.`)}
          </Text>
        </Stack>
      </Group>
    </Input.Wrapper>
  );
};

export default ImageInput;
