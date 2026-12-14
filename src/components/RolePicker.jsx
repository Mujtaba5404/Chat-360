import { Input, Radio, SimpleGrid, Text } from "@mantine/core";
import { ASSIGNABLE_ROLES } from "../constants/ROLES";
import classes from "./RolePicker.module.css";

/** Workspace roles (all but owner) as selectable cards, each with what the role can do. */
const RolePicker = ({ value, onChange, error }) => (
  <Input.Wrapper label="Role" withAsterisk error={error}>
    <Radio.Group value={value} onChange={onChange}>
      <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="xs" mt={6}>
        {ASSIGNABLE_ROLES.map((role) => (
          <Radio.Card
            key={role.value}
            value={role.value}
            radius="md"
            className={classes.card}
          >
            <Radio.Indicator size="xs" className={classes.indicator} />
            <div>
              <Text size="sm" fw={600} lh={1.3}>
                {role.label}
              </Text>
              <Text size="xs" c="dimmed" lh={1.4} mt={2}>
                {role.description}
              </Text>
            </div>
          </Radio.Card>
        ))}
      </SimpleGrid>
    </Radio.Group>
  </Input.Wrapper>
);

export default RolePicker;
