export type PersonnelAttachment = {
  objectName: string;
  name: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parsePersonnelAttachments(value?: string | null): PersonnelAttachment[] {
  if (!value) return [];

  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) return [];

    return parsed.flatMap((item, index) => {
      if (!isRecord(item) || typeof item.objectName !== "string" || !item.objectName.trim()) {
        return [];
      }

      return [
        {
          objectName: item.objectName,
          name:
            typeof item.name === "string" && item.name.trim()
              ? item.name
              : `Hồ sơ đính kèm ${index + 1}`,
        },
      ];
    });
  } catch {
    return [];
  }
}
