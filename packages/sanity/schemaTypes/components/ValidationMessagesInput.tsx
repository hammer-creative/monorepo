// packages/sanity/schemaTypes/components/ValidationMessagesInput.tsx

import { WarningOutlineIcon } from '@sanity/icons/WarningOutline';
import { Card, Stack, Text } from '@sanity/ui';
import type { InputProps } from 'sanity';

/**
 * Studio only shows validation messages in a hover tooltip. This wrapper prints
 * the field's error messages as visible text above the input.
 */
export function ValidationMessagesInput(props: InputProps) {
  const { validation, renderDefault } = props;
  const messages = new Set(
    validation.filter((item) => item.level === 'error').map((item) => item.message)
  );

  return (
    <Stack gap={3}>
      {[...messages].map((message) => (
        <Card key={message} tone="critical" padding={3} radius={2}>
          <Text size={1}>
            <WarningOutlineIcon style={{ marginRight: 8 }} />
            {message}
          </Text>
        </Card>
      ))}
      {renderDefault(props)}
    </Stack>
  );
}
